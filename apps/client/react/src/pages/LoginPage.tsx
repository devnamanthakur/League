import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { authApi, getErrorMessage } from "@/lib/api";

export default function LogInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await authApi.logIn({ email: email.trim(), password });
      setEmail("");
      setPassword("");
      navigate("/dashboard", { replace: true }); // Redirect after successful login
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Sorry, log in failed. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="grid grid-row-3 gap-3 text-xl">
        <h1>Log In</h1>

        <label className="grid gap-1" htmlFor="email">
          <span>Email:</span>
          <input
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            required
            className="border-2"
          />
        </label>

        <label className="grid gap-1" htmlFor="password">
          <span>Password:</span>
          <input
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="current-password"
            minLength={8}
            maxLength={25}
            required
            className="border-2"
          />
        </label>

        {errorMessage && (
          <p role="alert" className="text-red-500">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="border-2 rounded-md"
        >
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>

        <p className="text-base">
          Need an account?{" "}
          <Link to="/signup" className="underline">
            Sign up
          </Link>
        </p>
      </form>
    </main>
  );
}
