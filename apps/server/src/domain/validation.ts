import {
  TEAMS_PER_LEAGUE_MAX,
  type Fixture,
  type Tiebreaker,
} from "@league/shared";
import { MIN_ACTIVE_MEMBERS, TEAMS_PER_LEAGUE_MIN } from "@league/shared";
import { type save_status, type member_status } from "@league/shared";

//TYPES
export type Validation_code =
  | "LEAGUE_FULL"
  | "LEAGUE_TOO_SMALL"
  | "EMPTY_LOBBY"
  | "LOBBY_SIZE_EXCEEDED"
  | "LOBBY_INACTIVE"
  | "ALREADYINLOBBY"
  | "ROSTER_PICK_FULL"
  | "ROSTER_ABSENT"
  | "SAVE_NOT_LOBBY"
  | "SAVE_ARCHIVED"
  | "MEMBER_WITHOUT_TEAM"
  | "DUPLICATE"
  | "INVALID_TEAM"
  | "OPERATION_NOT_ALLOWED"
  | "INVALID_TRANSITION"
  | "WRONG_CONFIG"
  | "RESULT_ALREADY_EXISTS"
  | "NOT_IN_SEASON"
  | "INVALID_ENTERER"
  | "INACTIVE_USER"
  | "ENTERER_MISMATCH"
  | "NOT_IN_LOBBY"
  | "TEAM_ALREADY_CLAIMED";

export type SaveOperations =
  | "join"
  | "pickTeam"
  | "enterResult"
  | "automate"
  | "forceSim"
  | "removeMember";
//an error class for the validation as we cant use ApiError here as this is domain
export type MemberSnapshot = {
  userId: string;
  status: member_status;
  teamId: string | null; //the team that the member has chosen
};

export type JoinInput = {
  save_status: save_status;
  userId: string; //the person who wants to join
  members: readonly MemberSnapshot[]; //People who are already in the save
  roster: readonly string[]; //the roster of the save
};

export type TeamClaimInput = {
  saveStatus: save_status;
  userId: string;
  teamId: string; //not an array because the user will pick only one team
  members: readonly MemberSnapshot[];
  roster: readonly string[]; //roster for that particular save
};

export type StartInput = {
  saveStatus: save_status;
  hostUserId: string;
  members: readonly MemberSnapshot[];
  roster: readonly string[];
};

export type Config = {
  pointsWin: number;
  pointsLoss: number;
  pointsDraw: number;
  SeasonNumber: number;
  tiebreakers: readonly Tiebreaker[];
};

export type RatingsInput = {
  attackRat: number;
  defenseRat: number;
  midfieldRat: number;
};

export type FixtureSnapshot = Pick<
  Fixture,
  "fixtureId" | "seasonCompetitionId"
>;

export type ResultDraft =
  | {
      source: "user";
      homeGoals: number;
      awayGoals: number;
      enteredByUserId: string;
    }
  | {
      source: "simulated";
      homeGoals: number;
      awayGoals: number;
      enteredByUserId: null;
    };

export type ResultEntryInput = {
  saveStatus: save_status;
  fixture: FixtureSnapshot;
  currentCompetitionIds: readonly string[];
  existingResult: { fixtureId: string } | null;
  result: ResultDraft;
  enterer: MemberSnapshot | null;
};

//CLASSES
export class ValidationError extends Error {
  readonly code: Validation_code; //reason shouldn't change after it is thrown

  constructor(code: Validation_code, message: string) {
    super(message);
    this.name = "ValidationError";
    this.code = code;
  }
}

//FUNCTIONS
export function validateRosterSize(teamIds: readonly string[]): void {
  if (teamIds.length > TEAMS_PER_LEAGUE_MAX) {
    throw new ValidationError(
      "LEAGUE_FULL",
      `League is full: cannot exceed ${TEAMS_PER_LEAGUE_MAX} teams`,
    );
  }

  if (teamIds.length < TEAMS_PER_LEAGUE_MIN) {
    throw new ValidationError(
      "LEAGUE_TOO_SMALL",
      `League needs at least ${TEAMS_PER_LEAGUE_MIN} teams`,
    );
  }
}

