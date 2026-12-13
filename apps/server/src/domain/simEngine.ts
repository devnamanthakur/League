//simEngine make up a score for a match between two AI teams

import type { SeasonTeam } from "@league/shared";

export const BASE_HOME_XG = 1.4865; //expected goals for an average home team
export const BASE_AWAY_XG = 1.1774; //expected goals for an average away team
export const GAMMA = 0.4477; //how much better attack VS worse defense matters
export const K_MIDFIELD = 0.4487; //how much does midfield control tilt the match toward one side
export const RATING_SCALE = 30; //defines what is an huge gap for the formula we are going to apply
export const XG_MIN = 0.15; //this for the minimum chance for a team that is way worse than the other so that it doesnt get absurd
export const XG_MAX = 4.5; //this is also for the same reason so that even the worst matchup doesnt result in like absurd number of goals

type expectedGoalOutcome = {
  homeXg: number; //expected goals of the home team
  awayXg: number; //expected goals of the away team
};

type SimRatings = Pick<SeasonTeam, "attackRating" | "defenseRating" | "midfieldRating">;

type simulateOutcome = {
  homeGoals: number;
  awayGoals: number;
  homeXg: number;
  awayXg: number;
};

//to turn seed into repeatable random numbers
export function mulberry32(seed: number): () => number {
  let t = seed >> 0;
  return function () {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

//here lambda->avgGoals
//converts the decimal goals to integer
export function poissonSample(avgGoals: number, random: () => number): number {
  if (!(avgGoals > 0)) {
    return 0;
  }
  const limit = Math.exp(-avgGoals);
  let k = 0;
  let p = 1;

  while (p > limit) {
    k++;
    p = p * random();
  }

  return k - 1;
}

//this function helps create fense so that the value doesnt go out of that fence(in short limiter)
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

//this function generates the expected goals between two teams
export function expectedGoals(home: SimRatings, away: SimRatings): expectedGoalOutcome {
  const homeAtt = clamp(home.attackRating, 1, 100);
  const homeDef = clamp(home.defenseRating, 1, 100);
  const homeMid = clamp(home.midfieldRating, 1, 100);

  const awayAtt = clamp(away.attackRating, 1, 100);
  const awayDef = clamp(away.defenseRating, 1, 100);
  const awayMid = clamp(away.midfieldRating, 1, 100);

  const midDiff = homeMid - awayMid;

  const homeExponent =
    (GAMMA * (homeAtt - 75 - (awayDef - 75))) / RATING_SCALE +
    (K_MIDFIELD * midDiff) / RATING_SCALE;
  const homeXgRaw = BASE_HOME_XG * Math.exp(homeExponent);

  const awayExponent =
    (GAMMA * (awayAtt - 75 - (homeDef - 75))) / RATING_SCALE -
    (K_MIDFIELD * midDiff) / RATING_SCALE;
  const awayXgRaw = BASE_AWAY_XG * Math.exp(awayExponent);

  const homeXg: number = clamp(homeXgRaw, XG_MIN, XG_MAX); //expected goals for the home team
  const awayXg: number = clamp(awayXgRaw, XG_MIN, XG_MAX); //expected goals for the away team

  return { homeXg, awayXg };
}

//helper function to convert the rngSeed which is an string into an 32 bit number for the mulberry function
function hashSeed(rngSeed: string, fixtureId: string) {
  const encodedStr = `${rngSeed.length}#${rngSeed}#${fixtureId}`;
  let hash = 2166136261;

  for (let i = 0; i < encodedStr.length; i++) {
    hash = hash ^ encodedStr.charCodeAt(i); //(^) is an XOR operation
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0; //read it as an unassigned number
}

//main function which gives the outcome of the fixture between AI vs AI match
export function generateScoreline(input: {
  rngSeed: string;
  fixtureId: string;
  home: SimRatings;
  away: SimRatings;
}): simulateOutcome {
  const seed = hashSeed(input.rngSeed, input.fixtureId);
  const random = mulberry32(seed);

  const { homeXg, awayXg } = expectedGoals(input.home, input.away); //destructuring the expected goals of home team and away team

  const homeGoals = poissonSample(homeXg, random);
  const awayGoals = poissonSample(awayXg, random);

  return { homeGoals, awayGoals, homeXg, awayXg }; //here we only needed the homeGoals and awayGoals for the results but Xg is also returned so that if the scoreline looks wrong we can debug
}
