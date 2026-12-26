import type { Competition, Save } from "@league/shared";
import { useEffect, useState, type SubmitEvent } from "react";

export default function CreateSavePage() {
  const [name, setName] = useState<string>("");
  const [competitionId, setCompetitionId] = useState<string>("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [isSubmitting, setIsSubmmmiting] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCompetitions() {
      try {
        const response = await fetch("/api/competitions", {
          signal: controller.signal,
        });

        if (!response.ok) {
          const problem = (await response.json()) as { message?: string };
          setErrorMessage(problem.message ?? "Could not load competitions");
          return;
        }

        //if the response is ok then store the competitions array into the data and set competitions
        const data = (await response.json()) as { competitions: Competition[] };
        setCompetitions(data.competitions);
      } catch (error) {
        // Abort is expected on unmount / StrictMode remount — ignore it.
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setErrorMessage("Could not reach the server");
      }
    }

    void loadCompetitions();

    return () => controller.abort(); // cleanup: cancel on unmount / re-run
  }, []);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      const response = await fetch("/api/saves", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ name, competitionId }),
      });

      if (!response.ok) {
        const problem = await (response.json() as { message?: string });
        setErrorMessage(problem.message ?? "Sorry create save failed");
        return;
      }

      const { save } = (await response.json()) as { save: Save };

      setSuccessMessage(
        `Save ${save.name} created ! invite code is ${save.inviteCode}`,
      );

      setName("");
      setCompetitionId("");
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Something went wrong");
      }
    } finally {
      setIsSubmmmiting(true);
    }
  }
  return (
    <main>
      <form onSubmit={handleSubmit}>
        <h1>Create Save</h1>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          minLength={4}
          maxLength={20}
          required
        />

        <h2>competition</h2>
        <select
          value={competitionId}
          onChange={(e) => setCompetitionId(e.target.value)}
          required
          disabled={competitionId.length === 0}
        >
          <option value="" disabled>
            {competitionId.length === 0
              ? "Loading competitions…"
              : "Select a competition"}
          </option>

          {competitions.map((c) => (
            <option key={c.competitionId} value={c.competitionId}>
              {c.name}
            </option>
          ))}
        </select>

        {errorMessage && <p className="text-red-500">{errorMessage}</p>}
        {successMessage && <p className="text-green-600">{successMessage}</p>}

        <button
          type="submit"
          disabled={isSubmitting || competitionId.length === 0}
        >
          {isSubmitting ? "Creating…" : "Create save"}
        </button>
      </form>
    </main>
  );
}
