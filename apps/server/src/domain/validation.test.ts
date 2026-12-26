import { describe, expect, it } from "vitest";

import {
  TEAMS_PER_LEAGUE_MAX,
  TEAMS_PER_LEAGUE_MIN,
  type save_status,
} from "@league/shared";

import {
  ValidationError,
  assertOperationAllowed,
  assertStatusTransition,
  validateCanJoin,
  validateCanStart,
  validateLobbyCapacity,
  validateRating,
  validateResultEntry,
  validateRosterSize,
  validateSeasonConfig,
  validateTeamClaim,
  type JoinInput,
  type StartInput,
  type Config,
  type MemberSnapshot,
  type ResultEntryInput,
  type SaveOperations,
  type TeamClaimInput,
  type Validation_code,
} from "./validation.ts";

function teamIds(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `team-${index + 1}`);
}

function member(overrides: Partial<MemberSnapshot> = {}): MemberSnapshot {
  return {
    userId: "user-1",
    status: "active",
    teamId: "team-1",
    ...overrides,
  };
}

/**
 * Asserts that `fn` throws a ValidationError with the expected code.
 * Only the code is checked; messages are free to change.
 */
function expectCode(fn: () => unknown, code: Validation_code): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).code).toBe(code);
    return;
  }

  throw new Error(
    `Expected ValidationError with code "${code}" but nothing was thrown`,
  );
}

function makeJoinInput(overrides: Partial<JoinInput> = {}): JoinInput {
  return {
    save_status: "lobby",
    userId: "user-new",
    members: [member({ userId: "user-1", teamId: null })],
    roster: teamIds(TEAMS_PER_LEAGUE_MIN),
    ...overrides,
  };
}

function makeTeamClaimInput(
  overrides: Partial<TeamClaimInput> = {},
): TeamClaimInput {
  return {
    saveStatus: "lobby",
    userId: "user-1",
    teamId: "team-1",
    members: [
      member({ userId: "user-1", teamId: null }),
      member({ userId: "user-2", teamId: null }),
    ],
    roster: ["team-1", "team-2"],
    ...overrides,
  };
}

function makeStartInput(
  overrides: Partial<StartInput> = {},
): StartInput {
  const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
  const members = roster.map((teamId, index) =>
    member({ userId: `user-${index + 1}`, teamId }),
  );

  return {
    saveStatus: "lobby",
    hostUserId: "user-1",
    members,
    roster,
    ...overrides,
  };
}

function makeSeasonConfig(overrides: Partial<Config> = {}): Config {
  return {
    pointsWin: 3,
    pointsLoss: 0,
    pointsDraw: 1,
    SeasonNumber: 1,
    tiebreakers: ["total_goal_difference"],
    ...overrides,
  };
}

function makeResultEntryInput(
  overrides: Partial<ResultEntryInput> = {},
): ResultEntryInput {
  return {
    saveStatus: "active",
    fixture: { fixtureId: "fixture-1", seasonCompetitionId: "sc-1" },
    currentCompetitionIds: ["sc-1"],
    existingResult: null,
    result: {
      source: "simulated",
      homeGoals: 2,
      awayGoals: 1,
      enteredByUserId: null,
    },
    enterer: null,
    ...overrides,
  };
}

function makeUserResultInput(
  overrides: Partial<ResultEntryInput> = {},
): ResultEntryInput {
  return makeResultEntryInput({
    result: {
      source: "user",
      homeGoals: 2,
      awayGoals: 1,
      enteredByUserId: "user-1",
    },
    enterer: member({ userId: "user-1" }),
    ...overrides,
  });
}

describe("ValidationError", () => {
  it("is an Error that carries the validation code", () => {
    const error = new ValidationError("DUPLICATE", "duplicate team");

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.name).toBe("ValidationError");
    expect(error.code).toBe("DUPLICATE");
    expect(error.message).toBe("duplicate team");
  });
});

describe("validateRosterSize", () => {
  it("accepts the minimum roster size", () => {
    expect(() =>
      validateRosterSize(teamIds(TEAMS_PER_LEAGUE_MIN)),
    ).not.toThrow();
  });

  it("accepts the maximum roster size", () => {
    expect(() =>
      validateRosterSize(teamIds(TEAMS_PER_LEAGUE_MAX)),
    ).not.toThrow();
  });

  it("rejects a roster smaller than the minimum", () => {
    expectCode(
      () => validateRosterSize(teamIds(TEAMS_PER_LEAGUE_MIN - 1)),
      "LEAGUE_TOO_SMALL",
    );
  });

  it("rejects a roster larger than the maximum", () => {
    expectCode(
      () => validateRosterSize(teamIds(TEAMS_PER_LEAGUE_MAX + 1)),
      "LEAGUE_FULL",
    );
  });
});

