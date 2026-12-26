import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CalendarDaysIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  ClockIcon,
  FastForwardIcon,
  PlayIcon,
  ShieldIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
      <main className="w-full max-w-3xl">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
        <span className="sr-only">Loading this save…</span>
      </main>
    );
  }

  if (errorMessage || detail == null) {
    return (
      <main className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Save details</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Could not load save</AlertTitle>
              <AlertDescription>
                {errorMessage || "Could not load this save."}
              </AlertDescription>
            </Alert>
            <Button
              variant="outline"
              className="w-fit"
              render={<Link to="/saves" />}
              nativeButton={false}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Back to saves
            </Button>
          </CardContent>
        </Card>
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
    <main className="flex w-full max-w-3xl flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{save.name}</CardTitle>
          <CardDescription>{competition.name}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <nav className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              render={<Link to="/saves" />}
              nativeButton={false}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Back to saves
            </Button>
            <Button
              variant="outline"
              size="sm"
              render={<Link to={`/saves/${save.saveId}/fixtures`} />}
              nativeButton={false}
            >
              <CalendarDaysIcon data-icon="inline-start" />
              Fixtures
            </Button>
            <Button
              variant="outline"
              size="sm"
              render={<Link to={`/saves/${save.saveId}/standings`} />}
              nativeButton={false}
            >
              <BarChart3Icon data-icon="inline-start" />
              Standings
            </Button>
          </nav>

          {actionErrorMessage && (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Action failed</AlertTitle>
              <AlertDescription>{actionErrorMessage}</AlertDescription>
            </Alert>
          )}
          {actionSuccessMessage && (
            <Alert role="status">
              <CircleCheckIcon />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{actionSuccessMessage}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Status</span>
              <Badge
                variant={
                  save.status === "active"
                    ? "default"
                    : save.status === "lobby"
                      ? "secondary"
                      : "outline"
                }
              >
                {save.status}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Competition</span>
              <span>{competition.name}</span>
            </div>
            {currentSeason && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Season</span>
                <span>{currentSeason.label}</span>
              </div>
            )}
            {save.status === "lobby" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Invite code</span>
                <Badge variant="outline" className="font-mono">
                  {save.inviteCode}
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {isHost && (save.status === "lobby" || save.status === "active") && (
        <Card>
          <CardHeader>
            <CardTitle>Host controls</CardTitle>
          </CardHeader>
          <CardContent>
            {save.status === "lobby" ? (
              <Button
                onClick={() => {
                  void handleStartSave();
                }}
                disabled={isStarting}
              >
                {isStarting ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <PlayIcon data-icon="inline-start" />
                )}
                {isStarting ? "Starting…" : "Start save"}
              </Button>
            ) : (
              <form
                onSubmit={(event) => {
                  void handleForceSim(event);
                }}
              >
                <FieldGroup className="flex-row flex-wrap items-end gap-3">
                  <Field className="w-40">
                    <FieldLabel htmlFor="force-matchday">
                      Force-sim matchday
                    </FieldLabel>
                    <Input
                      id="force-matchday"
                      type="number"
                      min={1}
                      step={1}
                      value={forceMatchday}
                      onChange={(e) => setForceMatchday(e.target.value)}
                      required
                    />
                  </Field>
                  <Button type="submit" disabled={isForcingSim}>
                    {isForcingSim ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <FastForwardIcon data-icon="inline-start" />
                    )}
                    {isForcingSim ? "Force-simming…" : "Force-sim"}
                  </Button>
                </FieldGroup>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.saveMemberId}>
                  <TableCell className="font-medium">
                    {member.userName}
                  </TableCell>
                  <TableCell>
                    {member.teamId ? teamName(member.teamId) : "no team yet"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        member.status === "active" ? "default" : "outline"
                      }
                    >
                      {member.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {member.autoSim && (
                        <Badge variant="outline">auto-sim on</Badge>
                      )}
                      {member.userId === save.hostUserId && (
                        <Badge variant="outline">
                          <ShieldIcon data-icon="inline-start" />
                          host
                        </Badge>
                      )}
                      {!member.autoSim && member.userId !== save.hostUserId && (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {save.status === "lobby" && teams != null && (
        <Card>
          <CardHeader>
            <CardTitle>Pick a team</CardTitle>
          </CardHeader>
          <CardContent>
            {myMember?.teamId ? (
              <p className="text-sm">
                You picked <strong>{teamName(myMember.teamId)}</strong>. Teams
                cannot be changed in this version.
              </p>
            ) : teams.teams.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No teams available</EmptyTitle>
                  <EmptyDescription>
                    There are no teams to pick from in this save.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.teams.map((team) => (
                    <TableRow key={team.teamId}>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell className="text-right">
                        {team.claimedByUserName ? (
                          <Badge variant="secondary">
                            Claimed by {team.claimedByUserName}
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              void handlePickTeam(team.teamId);
                            }}
                            disabled={pickingTeamId != null}
                          >
                            {pickingTeamId === team.teamId && (
                              <Spinner data-icon="inline-start" />
                            )}
                            {pickingTeamId === team.teamId
                              ? "Picking…"
                              : "Pick"}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {save.status === "active" && (
        <Card>
          <CardHeader>
            <CardTitle>Waiting on</CardTitle>
          </CardHeader>
          <CardContent>
            {waitingOn.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ClockIcon />
                  </EmptyMedia>
                  <EmptyTitle>Nothing waiting</EmptyTitle>
                  <EmptyDescription>
                    No human fixtures are waiting right now.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Matchday</TableHead>
                    <TableHead>Home team</TableHead>
                    <TableHead>Away team</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {waitingOn.map((fixture) => (
                    <TableRow key={fixture.fixtureId}>
                      <TableCell>
                        <Badge variant="outline">
                          Matchday {fixture.matchDay}
                        </Badge>
                      </TableCell>
                      <TableCell>{teamName(fixture.homeTeamId)}</TableCell>
                      <TableCell>{teamName(fixture.awayTeamId)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </main>
  );
}
