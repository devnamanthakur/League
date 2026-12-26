import type { FixtureWithResult } from "@league/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { FixturesTable } from "@/components/league-table";
import {
  authApi,
  fixturesApi,
  getErrorMessage,
  isAbortError,
  savesApi,
} from "@/lib/api";

export default function FixturesPage() {
  const { saveId } = useParams<{ saveId: string }>();
  const [fixtures, setFixtures] = useState<FixtureWithResult[]>([]);
  const [saveStatus, setSaveStatus] = useState<string>("");
  const [myTeamId, setMyTeamId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [noticeMessage, setNoticeMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [matchdayFilter, setMatchdayFilter] = useState<string>("all");
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>("");
  const [homeGoals, setHomeGoals] = useState<string>("");
  const [awayGoals, setAwayGoals] = useState<string>("");
  const [resultError, setResultError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    setMatchdayFilter("all");
    setSelectedFixtureId("");
    setHomeGoals("");
    setAwayGoals("");
    setResultError("");
    setNoticeMessage("");
  }, [saveId]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFixtures() {
      setIsLoading(true);
      setErrorMessage("");

      if (!saveId) {
        setErrorMessage("No save selected.");
        setIsLoading(false);
        return;
      }

      try {
        const [fixtureData, detailData, me] = await Promise.all([
          savesApi.getFixtures(saveId, controller.signal),
          savesApi.getDetail(saveId, controller.signal),
          authApi.me(controller.signal),
        ]);
        if (controller.signal.aborted) return;

        setFixtures(fixtureData.fixtures);
        setSaveStatus(detailData.save.status);
        setMyTeamId(
          detailData.members.find((member) => member.userId === me.userId)
            ?.teamId ?? null,
        );
      } catch (error) {
        if (isAbortError(error)) return;
        setErrorMessage(
          getErrorMessage(error, "There was an error loading the fixtures."),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadFixtures();
    return () => controller.abort();
  }, [saveId, reloadKey]);

  const pendingMine =
    myTeamId == null
      ? []
      : fixtures.filter(
          (fixture) =>
            fixture.result == null &&
            (fixture.homeTeamId === myTeamId ||
              fixture.awayTeamId === myTeamId),
        );
  const selectedFixture =
    pendingMine.find((fixture) => fixture.fixtureId === selectedFixtureId) ??
    pendingMine[0] ??
    null;

  const matchdays = [
    ...new Set(fixtures.map((fixture) => fixture.matchDay)),
  ].sort((a, b) => a - b);
  const visibleFixtures =
    matchdayFilter === "all"
      ? fixtures
      : fixtures.filter(
          (fixture) => String(fixture.matchDay) === matchdayFilter,
        );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting || selectedFixture == null) return;

    const home = Number(homeGoals);
    const away = Number(awayGoals);
    if (
      homeGoals.trim() === "" ||
      awayGoals.trim() === "" ||
      !Number.isInteger(home) ||
      !Number.isInteger(away) ||
      home < 0 ||
      away < 0
    ) {
      setResultError("Enter whole-number goals of 0 or more.");
      return;
    }

    setResultError("");
    setNoticeMessage("");
    setIsSubmitting(true);
    try {
      const { simulated } = await fixturesApi.enterResult(
        selectedFixture.fixtureId,
        { homeGoals: home, awayGoals: away },
      );

      setHomeGoals("");
      setAwayGoals("");
      setSelectedFixtureId("");
      setNoticeMessage(
        simulated.length > 0
          ? `Result entered. ${simulated.length} other result${simulated.length === 1 ? "" : "s"} simulated.`
          : "Result entered.",
      );
      setReloadKey((key) => key + 1);
    } catch (error) {
      setResultError(getErrorMessage(error, "Could not enter that result."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid gap-3">
      <h1>Fixtures</h1>
      <h2>Fixtures for this save</h2>

      {saveId && (
        <nav className="grid gap-2">
          <Link to={`/saves/${saveId}`}>Save details</Link>
          <Link to={`/saves/${saveId}/standings`}>Standings</Link>
        </nav>
      )}

      {noticeMessage && !isLoading && (
        <p role="status" className="text-green-600">
          {noticeMessage}
        </p>
      )}

      {isLoading ? (
        <p>Your fixtures are loading…</p>
      ) : errorMessage ? (
        <p role="alert" className="text-red-500">
          {errorMessage}
        </p>
      ) : fixtures.length === 0 ? (
        <p>
          There are no fixtures for this save yet. If the save has not started,
          the host needs to start it from the save details page.
        </p>
      ) : (
        <>
          {saveStatus === "active" && (
            <section className="grid gap-2">
              <h2>Enter your result</h2>
              {pendingMine.length === 0 ? (
                <p>You have no pending fixtures to enter.</p>
              ) : (
                selectedFixture && (
                  <form
                    onSubmit={handleSubmit}
                    className="flex flex-wrap items-end gap-3 border-2 rounded-md p-3"
                  >
                    <label className="grid gap-1" htmlFor="result-fixture">
                      <span>Your fixture:</span>
                      <select
                        id="result-fixture"
                        value={selectedFixture.fixtureId}
                        onChange={(e) => {
                          setSelectedFixtureId(e.target.value);
                          setResultError("");
                        }}
                        className="border-2"
                      >
                        {pendingMine.map((fixture) => (
                          <option
                            key={fixture.fixtureId}
                            value={fixture.fixtureId}
                          >
                            Matchday {fixture.matchDay}: {fixture.homeTeamName}{" "}
                            vs {fixture.awayTeamName}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="grid gap-1" htmlFor="result-home-goals">
                      <span>{selectedFixture.homeTeamName} goals</span>
                      <input
                        id="result-home-goals"
                        type="number"
                        min={0}
                        step={1}
                        value={homeGoals}
                        onChange={(e) => setHomeGoals(e.target.value)}
                        required
                        className="border-2 w-20"
                      />
                    </label>

                    <label className="grid gap-1" htmlFor="result-away-goals">
                      <span>{selectedFixture.awayTeamName} goals</span>
                      <input
                        id="result-away-goals"
                        type="number"
                        min={0}
                        step={1}
                        value={awayGoals}
                        onChange={(e) => setAwayGoals(e.target.value)}
                        required
                        className="border-2 w-20"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="border-2 rounded-md"
                    >
                      {isSubmitting ? "Entering…" : "Enter result"}
                    </button>

                    {resultError && (
                      <p role="alert" className="text-red-500">
                        {resultError}
                      </p>
                    )}
                  </form>
                )
              )}
            </section>
          )}

          <label className="flex items-center gap-2" htmlFor="matchday-filter">
            <span>Show matchday:</span>
            <select
              id="matchday-filter"
              value={matchdayFilter}
              onChange={(e) => setMatchdayFilter(e.target.value)}
              className="border-2"
            >
              <option value="all">All matchdays</option>
              {matchdays.map((matchday) => (
                <option key={matchday} value={String(matchday)}>
                  Matchday {matchday}
                </option>
              ))}
            </select>
          </label>

          <FixturesTable fixtures={visibleFixtures} />
        </>
      )}
    </main>
  );
}
