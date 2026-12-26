import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  authApi,
  getErrorMessage,
  isAbortError,
  saveMembersApi,
  savesApi,
  type SaveDetailResponse,
  type SaveTeamsResponse,
} from "@/lib/api";

export default function SavesDetailPage() {
  const { saveId } = useParams<{ saveId: string }>();
  const [detail, setDetail] = useState<SaveDetailResponse | null>(null);
  const [teams, setTeams] = useState<SaveTeamsResponse | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [actionErrorMessage, setActionErrorMessage] = useState("");
  const [actionSuccessMessage, setActionSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [pickingTeamId, setPickingTeamId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [forceMatchday, setForceMatchday] = useState("");
  const [isForcingSim, setIsForcingSim] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSave() {
      setIsLoading(true);
      setErrorMessage("");

      if (!saveId) {
        setErrorMessage("No save selected.");
        setIsLoading(false);
        return;
      }

      try {
        const [detailData, teamsData] = await Promise.all([
          savesApi.getDetail(saveId, controller.signal),
          savesApi.getTeams(saveId, controller.signal),
        ]);
        setDetail(detailData);
        setTeams(teamsData);

        try {
          const me = await authApi.me(controller.signal);
          if (!controller.signal.aborted) setCurrentUserId(me.userId);
        } catch (error) {
          if (isAbortError(error)) return;
          // The route guard already verified the session; host-only
          // controls simply stay hidden if this lookup fails.
        }
      } catch (error) {
        if (isAbortError(error)) return;
        setErrorMessage(getErrorMessage(error, "Could not load this save."));
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadSave();
    return () => controller.abort();
  }, [saveId, reloadKey]);

  async function handlePickTeam(teamId: string) {
    if (!saveId || pickingTeamId != null) return;

    setActionErrorMessage("");
    setActionSuccessMessage("");
    setPickingTeamId(teamId);
    try {
      await saveMembersApi.pickTeam({ saveId, teamId });
      setActionSuccessMessage("Team picked.");
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionErrorMessage(
        getErrorMessage(error, "Could not pick that team."),
      );
    } finally {
      setPickingTeamId(null);
    }
  }

  async function handleStartSave() {
    if (!saveId || isStarting) return;

    setActionErrorMessage("");
    setActionSuccessMessage("");
    setIsStarting(true);
    try {
      await savesApi.start({ saveId });
      setActionSuccessMessage("Save started.");
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionErrorMessage(
        getErrorMessage(error, "Could not start the save."),
      );
    } finally {
      setIsStarting(false);
    }
  }

  async function handleForceSim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!saveId || isForcingSim) return;

    const matchday = Number(forceMatchday);
    if (!Number.isInteger(matchday) || matchday < 1) {
      setActionErrorMessage("Enter a matchday number of 1 or more.");
      return;
    }

    setActionErrorMessage("");
    setActionSuccessMessage("");
    setIsForcingSim(true);
    try {
      const result = await savesApi.forceSim(saveId, matchday);
      setActionSuccessMessage(
        `Matchday ${result.matchday} force-simulated. ${result.simulated.length} result${result.simulated.length === 1 ? "" : "s"} simulated.`,
      );
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionErrorMessage(
        getErrorMessage(error, "Could not force-sim that matchday."),
      );
    } finally {
      setIsForcingSim(false);
    }
  }

  if (isLoading) {
    return (
      <main>
        <p>Loading this save…</p>
      </main>
    );
  }

  if (errorMessage || detail == null) {
    return (
      <main>
        <h1>Save details</h1>
        <p role="alert" className="text-red-500">
          {errorMessage || "Could not load this save."}
        </p>
        <Link to="/saves" className="underline">
          Back to saves
        </Link>
      </main>
    );
  }

  const { save, competition, members, currentSeason, waitingOn } = detail;
  const isHost = currentUserId !== "" && save.hostUserId === currentUserId;
  const myMember = members.find((member) => member.userId === currentUserId);
  const teamNameById = new Map(
    (teams?.teams ?? []).map((team) => [team.teamId, team.name]),
  );
  const teamName = (teamId: string) => teamNameById.get(teamId) ?? teamId;

  return (
    <main className="grid gap-4">
      <h1>{save.name}</h1>

      <nav className="grid gap-2">
        <Link to="/saves" className="underline">
          Back to saves
        </Link>
        <Link to={`/saves/${save.saveId}/fixtures`} className="underline">
          Fixtures
        </Link>
        <Link to={`/saves/${save.saveId}/standings`} className="underline">
          Standings
        </Link>
      </nav>

      {actionErrorMessage && (
        <p role="alert" className="text-red-500">
          {actionErrorMessage}
        </p>
      )}
      {actionSuccessMessage && (
        <p role="status" className="text-green-600">
          {actionSuccessMessage}
        </p>
      )}

      <section className="grid gap-1">
        <h2>Save</h2>
        <p>Status: {save.status}</p>
        <p>Competition: {competition.name}</p>
        {currentSeason && <p>Season: {currentSeason.label}</p>}
        {save.status === "lobby" && (
          <p>
            Invite code: <code>{save.inviteCode}</code>
          </p>
        )}
      </section>

      {isHost && save.status === "lobby" && (
        <section className="grid gap-2">
          <h2>Host controls</h2>
          <button
            type="button"
            onClick={handleStartSave}
            disabled={isStarting}
            className="border-2 rounded-md"
          >
            {isStarting ? "Starting…" : "Start save"}
          </button>
        </section>
      )}

      {isHost && save.status === "active" && (
        <section className="grid gap-2">
          <h2>Host controls</h2>
          <form onSubmit={handleForceSim} className="flex items-end gap-2">
            <label className="grid gap-1" htmlFor="force-matchday">
              <span>Force-sim matchday:</span>
              <input
                id="force-matchday"
                type="number"
                min={1}
                step={1}
                value={forceMatchday}
                onChange={(e) => setForceMatchday(e.target.value)}
                required
                className="border-2 w-28"
              />
            </label>
            <button
              type="submit"
              disabled={isForcingSim}
              className="border-2 rounded-md"
            >
              {isForcingSim ? "Force-simming…" : "Force-sim"}
            </button>
          </form>
        </section>
      )}

      <section className="grid gap-2">
        <h2>Members</h2>
        <ul>
          {members.map((member) => (
            <li key={member.saveMemberId}>
              <span>{member.userName}</span>{" "}
              <span>
                ({member.teamId ? teamName(member.teamId) : "no team yet"})
              </span>{" "}
              <span>{member.status}</span>
              {member.autoSim && <span> · auto-sim on</span>}
              {member.userId === save.hostUserId && <span> · host</span>}
            </li>
          ))}
        </ul>
      </section>

      {save.status === "lobby" && teams != null && (
        <section className="grid gap-2">
          <h2>Pick a team</h2>
          {myMember?.teamId ? (
            <p>
              You picked <strong>{teamName(myMember.teamId)}</strong>. Teams
              cannot be changed in this version.
            </p>
          ) : (
            <ul className="grid gap-2">
              {teams.teams.map((team) => (
                <li key={team.teamId} className="flex items-center gap-2">
                  <span>{team.name}</span>
                  {team.claimedByUserName ? (
                    <span>— claimed by {team.claimedByUserName}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePickTeam(team.teamId)}
                      disabled={pickingTeamId != null}
                      className="border-2 rounded-md"
                    >
                      {pickingTeamId === team.teamId ? "Picking…" : "Pick"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {save.status === "active" && (
        <section className="grid gap-2">
          <h2>Waiting on</h2>
          {waitingOn.length === 0 ? (
            <p>No human fixtures are waiting right now.</p>
          ) : (
            <ul>
              {waitingOn.map((fixture) => (
                <li key={fixture.fixtureId}>
                  Matchday {fixture.matchDay}: {teamName(fixture.homeTeamId)} vs{" "}
                  {teamName(fixture.awayTeamId)}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
