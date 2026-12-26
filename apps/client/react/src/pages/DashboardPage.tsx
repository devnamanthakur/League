import React from "react";
import { useState, useEffect, type SubmitEvent } from "react";
import { useNavigate, Link } from "react-router";

export default function DashBoard() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  async function handleLoggingOut(
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
  ) {
    e.preventDefault();
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logOut", {
        method: "POST",
      });
      if(!response.ok){
      const problem = (await response.json()) as { message: string };
      setErrorMessage(problem.message ?? "There is an error logging out");
      }
 

      //when the server sides send ok response then switch the page to login
      navigate("/login", { replace: true });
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
      {errorMessage && <p className="text-red-500">{errorMessage}</p>}

      <Link to="/create-save">Create Save</Link>
      <Link to="/join-save">Join Save</Link>
      <Link to="/saves">Saves</Link>
    </main>
  );
}