describe("validateLobbyCapacity", () => {
  it("accepts a lobby with at least one active member", () => {
    expect(() => validateLobbyCapacity([member()], 2)).not.toThrow();
  });

  it("rejects an empty lobby", () => {
    expectCode(() => validateLobbyCapacity([], 2), "EMPTY_LOBBY");
  });

  it("rejects a lobby with only removed members", () => {
    expectCode(
      () => validateLobbyCapacity([member({ status: "removed" })], 2),
      "EMPTY_LOBBY",
    );
  });

  it("rejects more active members than roster spots", () => {
    expectCode(
      () =>
        validateLobbyCapacity(
          [member(), member({ userId: "user-2", teamId: "team-2" })],
          1,
        ),
      "LOBBY_SIZE_EXCEEDED",
    );
  });

  it("accepts active members equal to the roster size", () => {
    expect(() =>
      validateLobbyCapacity(
        [member(), member({ userId: "user-2", teamId: "team-2" })],
        2,
      ),
    ).not.toThrow();
  });

  it("does not count removed members toward capacity", () => {
    expect(() =>
      validateLobbyCapacity(
        [
          member(),
          member({ userId: "user-2", status: "removed", teamId: null }),
        ],
        1,
      ),
    ).not.toThrow();
  });
});

describe("validateCanJoin", () => {
  it("allows a new user to join an open lobby", () => {
    expect(() => validateCanJoin(makeJoinInput())).not.toThrow();
  });

  it.each(["active", "archived"] as const)(
    "rejects joining a save that is %s",
    (saveStatus) => {
      expectCode(
        () => validateCanJoin(makeJoinInput({ save_status: saveStatus })),
        "LOBBY_INACTIVE",
      );
    },
  );

  it("rejects a user who is already in the lobby", () => {
    expectCode(
      () => validateCanJoin(makeJoinInput({ userId: "user-1" })),
      "ALREADYINLOBBY",
    );
  });

  it("rejects a user who was removed from the lobby", () => {
    expectCode(
      () =>
        validateCanJoin(
          makeJoinInput({
            userId: "user-1",
            members: [member({ userId: "user-1", status: "removed" })],
          }),
        ),
      "ALREADYINLOBBY",
    );
  });

  it("rejects joining when active members fill the roster", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
    const members = roster.map((teamId, index) =>
      member({ userId: `user-${index + 1}`, teamId }),
    );

    expectCode(
      () => validateCanJoin(makeJoinInput({ members, roster })),
      "ROSTER_PICK_FULL",
    );
  });

  it("treats an empty roster as full (current behavior)", () => {
    expectCode(
      () => validateCanJoin(makeJoinInput({ members: [], roster: [] })),
      "ROSTER_PICK_FULL",
    );
  });

  it("does not count removed members as active", () => {
    expect(() =>
      validateCanJoin(
        makeJoinInput({
          members: [member({ userId: "user-1", status: "removed" })],
        }),
      ),
    ).not.toThrow();
  });

  it("checks save status before duplicate membership", () => {
    expectCode(
      () =>
        validateCanJoin(
          makeJoinInput({ save_status: "archived", userId: "user-1" }),
        ),
      "LOBBY_INACTIVE",
    );
  });

  it("checks duplicate membership before roster capacity", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
    const members = roster.map((teamId, index) =>
      member({ userId: `user-${index + 1}`, teamId }),
    );

    expectCode(
      () =>
        validateCanJoin(
          makeJoinInput({ userId: "user-1", members, roster }),
        ),
      "ALREADYINLOBBY",
    );
  });
});