export function validateLobbyCapacity(
  members: readonly MemberSnapshot[],
  rosterSize: number,
) {
  let activeMembers: number = 0;
  for (let i = 0; i < members.length; i++) {
    if (members[i]?.status == "active") {
      activeMembers++; //increasing the count of active members
    }

    if (activeMembers > rosterSize) {
      throw new ValidationError(
        "LOBBY_SIZE_EXCEEDED",
        "Lobby size exceeded: members cannot exceed roster size",
      );
    }
  }
  if (activeMembers < 1) {
    throw new ValidationError(
      "EMPTY_LOBBY",
      "Empty lobby there should be at least 1 active member",
    );
  }
}

export function validateCanJoin(Ci: JoinInput) {
  if (Ci.save_status == "archived" || Ci.save_status == "active") {
    throw new ValidationError("LOBBY_INACTIVE", "Lobby is archived or active");
  }
  let activeMembers: number = 0;
  for (let i = 0; i < Ci.members.length; i++) {
    if (Ci.userId == Ci.members[i]?.userId) {
      throw new ValidationError(
        "ALREADYINLOBBY",
        "user is already in the lobby",
      );
    }

    if (Ci.members[i]?.status == "active") {
      activeMembers++;
    }
  }
  if (activeMembers == Ci.roster.length) {
    throw new ValidationError(
      "ROSTER_PICK_FULL",
      "Roster is full there are no teams left to pick",
    );
  }

  //todo remove members teams count as claimed and never becomes free logic not written yet
}

export function validateTeamClaim(Ti: TeamClaimInput) {
  //checking if the save status is lobby and not archived
  if (Ti.saveStatus != "lobby") {
    throw new ValidationError(
      "LOBBY_INACTIVE",
      `Cannot pick a team while the save is ${Ti.saveStatus}`,
    );
  }

  const claimant = Ti.members.find((m) => m.userId == Ti.userId); //find the user id in members
  if (!claimant) {
    throw new ValidationError(
      "NOT_IN_LOBBY",
      "User is not a member of this save",
    );
  }

  if (claimant.status != "active") {
    throw new ValidationError(
      "LOBBY_INACTIVE",
      "Removed members cannot pick a team",
    );
  }
  if (!Ti.roster.includes(Ti.teamId)) {
    throw new ValidationError(
      "ROSTER_ABSENT",
      "Selected Team is not in this roster",
    );
  }
  const owner = Ti.members.find(
    (m) =>
      m.status === "active" && m.teamId == Ti.teamId && m.userId !== Ti.userId,
  );
  if (owner) {
    throw new ValidationError(
      "TEAM_ALREADY_CLAIMED",
      "The team is already assigned to another member",
    );
  }

  if (claimant.teamId !== null) {
    throw new ValidationError(
      "OPERATION_NOT_ALLOWED",
      "A team has already been picked and cannot be changed",
    );
  }

  //v1 does not allow changes
}

export function validateCanStart(Cs: StartInput) {
  //storing the roster team ids in a set so that i can compare them to the member teamId
  const validTeamsIds = new Set(Cs.roster);
  if (Cs.saveStatus == "active") {
    throw new ValidationError(
      "SAVE_NOT_LOBBY",
      "Save status is not lobby; it is active",
    );
  }

  if (Cs.saveStatus == "archived") {
    throw new ValidationError(
      "SAVE_ARCHIVED",
      "Save status is not lobby; it is archived",
    );
  }

  if (
    !Cs.members.some((m) => m.userId == Cs.hostUserId && m.status == "active")
  ) {
    throw new ValidationError(
      "LOBBY_INACTIVE",
      "Host is not an active member of this save",
    );
  }

  let activeMembers: number = 0;
  for (let i = 0; i < Cs.members.length; i++) {
    if (Cs.hostUserId == Cs.members[i]?.userId) {
      if (Cs.members[i]?.status != "active") {
        throw new ValidationError(
          "LOBBY_INACTIVE",
          "Lobby is inactive because host is removed",
        );
      }
    }

    if (Cs.members[i]?.status == "active") {
      activeMembers++;
    }
    //if the player is active and has not selected a team yet
    if (Cs.members[i]?.teamId == null && Cs.members[i]?.status == "active") {
      throw new ValidationError(
        "MEMBER_WITHOUT_TEAM",
        "There is a member in this lobby who is without a team",
      );
    }
    for (let j = i + 1; j < Cs.members.length; j++) {
      if (
        Cs.members[i]?.teamId == Cs.members[j]?.teamId &&
        Cs.members[j]?.status == "active" &&
        Cs.members[i]?.status == "active"
      ) {
        throw new ValidationError(
          "DUPLICATE",
          `${Cs.members[i]?.userId}  &  ${Cs.members[j]?.userId} have chosen the same team (duplicate); this is not allowed`,
        );
      }
    }
    if (
      Cs.members[i]?.status == "active" &&
      !validTeamsIds.has(Cs.members[i]!.teamId!)
    ) {
      throw new ValidationError(
        "INVALID_TEAM",
        "member team is not valid and doesn't exist in the current roster",
      );
    }
  }

  if (activeMembers < MIN_ACTIVE_MEMBERS) {
    throw new ValidationError(
      "LOBBY_INACTIVE",
      `A league needs at least ${MIN_ACTIVE_MEMBERS} active member`,
    );
  }
}

