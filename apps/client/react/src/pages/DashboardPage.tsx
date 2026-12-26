import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  CircleAlertIcon,
  FolderOpenIcon,
  LogOutIcon,
  PlusIcon,
  UserPlusIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { authApi, getErrorMessage } from "@/lib/api";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  async function handleLoggingOut() {
    if (isLoggingOut) return;

    setErrorMessage("");
    setIsLoggingOut(true);
    try {
      await authApi.logOut();
      // Only leave the dashboard once the server has cleared the session.
      void navigate("/login", { replace: true });
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "There was an error logging out."),
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <main className="w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Dashboard</CardTitle>
          <CardDescription>Welcome to League!</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {errorMessage && (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Log out failed</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <nav className="flex flex-col gap-2">
            <Button
              variant="outline"
              className="justify-start"
              render={<Link to="/create-save" />}
              nativeButton={false}
            >
              <PlusIcon data-icon="inline-start" />
              Create Save
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              render={<Link to="/join-save" />}
              nativeButton={false}
            >
              <UserPlusIcon data-icon="inline-start" />
              Join Save
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              render={<Link to="/saves" />}
              nativeButton={false}
            >
              <FolderOpenIcon data-icon="inline-start" />
              Saves
            </Button>
          </nav>
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            onClick={() => {
              void handleLoggingOut();
            }}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <LogOutIcon data-icon="inline-start" />
            )}
            {isLoggingOut ? "Logging out…" : "Log out"}
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