describe("validateTeamClaim", () => {
  it("allows an active member to claim a free team from the roster", () => {
    expect(() => validateTeamClaim(makeTeamClaimInput())).not.toThrow();
  });

  it.each(["active", "archived"] as const)(
    "rejects claiming a team while the save is %s",
    (saveStatus) => {
      expectCode(
        () => validateTeamClaim(makeTeamClaimInput({ saveStatus })),
        "LOBBY_INACTIVE",
      );
    },
  );

  it("rejects a user who is not a member of the save", () => {
    expectCode(
      () => validateTeamClaim(makeTeamClaimInput({ userId: "user-3" })),
      "NOT_IN_LOBBY",
    );
  });

  it("rejects a removed member", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({
            members: [
              member({ userId: "user-1", status: "removed", teamId: null }),
            ],
          }),
        ),
      "LOBBY_INACTIVE",
    );
  });

  it("rejects a team that is not in the roster", () => {
    expectCode(
      () => validateTeamClaim(makeTeamClaimInput({ teamId: "team-99" })),
      "ROSTER_ABSENT",
    );
  });

  it("rejects a team already claimed by another active member", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({
            members: [
              member({ userId: "user-1", teamId: null }),
              member({ userId: "user-2", teamId: "team-1" }),
            ],
          }),
        ),
      "TEAM_ALREADY_CLAIMED",
    );
  });

  it("allows claiming a team owned by a removed member", () => {
    expect(() =>
      validateTeamClaim(
        makeTeamClaimInput({
          members: [
            member({ userId: "user-1", teamId: null }),
            member({
              userId: "user-2",
              status: "removed",
              teamId: "team-1",
            }),
          ],
        }),
      ),
    ).not.toThrow();
  });

  it("rejects changing a team once one has been picked", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({
            members: [member({ userId: "user-1", teamId: "team-2" })],
          }),
        ),
      "OPERATION_NOT_ALLOWED",
    );
  });

  it("rejects re-picking the same team", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({
            members: [member({ userId: "user-1", teamId: "team-1" })],
          }),
        ),
      "OPERATION_NOT_ALLOWED",
    );
  });

  it("checks roster membership before an already-picked team", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({
            teamId: "team-99",
            members: [member({ userId: "user-1", teamId: "team-2" })],
          }),
        ),
      "ROSTER_ABSENT",
    );
  });

  it("checks save status before membership", () => {
    expectCode(
      () =>
        validateTeamClaim(
          makeTeamClaimInput({ saveStatus: "archived", userId: "user-3" }),
        ),
      "LOBBY_INACTIVE",
    );
  });
});

describe("validateCanStart", () => {
  it("accepts a lobby where every active member has a unique valid team", () => {
    expect(() => validateCanStart(makeStartInput())).not.toThrow();
  });

  it("rejects starting an active save", () => {
    expectCode(
      () => validateCanStart(makeStartInput({ saveStatus: "active" })),
      "SAVE_NOT_LOBBY",
    );
  });

  it("rejects starting an archived save", () => {
    expectCode(
      () => validateCanStart(makeStartInput({ saveStatus: "archived" })),
      "SAVE_ARCHIVED",
    );
  });

  it("rejects a host who is not a member", () => {
    expectCode(
      () => validateCanStart(makeStartInput({ hostUserId: "user-99" })),
      "LOBBY_INACTIVE",
    );
  });

  it("rejects a host who has been removed", () => {
    expectCode(
      () =>
        validateCanStart(
          makeStartInput({
            members: [
              member({ userId: "user-1", status: "removed", teamId: "team-1" }),
              member({ userId: "user-2", teamId: "team-2" }),
            ],
          }),
        ),
      "LOBBY_INACTIVE",
    );
  });

  it("rejects an active member without a team", () => {
    expectCode(
      () =>
        validateCanStart(
          makeStartInput({
            members: [
              member({ userId: "user-1", teamId: "team-1" }),
              member({ userId: "user-2", teamId: null }),
            ],
          }),
        ),
      "MEMBER_WITHOUT_TEAM",
    );
  });

  it("rejects duplicate teams between active members", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
    const members = roster.map((_, index) =>
      member({ userId: `user-${index + 1}`, teamId: roster[0]! }),
    );

    expectCode(
      () => validateCanStart(makeStartInput({ members, roster })),
      "DUPLICATE",
    );
  });

  it("checks duplicates before team validity", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
    const members = roster.map((_, index) =>
      member({ userId: `user-${index + 1}`, teamId: "team-99" }),
    );

    expectCode(
      () => validateCanStart(makeStartInput({ members, roster })),
      "DUPLICATE",
    );
  });

  it("rejects an active member whose team is not in the roster", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);
    const members = roster.map((teamId, index) =>
      member({
        userId: `user-${index + 1}`,
        teamId: index === 0 ? teamId : "team-99",
      }),
    );

    expectCode(
      () => validateCanStart(makeStartInput({ members, roster })),
      "INVALID_TEAM",
    );
  });

  it("rejects a lobby below the minimum number of active members", () => {
    const roster = teamIds(TEAMS_PER_LEAGUE_MIN);

    expectCode(
      () =>
        validateCanStart(
          makeStartInput({
            members: [member({ userId: "user-1", teamId: roster[0]! })],
            roster,
          }),
        ),
      "LOBBY_INACTIVE",
    );
  });

  it("ignores removed members without teams", () => {
    const input = makeStartInput();

    expect(() =>
      validateCanStart(
        makeStartInput({
          members: [
            ...input.members,
            member({ userId: "user-removed", status: "removed", teamId: null }),
          ],
        }),
      ),
    ).not.toThrow();
  });

  it("ignores teams held by removed members when checking duplicates", () => {
    const input = makeStartInput();

    expect(() =>
      validateCanStart(
        makeStartInput({
          members: [
            ...input.members,
            member({
              userId: "user-removed",
              status: "removed",
              teamId: input.members[0]!.teamId,
            }),
          ],
        }),
      ),
    ).not.toThrow();
  });
});

