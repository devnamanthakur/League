import { describe, expect, it } from "vitest";

import { PRESET_TEAM } from "@league/shared";

import {
  BASE_AWAY_XG,
  BASE_HOME_XG,
  XG_MAX,
  XG_MIN,
  clamp,
  expectedGoals,
  generateScoreline,
  mulberry32,
  poissonSample,
} from "./simEngine.ts";

function ratings(
  attackRating: number,
  defenseRating: number,
  midfieldRating: number,
) {
  return { attackRating, defenseRating, midfieldRating };
}

const AVG = ratings(75, 75, 75);
const CITY = ratings(92, 89, 94);
const BRENTFORD = ratings(86, 82, 80);

function stubRandom(draws: number[]): () => number {
  let index = 0;
  return () => {
    const draw = draws[index++];
    if (draw === undefined) throw new Error("stubRandom ran out of draws");
    return draw;
  };
}

function tallyOutcomes(
  count: number,
  home: ReturnType<typeof ratings>,
  away: ReturnType<typeof ratings>,
  rngSeed: string,
  fixturePrefix: string,
) {
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let totalGoals = 0;
  for (let i = 0; i < count; i++) {
    const result = generateScoreline({
      rngSeed,
      fixtureId: `${fixturePrefix}${i}`,
      home,
      away,
    });
    if (result.homeGoals > result.awayGoals) homeWins++;
    else if (result.homeGoals === result.awayGoals) draws++;
    else awayWins++;
    totalGoals += result.homeGoals + result.awayGoals;
  }
  return {
    homeWinPct: (homeWins / count) * 100,
    drawPct: (draws / count) * 100,
    awayWinPct: (awayWins / count) * 100,
    meanGoals: totalGoals / count,
  };
}