const ALLOWED_OPERATIONS: Record<save_status, readonly SaveOperations[]> = {
  lobby: ["join", "pickTeam", "removeMember"],
  active: ["enterResult", "automate", "forceSim", "removeMember"],
  archived: [],
};
export function assertOperationAllowed(
  status: save_status,
  operation: SaveOperations,
): void {
  if (!ALLOWED_OPERATIONS[status]?.includes(operation)) {
    throw new ValidationError(
      "OPERATION_NOT_ALLOWED",
      `Cannot ${operation} while the save is ${status}`,
    );
  }
}

const ALLOWED_TRANSITIONS: Record<save_status, readonly save_status[]> = {
  lobby: ["active", "archived"],
  active: ["archived"],
  archived: [],
};

export function assertStatusTransition(
  from: save_status,
  to: save_status,
): void {
  if (!ALLOWED_TRANSITIONS[from]?.includes(to)) {
    throw new ValidationError(
      "INVALID_TRANSITION",
      `Cannot move a save from "${from}" to "${to}"`,
    );
  }
}

export function validateSeasonConfig(Cf: Config) {
  if (Cf.pointsWin < Cf.pointsDraw || Cf.pointsWin < Cf.pointsLoss) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong config pointsWin cannot be less than pointsDraw or pointsLoss",
    );
  }
  if (Cf.tiebreakers.length === 0) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong config tiebreaker rules cannot be empty",
    );
  }

  if (Cf.SeasonNumber < 1) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong config season number cannot be less than 1",
    );
  }
}

export function validateRating(Rt: RatingsInput) {
  const valid = (v: number) => Number.isInteger(v) && v >= 0 && v <= 100;
  if (!valid(Rt.attackRat)) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong attack rating: expected integer 0–100",
    );
  }
  if (!valid(Rt.defenseRat)) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong defense rating: expected integer 0–100",
    );
  }
  if (!valid(Rt.midfieldRat)) {
    throw new ValidationError(
      "WRONG_CONFIG",
      "Wrong midfield rating: expected integer 0–100",
    );
  }
}

export function validateResultEntry(Re: ResultEntryInput) {
  if (Re.saveStatus != "active") {
    throw new ValidationError(
      "LOBBY_INACTIVE",
      "Results can only be entered while the save is active",
    );
  }

  if (
    !Number.isInteger(Re.result.homeGoals) || //to avoid NAN/fraction issue
    !Number.isInteger(Re.result.awayGoals) ||
    Re.result.homeGoals < 0 ||
    Re.result.awayGoals < 0
  ) {
    throw new ValidationError("WRONG_CONFIG", "The goals config is wrong");
  }
  const currentCompetitionIds: readonly string[] = Re.currentCompetitionIds;

  const validSeasonId = currentCompetitionIds.includes(
    Re.fixture.seasonCompetitionId,
  );

  if (!validSeasonId) {
    throw new ValidationError(
      "NOT_IN_SEASON",
      "Current Competition is not in current season",
    );
  }

  if (Re.existingResult != null) {
    throw new ValidationError(
      "RESULT_ALREADY_EXISTS",
      "Result of this fixture already exists",
    );
  }

  if (Re.result.source == "user") {
    if (Re.enterer == null) {
      throw new ValidationError(
        "INVALID_ENTERER",
        "Enterer is invalid and doesn't exist on this save",
      );
    }

    if (Re.enterer != null && Re.enterer.status != "active") {
      throw new ValidationError(
        "INACTIVE_USER",
        "The user who entered the result is inactive",
      );
    }

    if (Re.result.enteredByUserId != Re.enterer.userId) {
      throw new ValidationError(
        "ENTERER_MISMATCH",
        "The enterer user id and the enteredByUserId don't match",
      );
    }
  }
}
