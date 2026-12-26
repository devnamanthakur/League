import {
  insertSave,
  listInviteCodes,
  findSaveById,
  activateSave,
  findCompetitionById,
  listSavesForUser,
} from "../db/queries/save.ts";

import { addEvent } from "../db/queries/saveEvent.ts";
import { randomBytes, randomInt } from "node:crypto";
import type { RosterTeam, Save, SaveMemberWithUser } from "@league/shared";
import {
  DEFAULT_POINTS_DRAW,
  DEFAULT_POINTS_LOSS,
  DEFAULT_POINTS_WIN,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  PRESET_TEAM,
  TIEBREAKERS,
} from "@league/shared";
import {
  humanTeamIds,
  waitingOn as getWaitingOn,
  type AdvanceFixture,
} from "../domain/saveAdvance.ts";
import { doubleRoundRobin } from "../domain/schedularGenerator.ts";
import { pool } from "../db/pool.ts";
import { findSeasonById, insertSeason } from "../db/queries/season.ts";
import {
  findSeasonCompetition,
  insertSeasonCompetition,
} from "../db/queries/seasonCompetition.ts";
import { ApiError } from "../utils/ApiError.ts";
import { insertSeasonTeams } from "../db/queries/seasonTeam.ts";
import { insertFixtures, listFixtures } from "../db/queries/fixture.ts";
import { listResultsBySeasonCompetition } from "../db/queries/result.ts";
import {
  assertStatusTransition,
  validateCanStart,
  validateRosterSize,
} from "../domain/validation.ts";
import {
  findMemberById,
  listMembers,
  listMembersWithUsers,
} from "../db/queries/saveMembers.ts";
import { listTeamIdsByNames, listTeamsByNames } from "../db/queries/team.ts";

//generating Invite code using
export function generateInviteCode(
  activeCodes: Set<string>,
  length: number = INVITE_CODE_LENGTH,
): string {
  let code: string;
  do {
    code = Array.from(
      { length },
      () => INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)],
    ).join("");
  } while (activeCodes.has(code)); //so that no code is getting repeated
  return code;
}

export async function createSave(input: {
  hostUserId: string;
  competitionId: string;
  name: string;
}): Promise<Save> {
  const { hostUserId, competitionId, name } = input;

  const competition = await findCompetitionById(competitionId);
  if (competition == null) {
    throw new ApiError(404, "Competition not found");
  }

  const ExistingInviteCode = await listInviteCodes();
  const inviteCode = generateInviteCode(ExistingInviteCode);
  const rngSeed = randomBytes(16).toString("hex");

  const save = await insertSave(
    hostUserId,
    competitionId,
    name,
    inviteCode,
    rngSeed,
  );

  await addEvent(save.saveId, hostUserId, "save_created", {
    name: save.name,
    competitionId: save.competitionId,
  });

  return save;
}

//this will start the save
export async function startSave(input: {
  saveId: string;
  actorUserId: string;
}) {
  const { saveId, actorUserId } = input;

  const save = await findSaveById(saveId);
  if (save == null) throw new ApiError(404, "Save is not found");
  if (save.hostUserId !== actorUserId) {
    throw new ApiError(403, "Only host can start the save");
  }

  const comp = await findCompetitionById(save.competitionId);
  if (comp == null) throw new ApiError(404, "Competition not found");

  //teams within that competitionlike premier league,la liga are handled here
  //this makes sure that the teams in that competitionare form the league chosen by the user
  const rosterNames = PRESET_TEAM.filter((t) => t.league === comp.name).map(
    (t) => t.name,
  );
  const roster = await listTeamIdsByNames(rosterNames);
  const members = await listMembers(saveId);

  validateRosterSize(roster);
  validateCanStart({
    saveStatus: save.status,
    hostUserId: actorUserId,
    members,
    roster,
  });
  assertStatusTransition(save.status, "active");

  const drafts = doubleRoundRobin(roster);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const season = await insertSeason(saveId, client);
    const sc = await insertSeasonCompetition(
      season.seasonId,
      save.competitionId,
      DEFAULT_POINTS_WIN,
      DEFAULT_POINTS_LOSS,
      DEFAULT_POINTS_DRAW,
      [...TIEBREAKERS],
      client,
    );
    const seasonTeams = await insertSeasonTeams(
      sc.seasonCompetitionId,
      roster,
      client,
    );
    const fixtures = await insertFixtures(
      sc.seasonCompetitionId,
      drafts,
      client,
    );
    const updatedSave = await activateSave(saveId, season.seasonId, client);

    await addEvent(
      saveId,
      actorUserId,
      "career_started",
      {
        seasonId: season.seasonId,
        seasonCompetitionId: sc.seasonCompetitionId,
        seasonNumber: season.number,
      },
      client,
    );

    await client.query("COMMIT");

    return {
      save: updatedSave,
      season,
      seasonCompetition: sc,
      seasonTeams,
      fixtures,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getSaveDetail(input: { saveId: string; userId: string }) {
  const { saveId, userId } = input;

  const save = await findSaveById(saveId);
  if (save == null) throw new ApiError(404, "Save not found");

  const actor = await findMemberById(saveId, userId);
  if (actor == null || actor.status !== "active") {
    throw new ApiError(403, "You are not a member of this save");
  }

  const competition = await findCompetitionById(save.competitionId);
  if (competition == null) throw new ApiError(404, "Competition not found");

  const members = await listMembersWithUsers(saveId);

  const currentSeason =
    save.currentSeasonId == null
      ? null
      : await findSeasonById(save.currentSeasonId);

  let waiting: AdvanceFixture[] = [];

  if (save.status === "active" && currentSeason != null) {
    const sc = await findSeasonCompetition(
      currentSeason.seasonId,
      save.competitionId,
    );

    if (sc != null) {
      const fixtures = await listFixtures(sc.seasonCompetitionId);
      const results = await listResultsBySeasonCompetition(
        sc.seasonCompetitionId,
      );

      const resolvedFixtureIds = new Set(results.map((r) => r.fixtureId));
      const humanIds = humanTeamIds(members);

      waiting = getWaitingOn(fixtures, humanIds, resolvedFixtureIds);
    }
  }

  return { save, competition, members, currentSeason, waitingOn: waiting };
}

export async function getSaveTeams(input: { saveId: string; userId: string }) {
  const { saveId, userId } = input;

  const save = await findSaveById(saveId);
  if (save == null) throw new ApiError(404, "Save not found");

  const actor = await findMemberById(saveId, userId);
  if (actor == null || actor.status !== "active") {
    throw new ApiError(403, "You are not a member of this save");
  }

  const competition = await findCompetitionById(save.competitionId);
  if (competition == null) throw new ApiError(404, "Competition not found");

  const rosterNames = PRESET_TEAM.filter(
    (t) => t.league === competition.name,
  ).map((t) => t.name);

  const teams = await listTeamsByNames(rosterNames);
  const members = await listMembersWithUsers(saveId);

  const claimers = new Map<string, SaveMemberWithUser>();
  for (const m of members) {
    if (m.status === "active" && m.teamId != null) {
      claimers.set(m.teamId, m);
    }
  }

  const roster: RosterTeam[] = teams.map((team) => {
    const claimer = claimers.get(team.teamId);
    return {
      ...team,
      claimedByUserId: claimer?.userId ?? null,
      claimedByUserName: claimer?.userName ?? null,
    };
  });

  return {
    saveId,
    saveStatus: save.status,
    teams: roster,
  };
}

export async function listSaves(input: { userId: string }): Promise<Save[]> {
  const { userId } = input;
  return listSavesForUser(userId);
}
