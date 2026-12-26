import { useEffect, useState, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router";
import { SearchXIcon } from "lucide-react";
import SignUpPage from "@/pages/SignUpPage";
import LogInPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import CreateSavePage from "@/pages/CreateSavePage";
import JoinSavePage from "@/pages/JoinSavePage";
import SavesPage from "@/pages/SavesPage";
import SavesDetailPage from "@/pages/SavesDetail";
import FixturesPage from "@/pages/FixturesPage";
import StandingsPage from "@/pages/StandingsPage";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { authApi, isAbortError } from "@/lib/api";

type SessionStatus = "loading" | "authed" | "guest";

function useSessionStatus(): SessionStatus {
  const [status, setStatus] = useState<SessionStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();

    authApi
      .me(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setStatus("authed");
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setStatus("guest");
      });

    return () => controller.abort();
  }, []);

  return status;
}

function SessionChecking() {
  return (
    <main className="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner />
      <span>Checking your session…</span>
    </main>
  );
}

function RequireAuth() {
  const status = useSessionStatus();

  if (status === "loading") return <SessionChecking />;
  if (status === "guest") return <Navigate to="/login" replace />;
  return <Outlet />;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const status = useSessionStatus();

  if (status === "loading") return <SessionChecking />;
  if (status === "authed") return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <main className="w-full max-w-md">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>Page not found</EmptyTitle>
          <EmptyDescription>That page does not exist.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/" />} nativeButton={false}>
            Go to the home page
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/signup"
          element={
            <GuestOnly>
              <SignUpPage />
            </GuestOnly>
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LogInPage />
            </GuestOnly>
          }
        />

        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/create-save" element={<CreateSavePage />} />
          <Route path="/join-save" element={<JoinSavePage />} />
          <Route path="/saves" element={<SavesPage />} />
          <Route path="/saves/:saveId" element={<SavesDetailPage />} />
          <Route path="/saves/:saveId/fixtures" element={<FixturesPage />} />
          <Route path="/saves/:saveId/standings" element={<StandingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
