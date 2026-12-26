import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { authApi, getErrorMessage } from "@/lib/api";

export default function SignUpPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      // The server sets the session cookie on sign-up, so go straight
      // to the dashboard instead of leaving the user on an empty form.
      await authApi.signUp({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setEmail("");
      setPassword("");
      setName("");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Sign up failed. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="grid grid-row-3 gap-3 text-xl">
        <h1>Create Account</h1>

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

        <label className="grid gap-1" htmlFor="username">
          <span>Username:</span>
          <input
            id="username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            autoComplete="name"
            minLength={4}
            maxLength={20}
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
            autoComplete="new-password"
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
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>

        <p className="text-base">
          Already have an account?{" "}
          <Link to="/login" className="underline">
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}
