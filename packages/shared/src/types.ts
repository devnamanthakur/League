import type {
  ResultSource,
  Tiebreaker,
  save_status,
  modes,
  member_status,
  JsonValue,
} from "./constants";

export interface User {
  userId: string;
  name: string;
  email: string;
  createdAt: string;
}
export interface UserRecord extends User {
  passwordHash: string;
}

export interface Save {
  saveId: string;
  competitionId: string;
  hostUserId: string;
  inviteCode: string;
  status: save_status;
  mode: modes;
  number: number;
  name: string;
  rngSeed: string;
  createdAt: string;
  currentSeasonId: string | null;
}

export interface SaveMember {
  saveMemberId: string;
  saveId: string;
  userId: string;
  teamId: string | null;
  autoSim: boolean;
  status: member_status;
  joinedAt: string;
}

export interface SaveEvent {
  saveEventId: string;
  saveId: string;
  actorUserId: string | null;
  type: string;
  payload: JsonValue;
  createdAt: string;
}

export interface Season {
  seasonId: string;
  saveId: string;
  number: number;
  label: string;
}

export interface SeasonTeam {
  seasonTeamId: string;
  seasonCompetitionId: string;
  teamId: string;
  attackRating: number;
  midfieldRating: number;
  defenseRating: number;
}

export interface Competition {
  competitionId: string;
  name: string;
  avatar: string;
  createdAt: string;
  ownerId: string | null;
}

export interface SeasonCompetition {
  seasonCompetitionId: string;
  seasonId: string;
  competitionId: string;
  pointsWin: number;
  pointsLoss: number;
  pointsDraw: number;
  tiebreakers: Tiebreaker[];
}

export interface Team {
  teamId: string;
  name: string;
  attackRating: number;
  midfieldRating: number;
  defenseRating: number;
}

export interface Fixture {
  fixtureId: string;
  seasonCompetitionId: string;
  homeTeamId: string;
  awayTeamId: string;
  leg: 1 | 2 | null;
  matchDay: number;
  createdAt: string;
}

export interface Result {
  fixtureId: string;
  homeGoals: number;
  awayGoals: number;
  source: ResultSource;
  createdAt: string;
  enteredByUserId: string | null;
}

export interface StandingRow {
  competitionId: string;
  position: number;
  teamId: string;
  teamName: string;
  goalsScored: number;
  goalsConceded: number;
  goalDifference: number;
  pointsScored: number;
  gamesPlayed: number;
  won: number;
  loss: number;
  draw: number;
}
