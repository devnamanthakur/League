import type { Save } from "@league/shared";
import { useState, useEffect } from "react";
import { Link } from "react-router";

export default function SavesPage() {
  const [saves, setSaves] = useState<Save[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadSaves() {
      try {
        const response = await fetch("/api/saves", {
          method: "GET",
        });

        if (!response.ok) {
          const problem = (await response.json()) as { message?: string };
          setErrorMessage(
            problem.message ?? "There is an error loading the saves",
          );
          return;
        }

        const data = (await response.json()) as { saves: Save[] };
        setSaves(data.saves);
      } catch {
        setErrorMessage("Could not reach the server");
      } finally {
        setIsLoading(false);
      }
    }
    void loadSaves();
  }, []);

  return (
    <main>
      <h1>SAVES</h1>
      <h2>Saves that you are part of :</h2>
      {errorMessage && <p>{errorMessage}</p>}
      {isLoading ? (
        <p>Your saves are loading</p>
      ) : saves.length == 0 ? (
        <p>You Have no saves</p>
      ) : (
        <ul>
          {saves.map((save) => (
            <li key={save.saveId}>
              <Link to={`/saves/${save.saveId}`}>
                <span>{save.name}</span>
                <span>{save.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
