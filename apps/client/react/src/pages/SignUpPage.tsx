import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { CircleAlertIcon } from "lucide-react";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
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
      void navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Sign up failed. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>
            Sign up to create and join league saves.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  autoComplete="email"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="username">Username</FieldLabel>
                <Input
                  id="username"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  type="text"
                  autoComplete="name"
                  minLength={4}
                  maxLength={20}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={25}
                  required
                />
              </Field>

              {errorMessage && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertTitle>Sign up failed</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner data-icon="inline-start" />}
                {isSubmitting ? "Creating account…" : "Create account"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
          Already have an account?
          <Button
            variant="link"
            render={<Link to="/login" />}
            nativeButton={false}
          >
            Log in
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