const ALL_OPERATIONS: readonly SaveOperations[] = [
  "join",
  "pickTeam",
  "enterResult",
  "automate",
  "forceSim",
  "removeMember",
];

const ALLOWED_OPERATIONS: Record<save_status, readonly SaveOperations[]> = {
  lobby: ["join", "pickTeam", "removeMember"],
  active: ["enterResult", "automate", "forceSim", "removeMember"],
  archived: [],
};

describe("assertOperationAllowed", () => {
  const operationCases = (["lobby", "active", "archived"] as const).flatMap(
    (status) =>
      ALL_OPERATIONS.map((operation) => ({
        status,
        operation,
        allowed: ALLOWED_OPERATIONS[status]?.includes(operation) ?? false,
      })),
  );

  it.each(operationCases)(
    "$status allows $operation: $allowed",
    ({ status, operation, allowed }) => {
      if (allowed) {
        expect(() => assertOperationAllowed(status, operation)).not.toThrow();
      } else {
        expectCode(
          () => assertOperationAllowed(status, operation),
          "OPERATION_NOT_ALLOWED",
        );
      }
    },
  );
});

const ALLOWED_TRANSITIONS: Record<save_status, readonly save_status[]> = {
  lobby: ["active", "archived"],
  active: ["archived"],
  archived: [],
};

describe("assertStatusTransition", () => {
  const transitionCases = (["lobby", "active", "archived"] as const).flatMap(
    (from) =>
      (["lobby", "active", "archived"] as const).map((to) => ({
        from,
        to,
        allowed: ALLOWED_TRANSITIONS[from]?.includes(to) ?? false,
      })),
  );

  it.each(transitionCases)(
    "$from -> $to: $allowed",
    ({ from, to, allowed }) => {
      if (allowed) {
        expect(() => assertStatusTransition(from, to)).not.toThrow();
      } else {
        expectCode(
          () => assertStatusTransition(from, to),
          "INVALID_TRANSITION",
        );
      }
    },
  );
});

describe("validateSeasonConfig", () => {
  it("accepts a valid configuration", () => {
    expect(() => validateSeasonConfig(makeSeasonConfig())).not.toThrow();
  });

  it("accepts configs where win points equal draw and loss points", () => {
    expect(() =>
      validateSeasonConfig(
        makeSeasonConfig({ pointsWin: 1, pointsDraw: 1, pointsLoss: 1 }),
      ),
    ).not.toThrow();
  });

  it("rejects win points below draw points", () => {
    expectCode(
      () =>
        validateSeasonConfig(makeSeasonConfig({ pointsWin: 2, pointsDraw: 3 })),
      "WRONG_CONFIG",
    );
  });

  it("rejects win points below loss points", () => {
    expectCode(
      () =>
        validateSeasonConfig(makeSeasonConfig({ pointsWin: 0, pointsLoss: 1 })),
      "WRONG_CONFIG",
    );
  });

  it("rejects an empty tiebreaker list", () => {
    expectCode(
      () => validateSeasonConfig(makeSeasonConfig({ tiebreakers: [] })),
      "WRONG_CONFIG",
    );
  });

  it.each([0, -1])("rejects season number %i", (seasonNumber) => {
    expectCode(
      () =>
        validateSeasonConfig(makeSeasonConfig({ SeasonNumber: seasonNumber })),
      "WRONG_CONFIG",
    );
  });

  it("accepts season number 1", () => {
    expect(() =>
      validateSeasonConfig(makeSeasonConfig({ SeasonNumber: 1 })),
    ).not.toThrow();
  });
});

