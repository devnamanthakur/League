import type { FixtureWithResult } from "@league/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { FixturesTable } from "@/components/league-table";
import {
  fixturesApi,
  getErrorMessage,
  isAbortError,
  savesApi,
} from "@/lib/api";

interface EnterResultFormProps {
  fixture: FixtureWithResult;
  onEntered: (simulatedCount: number) => void;
}

function EnterResultForm({ fixture, onEntered }: EnterResultFormProps) {
  const [homeGoals, setHomeGoals] = useState("");
  const [awayGoals, setAwayGoals] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    const home = Number(homeGoals);
    const away = Number(awayGoals);
    if (
      !Number.isInteger(home) ||
      !Number.isInteger(away) ||
      home < 0 ||
      away < 0
    ) {
      setErrorMessage("Enter whole-number goals of 0 or more.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const { simulated } = await fixturesApi.enterResult(fixture.fixtureId, {
        homeGoals: home,
        awayGoals: away,
      });
      onEntered(simulated.length);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Could not enter that result."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-2 border-2 rounded-md p-3"
    >
      <span>
        Matchday {fixture.matchDay}: {fixture.homeTeamName} vs{" "}
        {fixture.awayTeamName}
      </span>

      <label className="grid gap-1" htmlFor={`home-goals-${fixture.fixtureId}`}>
        <span>{fixture.homeTeamName} goals</span>
        <input
          id={`home-goals-${fixture.fixtureId}`}
          type="number"
          min={0}
          step={1}
          value={homeGoals}
          onChange={(e) => setHomeGoals(e.target.value)}
          required
          className="border-2 w-20"
        />
      </label>

      <label className="grid gap-1" htmlFor={`away-goals-${fixture.fixtureId}`}>
        <span>{fixture.awayTeamName} goals</span>
        <input
          id={`away-goals-${fixture.fixtureId}`}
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

      {errorMessage && (
        <p role="alert" className="text-red-500">
          {errorMessage}
        </p>
      )}
    </form>
  );
}

export default function FixturesPage() {
  const [fixtures, setFixtures] = useState<FixtureWithResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [noticeMessage, setNoticeMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [reloadKey, setReloadKey] = useState(0);
  const { saveId } = useParams<{ saveId: string }>();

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
        const data = await savesApi.getFixtures(saveId, controller.signal);
        setFixtures(data.fixtures);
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

  const pendingFixtures = fixtures.filter((fixture) => fixture.result == null);

  function handleResultEntered(simulatedCount: number) {
    setNoticeMessage(
      simulatedCount > 0
        ? `Result entered. ${simulatedCount} AI result${simulatedCount === 1 ? "" : "s"} simulated.`
        : "Result entered.",
    );
    setReloadKey((key) => key + 1);
  }

  return (
    <main>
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
          <FixturesTable fixtures={fixtures} />

          {pendingFixtures.length > 0 && (
            <section className="grid gap-3">
              <h2>Enter a result</h2>
              {pendingFixtures.map((fixture) => (
                <EnterResultForm
                  key={fixture.fixtureId}
                  fixture={fixture}
                  onEntered={handleResultEntered}
                />
              ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}
