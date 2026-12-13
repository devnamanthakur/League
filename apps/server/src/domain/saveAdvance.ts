import type { SaveMember } from "@league/shared";

export type AdvanceFixture = {
  fixtureId: string;
  homeTeamId: string;
  awayTeamId: string;
  matchDay: number;
};

type AdvanceMember = Pick<SaveMember, "teamId" | "status" | "autoSim">;

export function humanTeamIds(members: readonly AdvanceMember[]): Set<string> {
  const ids = new Set<string>();
  for (let i = 0; i < members.length; i++) {
    if (members[i]?.status == "active" && members[i]?.teamId != null) {
      const memberTeamId = members[i]?.teamId;
      if (memberTeamId == null) continue;
      ids.add(memberTeamId);
    }
  }
  return ids;
}

export function isHumanFixture(
  fixture: Pick<AdvanceFixture, "homeTeamId" | "awayTeamId">,
  humanTeamIds: ReadonlySet<string>,
): boolean {
  return humanTeamIds.has(fixture.homeTeamId) || humanTeamIds.has(fixture.awayTeamId);
}

export function earliestPendingMatchDay(
  fixtures: readonly AdvanceFixture[],
  humanTeamIds: ReadonlySet<string>,
  resolvedFixtureIds: ReadonlySet<string>,
): number | null {
  let MinMatchDay: number | null = null;
  for (const fixture of fixtures) {
    if (resolvedFixtureIds.has(fixture.fixtureId)) continue;
    const homeTeamId = fixture.homeTeamId;
    const awayTeamId = fixture.awayTeamId;
    if (!isHumanFixture({ homeTeamId, awayTeamId }, humanTeamIds)) continue;
    if (MinMatchDay == null || fixture.matchDay < MinMatchDay) {
      MinMatchDay = fixture.matchDay;
    }
  }
  return MinMatchDay;
}

export function waitingOn(
  fixtures: readonly AdvanceFixture[],
  humanTeamIds: ReadonlySet<string>,
  resolvedFixtureIds: ReadonlySet<string>,
): AdvanceFixture[] {
  const minMatchDay = earliestPendingMatchDay(fixtures, humanTeamIds, resolvedFixtureIds);

  if (minMatchDay == null) {
    return [];
  }

  const waiting: AdvanceFixture[] = [];

  for (const fixture of fixtures) {
    if (fixture.matchDay !== minMatchDay) continue;
    if (resolvedFixtureIds.has(fixture.fixtureId)) continue;
    const homeTeamId = fixture.homeTeamId;
    const awayTeamId = fixture.awayTeamId;
    if (!isHumanFixture({ homeTeamId, awayTeamId }, humanTeamIds)) continue;

    waiting.push(fixture);
  }

  return waiting;
}

export function fixturesReadyToSimulate(
  fixtures: AdvanceFixture[],
  humanTeamIds: ReadonlySet<string>,
  resolvedFixtureIds: ReadonlySet<string>,
): AdvanceFixture[] {
  const MinMatchDay: number | null = earliestPendingMatchDay(
    fixtures,
    humanTeamIds,
    resolvedFixtureIds,
  );

  const unResolvedFixtures: AdvanceFixture[] = [];
  if (MinMatchDay == null) {
    for (const fixture of fixtures) {
      if (resolvedFixtureIds.has(fixture.fixtureId)) continue;
      unResolvedFixtures.push(fixture);
    }
  }

  for (const fixture of fixtures) {
    if (MinMatchDay == null) continue;
    if (fixture.matchDay >= MinMatchDay) continue;
    if (resolvedFixtureIds.has(fixture.fixtureId)) continue;
    unResolvedFixtures.push(fixture);
  }

  return unResolvedFixtures;
}
