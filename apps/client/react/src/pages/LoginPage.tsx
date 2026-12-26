import React, { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";

type LoginResponse = {
  userId: string;
  email: string;
};

export default function LogInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const response = await fetch("/api/auth/logIn", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        const problem = (await response.json()) as {
          message?: string;
          data?: Array<{ path?: (string | number)[]; message?: string }>;
        };
        const detail = problem.data
          ?.map((issue) => `${issue.path?.join(".")}: ${issue.message}`)
          .join("; ");
        setErrorMessage(
          detail ??
            problem.message ??
            "Srry log in failed please try again",
        );
        return;
      }

      const logged = (await response.json()) as LoginResponse;
      setEmail("");
      setPassword("");
      navigate("/dashboard", { replace: true }); //Redirect to the dashboard after the user is logged in
      setSuccessMessage(`Welcome ${logged.email}! You have been logged in `);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        console.log(`Log in unsuccessfull,error : ${error}`);
      }
    }
  }
  return (
    <main>
      <form
        onSubmit={(e) => handleSubmit(e)}
        className="grid grid-row-3 gap-3 text-xl"
      >
        <h1>Log In</h1>
        <h2>Email:</h2>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          autoComplete="email"
          required
          className="border-2"
        />
        <h2>Password</h2>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          autoComplete="current-password"
          minLength={8}
          maxLength={25}
          required
          className="border-2"
        />
        {errorMessage && <p className="text-red-500">{errorMessage}</p>}
        <button type="submit" className="border-2 rounded-md">
          Submit
        </button>
      </form>
    </main>
  );
}
