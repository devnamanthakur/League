import { useState } from "react";
import { Link, useNavigate } from "react-router";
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
      navigate("/login", { replace: true });
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "There was an error logging out."),
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <main>
      <h1>Dashboard</h1>
      <h2>WELCOME TO LEAGUE !!</h2>

      <button
        type="button"
        onClick={handleLoggingOut}
        disabled={isLoggingOut}
        className="border-2 rounded-md"
      >
        {isLoggingOut ? "Logging out…" : "Log out"}
      </button>
      {errorMessage && (
        <p role="alert" className="text-red-500">
          {errorMessage}
        </p>
      )}

      <nav className="grid gap-2">
        <Link to="/create-save">Create Save</Link>
        <Link to="/join-save">Join Save</Link>
        <Link to="/saves">Saves</Link>
      </nav>
    </main>
  );
}