// 1. PRNG: mulberry32
describe("mulberry32", () => {
  it("produces identical sequences for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it("only produces values in [0, 1)", () => {
    const random = mulberry32(123456789);
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("produces different sequences for different seeds", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
});

// 2. Poisson sampling
describe("poissonSample", () => {
  it("returns 0 for lambda 0", () => {
    const random = mulberry32(7);
    for (let i = 0; i < 100; i++) {
      expect(poissonSample(0, random)).toBe(0);
    }
  });

  it("returns 0 for negative and NaN lambda instead of -1", () => {
    const random = mulberry32(7);
    expect(poissonSample(-1, random)).toBe(0);
    expect(poissonSample(Number.NaN, random)).toBe(0);
  });

  it("matches the stub trace: lambda 1 with draws 0.9, 0.9, 0.1 gives 2", () => {
    // L = exp(-1) ≈ 0.368. p: 1 -> 0.9 -> 0.81 -> 0.081 (<= L), so k-1 = 2.
    expect(poissonSample(1, stubRandom([0.9, 0.9, 0.1]))).toBe(2);
  });

  it("matches the stub trace: a first draw below exp(-lambda) gives 0", () => {
    expect(poissonSample(1, stubRandom([0.01]))).toBe(0);
  });

  it("has a sample mean close to lambda over 100k draws", () => {
    const lambda = 2.5;
    const random = mulberry32(12345);
    let sum = 0;
    const draws = 100_000;
    for (let i = 0; i < draws; i++) {
      sum += poissonSample(lambda, random);
    }
    const mean = sum / draws;
    expect(mean).toBeGreaterThanOrEqual(lambda * 0.97);
    expect(mean).toBeLessThanOrEqual(lambda * 1.03);
  });

  it("never returns negative or fractional goals", () => {
    const random = mulberry32(99);
    for (const lambda of [0.15, 1.1774, 2.5, 4.5]) {
      for (let i = 0; i < 1000; i++) {
        const goals = poissonSample(lambda, random);
        expect(Number.isInteger(goals)).toBe(true);
        expect(goals).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

// clamp helper used by expectedGoals
describe("clamp", () => {
  it("leaves values inside the fence unchanged", () => {
    expect(clamp(75, 1, 100)).toBe(75);
    expect(clamp(2.0, XG_MIN, XG_MAX)).toBe(2.0);
  });

  it("pulls values below the floor up to the floor", () => {
    expect(clamp(0, 1, 100)).toBe(1);
    expect(clamp(0.05, XG_MIN, XG_MAX)).toBe(XG_MIN);
  });

  it("pulls values above the ceiling down to the ceiling", () => {
    expect(clamp(120, 1, 100)).toBe(100);
    expect(clamp(7, XG_MIN, XG_MAX)).toBe(XG_MAX);
  });
});

// 3. xG model
describe("expectedGoals", () => {
  it("returns the bases exactly for all-75 ratings", () => {
    const xg = expectedGoals(AVG, AVG);
    expect(xg.homeXg).toBeCloseTo(BASE_HOME_XG, 10);
    expect(xg.awayXg).toBeCloseTo(BASE_AWAY_XG, 10);
  });

  it("raising own attack raises only own xG", () => {
    const xg = expectedGoals(ratings(85, 75, 75), AVG);
    expect(xg.homeXg).toBeGreaterThan(BASE_HOME_XG);
    expect(xg.awayXg).toBeCloseTo(BASE_AWAY_XG, 10);
  });

  it("raising opponent defence lowers only the opponent-facing xG", () => {
    const xg = expectedGoals(AVG, ratings(75, 85, 75));
    expect(xg.homeXg).toBeLessThan(BASE_HOME_XG);
    expect(xg.awayXg).toBeCloseTo(BASE_AWAY_XG, 10);
  });

  it("raising own midfield raises own xG and lowers opponent xG", () => {
    const xg = expectedGoals(ratings(75, 75, 85), AVG);
    expect(xg.homeXg).toBeGreaterThan(BASE_HOME_XG);
    expect(xg.awayXg).toBeLessThan(BASE_AWAY_XG);
  });

  it("stays finite and inside [XG_MIN, XG_MAX] at rating extremes", () => {
    const extremes: Array<
      [ReturnType<typeof ratings>, ReturnType<typeof ratings>]
    > = [
      [ratings(0, 0, 0), ratings(100, 100, 100)],
      [ratings(100, 100, 100), ratings(0, 0, 0)],
      [ratings(0, 100, 0), ratings(100, 0, 100)],
      [ratings(100, 0, 100), ratings(0, 100, 0)],
    ];
    for (const [home, away] of extremes) {
      const xg = expectedGoals(home, away);
      for (const value of [xg.homeXg, xg.awayXg]) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(XG_MIN);
        expect(value).toBeLessThanOrEqual(XG_MAX);
      }
    }
  });
});

// 4. Determinism and order independence of the full scoreline generator
describe("generateScoreline determinism", () => {
  const fixtureA = {
    rngSeed: "save-42",
    fixtureId: "fixture-a",
    home: CITY,
    away: BRENTFORD,
  };
  const fixtureB = {
    rngSeed: "save-42",
    fixtureId: "fixture-b",
    home: BRENTFORD,
    away: CITY,
  };

  it("returns identical results for identical inputs", () => {
    expect(generateScoreline(fixtureA)).toEqual(generateScoreline(fixtureA));
  });

  it("is independent of simulation order", () => {
    const aFirst = generateScoreline(fixtureA);
    const bAfterA = generateScoreline(fixtureB);
    const bFirst = generateScoreline(fixtureB);
    const aAfterB = generateScoreline(fixtureA);
    expect(aAfterB).toEqual(aFirst);
    expect(bAfterA).toEqual(bFirst);
  });

  it("returns xG matching expectedGoals for the same ratings", () => {
    const result = generateScoreline(fixtureA);
    const xg = expectedGoals(CITY, BRENTFORD);
    expect(result.homeXg).toBe(xg.homeXg);
    expect(result.awayXg).toBe(xg.awayXg);
    expect(Number.isInteger(result.homeGoals)).toBe(true);
    expect(Number.isInteger(result.awayGoals)).toBe(true);
    expect(result.homeGoals).toBeGreaterThanOrEqual(0);
    expect(result.awayGoals).toBeGreaterThanOrEqual(0);
  });

  it("does not collapse every fixture to one scoreline", () => {
    const scorelines = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const result = generateScoreline({
        rngSeed: "save-42",
        fixtureId: `fixture-${i}`,
        home: AVG,
        away: AVG,
      });
      scorelines.add(`${result.homeGoals}-${result.awayGoals}`);
    }
    expect(scorelines.size).toBeGreaterThan(1);
  });
});

// 5. Calibration: 75 vs 75 over 10k sims (true 44.3 / 25.7 / 30.0, mean 2.664)
describe("calibration at all-75 ratings", () => {
  it("matches the expected outcome distribution over 10k sims", () => {
    const { homeWinPct, drawPct, awayWinPct, meanGoals } = tallyOutcomes(
      10_000,
      AVG,
      AVG,
      "calibration-seed",
      "f",
    );
    expect(homeWinPct).toBeGreaterThanOrEqual(42);
    expect(homeWinPct).toBeLessThanOrEqual(47);
    expect(drawPct).toBeGreaterThanOrEqual(23);
    expect(drawPct).toBeLessThanOrEqual(28);
    expect(awayWinPct).toBeGreaterThanOrEqual(28);
    expect(awayWinPct).toBeLessThanOrEqual(32);
    expect(meanGoals).toBeGreaterThanOrEqual(2.56);
    expect(meanGoals).toBeLessThanOrEqual(2.76);
  });
});

// 6. Favourite checks on real fitted rating pairs
describe("favourite checks", () => {
  it("gives City home xG of about 2.13-0.91 against Brentford", () => {
    const xg = expectedGoals(CITY, BRENTFORD);
    expect(xg.homeXg).toBeGreaterThanOrEqual(2.08);
    expect(xg.homeXg).toBeLessThanOrEqual(2.18);
    expect(xg.awayXg).toBeGreaterThanOrEqual(0.86);
    expect(xg.awayXg).toBeLessThanOrEqual(0.96);
  });

  it("makes City home favourites at about 65% wins over 10k sims", () => {
    const { homeWinPct } = tallyOutcomes(
      10_000,
      CITY,
      BRENTFORD,
      "favourite-seed",
      "c",
    );
    expect(homeWinPct).toBeGreaterThanOrEqual(62);
    expect(homeWinPct).toBeLessThanOrEqual(69);
  });

  it("keeps City favourites away at Brentford (about 49.8% away wins)", () => {
    const { awayWinPct } = tallyOutcomes(
      10_000,
      BRENTFORD,
      CITY,
      "favourite-seed",
      "r",
    );
    expect(awayWinPct).toBeGreaterThanOrEqual(47);
    expect(awayWinPct).toBeLessThanOrEqual(53);
  });

  it("aggregates league round robins to 2.72-2.94 goals/game, 23-24% draws, no clamp hits", () => {
    const poissonPmf = (k: number, lambda: number): number => {
      let factorial = 1;
      for (let i = 2; i <= k; i++) factorial *= i;
      return (Math.exp(-lambda) * lambda ** k) / factorial;
    };

    const teamsByLeague = new Map<string, typeof PRESET_TEAM>();
    for (const team of PRESET_TEAM) {
      const teams = teamsByLeague.get(team.league) ?? [];
      teams.push(team);
      teamsByLeague.set(team.league, teams);
    }

    let matches = 0;
    let goalsSum = 0;
    let drawProbabilitySum = 0;
    let clampHits = 0;

    for (const teams of teamsByLeague.values()) {
      for (const homeTeam of teams) {
        for (const awayTeam of teams) {
          if (homeTeam === awayTeam) continue;
          const xg = expectedGoals(
            ratings(
              homeTeam.attackRat,
              homeTeam.defenseRat,
              homeTeam.midfieldRat,
            ),
            ratings(
              awayTeam.attackRat,
              awayTeam.defenseRat,
              awayTeam.midfieldRat,
            ),
          );
          matches++;
          goalsSum += xg.homeXg + xg.awayXg;
          if (
            xg.homeXg <= XG_MIN ||
            xg.homeXg >= XG_MAX ||
            xg.awayXg <= XG_MIN ||
            xg.awayXg >= XG_MAX
          ) {
            clampHits++;
          }
          let drawProbability = 0;
          for (let k = 0; k <= 20; k++) {
            drawProbability +=
              poissonPmf(k, xg.homeXg) * poissonPmf(k, xg.awayXg);
          }
          drawProbabilitySum += drawProbability;
        }
      }
    }

    const goalsPerGame = goalsSum / matches;
    const drawPct = (drawProbabilitySum / matches) * 100;
    expect(goalsPerGame).toBeGreaterThanOrEqual(2.72);
    expect(goalsPerGame).toBeLessThanOrEqual(2.94);
    expect(drawPct).toBeGreaterThanOrEqual(23);
    expect(drawPct).toBeLessThanOrEqual(24);
    expect(clampHits).toBe(0);
  });
});
