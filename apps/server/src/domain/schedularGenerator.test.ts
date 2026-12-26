import { describe, expect, it } from "vitest";

import { doubleRoundRobin, type FixtureDraft } from "./schedularGenerator.ts";

function makeTeams(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `team-${index + 1}`);
}

function groupByMatchday(
  schedule: readonly FixtureDraft[],
): Map<number, FixtureDraft[]> {
  const byMatchday = new Map<number, FixtureDraft[]>();

  for (const fixture of schedule) {
    const fixtures = byMatchday.get(fixture.matchday) ?? [];
    fixtures.push(fixture);
    byMatchday.set(fixture.matchday, fixtures);
  }

  return byMatchday;
}

/**
 * Encodes every invariant a valid double round robin must satisfy.
 * Assumes teamIds contains unique ids (the generator itself does not check this).
 */
function assertValidSchedule(
  schedule: readonly FixtureDraft[],
  teamIds: readonly string[],
): void {
  const teamCount = teamIds.length;
  // Matchdays per leg: n - 1 when even, n when odd (one bye per round after padding).
  const rounds = teamCount % 2 === 0 ? teamCount - 1 : teamCount;
  const teamSet = new Set(teamIds);

  // A double round robin has each ordered pair exactly once: n * (n - 1).
  expect(schedule).toHaveLength(teamCount * (teamCount - 1));

  for (const fixture of schedule) {
    expect(teamSet.has(fixture.homeTeamId)).toBe(true);
    expect(teamSet.has(fixture.awayTeamId)).toBe(true);
    expect(fixture.homeTeamId).not.toBe(fixture.awayTeamId);
    expect([1, 2]).toContain(fixture.leg);
    expect(Number.isInteger(fixture.matchday)).toBe(true);
    expect(fixture.matchday).toBeGreaterThanOrEqual(1);
    expect(fixture.matchday).toBeLessThanOrEqual(2 * rounds);
  }

  // Unique ordered pairs plus the total count proves every pairing exists exactly once.
  const orderedPairs = schedule.map(
    (fixture) => `${fixture.homeTeamId}>${fixture.awayTeamId}`,
  );
  expect(new Set(orderedPairs).size).toBe(teamCount * (teamCount - 1));

  // No team may play twice on the same matchday, and each matchday is fully packed.
  const byMatchday = groupByMatchday(schedule);
  expect(byMatchday.size).toBe(2 * rounds);
  expect(byMatchday.size).toBe(new Set(schedule.map((f) => f.matchday)).size);

  const fixturesPerMatchday = Math.floor(teamCount / 2);
  for (const fixtures of byMatchday.values()) {
    expect(fixtures).toHaveLength(fixturesPerMatchday);

    const teamsOnMatchday = new Set<string>();
    for (const fixture of fixtures) {
      for (const teamId of [fixture.homeTeamId, fixture.awayTeamId]) {
        expect(teamsOnMatchday.has(teamId)).toBe(false);
        teamsOnMatchday.add(teamId);
      }
    }
  }

  // Leg 2 mirrors leg 1 with venues swapped and matchdays shifted by `rounds`.
  const firstLeg = schedule.filter((fixture) => fixture.leg === 1);
  const secondLeg = schedule.filter((fixture) => fixture.leg === 2);
  const fixturesPerLeg = (teamCount * (teamCount - 1)) / 2;

  expect(firstLeg).toHaveLength(fixturesPerLeg);
  expect(secondLeg).toHaveLength(fixturesPerLeg);

  const secondLegKeys = new Set(
    secondLeg.map(
      (fixture) =>
        `${fixture.homeTeamId}>${fixture.awayTeamId}@${fixture.matchday}`,
    ),
  );
  for (const fixture of firstLeg) {
    const mirroredKey = `${fixture.awayTeamId}>${fixture.homeTeamId}@${
      fixture.matchday + rounds
    }`;
    expect(secondLegKeys.has(mirroredKey)).toBe(true);
  }

  // Across the whole schedule every team has the same number of home and away games.
  const homeCounts = new Map<string, number>();
  const awayCounts = new Map<string, number>();

  for (const fixture of schedule) {
    homeCounts.set(
      fixture.homeTeamId,
      (homeCounts.get(fixture.homeTeamId) ?? 0) + 1,
    );
    awayCounts.set(
      fixture.awayTeamId,
      (awayCounts.get(fixture.awayTeamId) ?? 0) + 1,
    );
  }

  for (const teamId of teamIds) {
    expect(homeCounts.get(teamId) ?? 0).toBe(teamCount - 1);
    expect(awayCounts.get(teamId) ?? 0).toBe(teamCount - 1);
  }
}

describe("doubleRoundRobin", () => {
  it("returns an empty schedule when there are no teams", () => {
    expect(doubleRoundRobin([])).toEqual([]);
  });

  it("returns an empty schedule for a single team", () => {
    expect(doubleRoundRobin(["team-1"])).toEqual([]);
  });

  it("schedules home and away legs for two teams", () => {
    expect(doubleRoundRobin(["A", "B"])).toEqual([
      { homeTeamId: "A", awayTeamId: "B", matchday: 1, leg: 1 },
      { homeTeamId: "B", awayTeamId: "A", matchday: 2, leg: 2 },
    ]);
  });

  describe.each([2, 3, 4, 5, 6, 7, 8])("with %i teams", (teamCount) => {
    const teamIds = makeTeams(teamCount);

    it("produces a valid double round robin", () => {
      assertValidSchedule(doubleRoundRobin(teamIds), teamIds);
    });

    it("does not mutate the input", () => {
      const input = makeTeams(teamCount);
      const copy = [...input];

      doubleRoundRobin(input);

      expect(input).toEqual(copy);
    });

    it("is deterministic", () => {
      expect(doubleRoundRobin(teamIds)).toEqual(doubleRoundRobin(teamIds));
    });
  });
});
