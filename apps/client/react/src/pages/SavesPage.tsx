import type { Save } from "@league/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getErrorMessage, isAbortError, savesApi } from "@/lib/api";

export default function SavesPage() {
  const [saves, setSaves] = useState<Save[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSaves() {
      try {
        const loaded = await savesApi.list(controller.signal);
        setSaves(loaded);
      } catch (error) {
        if (isAbortError(error)) return;
        setErrorMessage(
          getErrorMessage(error, "There was an error loading the saves."),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadSaves();
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>SAVES</h1>
      <h2>Saves that you are part of:</h2>

      {isLoading ? (
        <p>Your saves are loading…</p>
      ) : errorMessage ? (
        <p role="alert" className="text-red-500">
          {errorMessage}
        </p>
      ) : saves.length === 0 ? (
        <p>You have no saves yet.</p>
      ) : (
        <ul>
          {saves.map((save) => (
            <li key={save.saveId}>
              <Link to={`/saves/${save.saveId}`}>
                <span>{save.name}</span> <span>{save.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