describe("validateRating", () => {
  const invalidRatings = [-1, 101, 1.5, Number.NaN, Number.POSITIVE_INFINITY];

  it("accepts the boundary values", () => {
    expect(() =>
      validateRating({ attackRat: 0, defenseRat: 100, midfieldRat: 50 }),
    ).not.toThrow();
  });

  it.each(invalidRatings)("rejects attack rating %s", (attackRat) => {
    expectCode(
      () => validateRating({ attackRat, defenseRat: 50, midfieldRat: 50 }),
      "WRONG_CONFIG",
    );
  });

  it.each(invalidRatings)("rejects defense rating %s", (defenseRat) => {
    expectCode(
      () => validateRating({ attackRat: 50, defenseRat, midfieldRat: 50 }),
      "WRONG_CONFIG",
    );
  });

  it.each(invalidRatings)("rejects midfield rating %s", (midfieldRat) => {
    expectCode(
      () => validateRating({ attackRat: 50, defenseRat: 50, midfieldRat }),
      "WRONG_CONFIG",
    );
  });
});

describe("validateResultEntry", () => {
  it("accepts a valid simulated result", () => {
    expect(() => validateResultEntry(makeResultEntryInput())).not.toThrow();
  });

  it("accepts a valid user-entered result", () => {
    expect(() => validateResultEntry(makeUserResultInput())).not.toThrow();
  });

  it("ignores the enterer for simulated results", () => {
    expect(() =>
      validateResultEntry(makeResultEntryInput({ enterer: member() })),
    ).not.toThrow();
  });

  it.each(["lobby", "archived"] as const)(
    "rejects entering results while the save is %s",
    (saveStatus) => {
      expectCode(
        () => validateResultEntry(makeResultEntryInput({ saveStatus })),
        "LOBBY_INACTIVE",
      );
    },
  );

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects home goals of %s",
    (homeGoals) => {
      expectCode(
        () =>
          validateResultEntry(
            makeResultEntryInput({
              result: {
                source: "simulated",
                homeGoals,
                awayGoals: 0,
                enteredByUserId: null,
              },
            }),
          ),
        "WRONG_CONFIG",
      );
    },
  );

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects away goals of %s",
    (awayGoals) => {
      expectCode(
        () =>
          validateResultEntry(
            makeResultEntryInput({
              result: {
                source: "simulated",
                homeGoals: 0,
                awayGoals,
                enteredByUserId: null,
              },
            }),
          ),
        "WRONG_CONFIG",
      );
    },
  );

  it("rejects a fixture from a competition outside the current season", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeResultEntryInput({ currentCompetitionIds: ["sc-2"] }),
        ),
      "NOT_IN_SEASON",
    );
  });

  it("rejects a fixture that already has a result", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeResultEntryInput({ existingResult: { fixtureId: "fixture-1" } }),
        ),
      "RESULT_ALREADY_EXISTS",
    );
  });

  it("rejects a user result with no enterer", () => {
    expectCode(
      () => validateResultEntry(makeUserResultInput({ enterer: null })),
      "INVALID_ENTERER",
    );
  });

  it("rejects a user result entered by a removed member", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeUserResultInput({
            enterer: member({ userId: "user-1", status: "removed" }),
          }),
        ),
      "INACTIVE_USER",
    );
  });

  it("rejects a mismatched enterer id", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeUserResultInput({
            result: {
              source: "user",
              homeGoals: 2,
              awayGoals: 1,
              enteredByUserId: "user-2",
            },
          }),
        ),
      "ENTERER_MISMATCH",
    );
  });

  it("checks save status before goals", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeResultEntryInput({
            saveStatus: "archived",
            result: {
              source: "simulated",
              homeGoals: -1,
              awayGoals: 0,
              enteredByUserId: null,
            },
          }),
        ),
      "LOBBY_INACTIVE",
    );
  });

  it("checks goals before season membership", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeResultEntryInput({
            currentCompetitionIds: [],
            result: {
              source: "simulated",
              homeGoals: -1,
              awayGoals: 0,
              enteredByUserId: null,
            },
          }),
        ),
      "WRONG_CONFIG",
    );
  });

  it("checks season membership before an existing result", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeResultEntryInput({
            currentCompetitionIds: [],
            existingResult: { fixtureId: "fixture-1" },
          }),
        ),
      "NOT_IN_SEASON",
    );
  });

  it("checks an existing result before the enterer", () => {
    expectCode(
      () =>
        validateResultEntry(
          makeUserResultInput({
            enterer: null,
            existingResult: { fixtureId: "fixture-1" },
          }),
        ),
      "RESULT_ALREADY_EXISTS",
    );
  });
});
