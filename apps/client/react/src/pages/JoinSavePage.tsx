import { INVITE_CODE_LENGTH } from "@league/shared";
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
import { getErrorMessage, savesApi } from "@/lib/api";

export default function JoinSavePage() {
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const member = await savesApi.join({
        inviteCode: inviteCode.trim().toLowerCase(),
      });
      void navigate(`/saves/${member.saveId}`, { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Could not join that save."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Join Save</CardTitle>
          <CardDescription>
            Enter the invite code shared by the save host.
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
                <FieldLabel htmlFor="invite-code">Invite code</FieldLabel>
                <Input
                  id="invite-code"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  type="text"
                  autoComplete="off"
                  minLength={INVITE_CODE_LENGTH}
                  maxLength={INVITE_CODE_LENGTH}
                  required
                />
              </Field>

              {errorMessage && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertTitle>Could not join save</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner data-icon="inline-start" />}
                {isSubmitting ? "Joining…" : "Join save"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <Button
            variant="link"
            render={<Link to="/saves" />}
            nativeButton={false}
          >
            Back to your saves
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
