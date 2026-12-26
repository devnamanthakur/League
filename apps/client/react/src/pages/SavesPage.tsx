import type { Save } from "@league/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  CircleAlertIcon,
  FolderOpenIcon,
  PlusIcon,
  UserPlusIcon,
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
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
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
    <main className="w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Saves</CardTitle>
          <CardDescription>Saves that you are part of</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : errorMessage ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Could not load saves</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : saves.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderOpenIcon />
                </EmptyMedia>
                <EmptyTitle>No saves yet</EmptyTitle>
                <EmptyDescription>
                  You have no saves yet. Create a save or join one with an
                  invite code.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    render={<Link to="/create-save" />}
                    nativeButton={false}
                  >
                    <PlusIcon data-icon="inline-start" />
                    Create Save
                  </Button>
                  <Button
                    variant="outline"
                    render={<Link to="/join-save" />}
                    nativeButton={false}
                  >
                    <UserPlusIcon data-icon="inline-start" />
                    Join Save
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="flex flex-col gap-2">
              {saves.map((save) => (
                <Button
                  key={save.saveId}
                  variant="outline"
                  className="justify-between"
                  render={<Link to={`/saves/${save.saveId}`} />}
                  nativeButton={false}
                >
                  <span>{save.name}</span>
                  <Badge
                    variant={save.status === "active" ? "default" : "secondary"}
                  >
                    {save.status}
                  </Badge>
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
