import type { StandingRow } from "@league/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeftIcon, CircleAlertIcon, TrophyIcon } from "lucide-react";
import { StandingsTable } from "@/components/league-table";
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
import { Skeleton } from "@/components/ui/skeleton";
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
    <main className="flex w-full max-w-4xl flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Standings</CardTitle>
          <CardDescription>Current league table</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {saveId && (
            <nav className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="w-fit"
                render={<Link to={`/saves/${saveId}`} />}
                nativeButton={false}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Save details
              </Button>
            </nav>
          )}

          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : errorMessage ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Could not load standings</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : standings.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <TrophyIcon />
                </EmptyMedia>
                <EmptyTitle>No standings yet</EmptyTitle>
                <EmptyDescription>
                  There are no standings for this save yet.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <StandingsTable standings={standings} />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
