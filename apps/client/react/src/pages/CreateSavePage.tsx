import type { Competition } from "@league/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  competitionsApi,
  getErrorMessage,
  isAbortError,
  savesApi,
} from "@/lib/api";

export default function CreateSavePage() {
  const [name, setName] = useState<string>("");
  const [competitionId, setCompetitionId] = useState<string>("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [isLoadingCompetitions, setIsLoadingCompetitions] =
    useState<boolean>(true);

  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [createdSaveId, setCreatedSaveId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCompetitions() {
      try {
        const loaded = await competitionsApi.list(controller.signal);
        setCompetitions(loaded);
      } catch (error) {
        // Abort is expected on unmount / StrictMode remount — ignore it.
        if (isAbortError(error)) return;
        setErrorMessage(getErrorMessage(error, "Could not load competitions"));
      } finally {
        if (!controller.signal.aborted) setIsLoadingCompetitions(false);
      }
    }

    void loadCompetitions();

    return () => controller.abort(); // cleanup: cancel on unmount / re-run
  }, []);

  const competitionPlaceholder = isLoadingCompetitions
    ? "Loading competitions…"
    : competitions.length === 0
      ? "No competitions available"
      : "Select a competition";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setSuccessMessage("");
    setCreatedSaveId("");
    setIsSubmitting(true);

    try {
      const save = await savesApi.create({
        name: name.trim(),
        competitionId,
      });

      setSuccessMessage(
        `Save "${save.name}" created! Invite code: ${save.inviteCode}`,
      );
      setCreatedSaveId(save.saveId);
      setName("");
      setCompetitionId("");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Sorry, creating the save failed."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="grid gap-3 text-xl">
        <h1>Create Save</h1>

        <label className="grid gap-1" htmlFor="save-name">
          <span>Save name:</span>
          <input
            id="save-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={4}
            maxLength={20}
            required
            className="border-2"
          />
        </label>

        <label className="grid gap-1" htmlFor="competition">
          <span>Competition:</span>
          <select
            id="competition"
            value={competitionId}
            onChange={(e) => setCompetitionId(e.target.value)}
            required
            disabled={isLoadingCompetitions || competitions.length === 0}
            className="border-2"
          >
            <option value="" disabled>
              {competitionPlaceholder}
            </option>
            {competitions.map((c) => (
              <option key={c.competitionId} value={c.competitionId}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        {errorMessage && (
          <p role="alert" className="text-red-500">
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p role="status" className="text-green-600">
            {successMessage}
          </p>
        )}
        {createdSaveId && (
          <Link to={`/saves/${createdSaveId}`} className="underline">
            Open the new save
          </Link>
        )}

        <button
          type="submit"
          disabled={isSubmitting || competitionId.length === 0}
          className="border-2 rounded-md"
        >
          {isSubmitting ? "Creating…" : "Create save"}
        </button>
      </form>
    </main>
  );
}
