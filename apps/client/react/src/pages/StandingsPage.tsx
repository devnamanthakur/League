import type { StandingRow } from "@league/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { StandingsTable } from "@/components/league-table";
import { getErrorMessage, isAbortError, savesApi } from "@/lib/api";

export default function StandingsPage() {
  const { saveId } = useParams<{ saveId: string }>();
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStandings() {
      setIsLoading(true);
      setErrorMessage("");
      setStandings([]);

      if (!saveId) {
        setErrorMessage("No save selected.");
        setIsLoading(false);
        return;
      }

      try {
        const data = await savesApi.getStandings(saveId, controller.signal);
        setStandings(data.standings);
      } catch (error) {
        if (isAbortError(error)) return;
        setErrorMessage(
          getErrorMessage(error, "There was an error loading the standings."),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadStandings();
    return () => controller.abort();
  }, [saveId]);

  return (
    <main>
      <h1>STANDINGS:</h1>

      {isLoading ? (
        <p>Standings are loading…</p>
      ) : errorMessage ? (
        <p role="alert" className="text-red-500">
          {errorMessage}
        </p>
      ) : standings.length === 0 ? (
        <p>There are no standings for this save yet.</p>
      ) : (
        <StandingsTable standings={standings} />
      )}
    </main>
  );
}
