import type { FixtureWithResult } from "@league/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CalendarXIcon,
  CircleAlertIcon,
  CircleCheckIcon,
} from "lucide-react";
import { FixturesTable } from "@/components/league-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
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
  const [previousSaveId, setPreviousSaveId] = useState(saveId);

  if (saveId !== previousSaveId) {
    setPreviousSaveId(saveId);
    setMatchdayFilter("all");
    setSelectedFixtureId("");
    setHomeGoals("");
    setAwayGoals("");
    setResultError("");
    setNoticeMessage("");
  }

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

  const fixtureItems = pendingMine.map((fixture) => ({
    label: `Matchday ${fixture.matchDay}: ${fixture.homeTeamName} vs ${fixture.awayTeamName}`,
    value: fixture.fixtureId,
  }));

  const matchdayItems = [
    { label: "All matchdays", value: "all" },
    ...matchdays.map((matchday) => ({
      label: `Matchday ${matchday}`,
      value: String(matchday),
    })),
  ];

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
    <main className="flex w-full max-w-4xl flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Fixtures</CardTitle>
          <CardDescription>Fixtures for this save</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {saveId && (
            <nav className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                render={<Link to={`/saves/${saveId}`} />}
                nativeButton={false}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Save details
              </Button>
              <Button
                variant="outline"
                size="sm"
                render={<Link to={`/saves/${saveId}/standings`} />}
                nativeButton={false}
              >
                <BarChart3Icon data-icon="inline-start" />
                Standings
              </Button>
            </nav>
          )}

          {noticeMessage && !isLoading && (
            <Alert role="status">
              <CircleCheckIcon />
              <AlertTitle>Result entered</AlertTitle>
              <AlertDescription>{noticeMessage}</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : errorMessage ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Could not load fixtures</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : fixtures.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarXIcon />
                </EmptyMedia>
                <EmptyTitle>No fixtures yet</EmptyTitle>
                <EmptyDescription>
                  There are no fixtures for this save yet. If the save has not
                  started, the host needs to start it from the save details
                  page.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              {saveStatus === "active" && (
                <Card size="sm">
                  <CardHeader>
                    <CardTitle>Enter your result</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {pendingMine.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        You have no pending fixtures to enter.
                      </p>
                    ) : (
                      selectedFixture && (
                        <form
                          onSubmit={(event) => {
                            void handleSubmit(event);
                          }}
                        >
                          <FieldGroup>
                            <Field>
                              <FieldLabel htmlFor="result-fixture">
                                Your fixture
                              </FieldLabel>
                              <Select
                                items={fixtureItems}
                                value={selectedFixture.fixtureId}
                                onValueChange={(value) => {
                                  if (value) {
                                    setSelectedFixtureId(value);
                                    setResultError("");
                                  }
                                }}
                              >
                                <SelectTrigger
                                  id="result-fixture"
                                  className="w-full"
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent
                                  alignItemWithTrigger={false}
                                  side="bottom"
                                >
                                  <SelectGroup>
                                    {pendingMine.map((fixture) => (
                                      <SelectItem
                                        key={fixture.fixtureId}
                                        value={fixture.fixtureId}
                                      >
                                        Matchday {fixture.matchDay}:{" "}
                                        {fixture.homeTeamName} vs{" "}
                                        {fixture.awayTeamName}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                            </Field>

                            <FieldGroup className="grid grid-cols-2 gap-3">
                              <Field>
                                <FieldLabel htmlFor="result-home-goals">
                                  {selectedFixture.homeTeamName} goals
                                </FieldLabel>
                                <Input
                                  id="result-home-goals"
                                  type="number"
                                  min={0}
                                  step={1}
                                  value={homeGoals}
                                  onChange={(e) => setHomeGoals(e.target.value)}
                                  required
                                />
                              </Field>
                              <Field>
                                <FieldLabel htmlFor="result-away-goals">
                                  {selectedFixture.awayTeamName} goals
                                </FieldLabel>
                                <Input
                                  id="result-away-goals"
                                  type="number"
                                  min={0}
                                  step={1}
                                  value={awayGoals}
                                  onChange={(e) => setAwayGoals(e.target.value)}
                                  required
                                />
                              </Field>
                            </FieldGroup>

                            {resultError && (
                              <Alert variant="destructive">
                                <CircleAlertIcon />
                                <AlertTitle>Could not enter result</AlertTitle>
                                <AlertDescription>
                                  {resultError}
                                </AlertDescription>
                              </Alert>
                            )}

                            <Button
                              type="submit"
                              disabled={isSubmitting}
                              className="w-fit"
                            >
                              {isSubmitting && (
                                <Spinner data-icon="inline-start" />
                              )}
                              {isSubmitting ? "Entering…" : "Enter result"}
                            </Button>
                          </FieldGroup>
                        </form>
                      )
                    )}
                  </CardContent>
                </Card>
              )}

              <Field className="w-48">
                <FieldLabel htmlFor="matchday-filter">Show matchday</FieldLabel>
                <Select
                  items={matchdayItems}
                  value={matchdayFilter}
                  onValueChange={(value) => setMatchdayFilter(value ?? "all")}
                >
                  <SelectTrigger id="matchday-filter" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} side="bottom">
                    <SelectGroup>
                      <SelectItem value="all">All matchdays</SelectItem>
                      {matchdays.map((matchday) => (
                        <SelectItem key={matchday} value={String(matchday)}>
                          Matchday {matchday}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <FixturesTable fixtures={visibleFixtures} />
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
