import type { Competition } from "@league/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  competitionsApi,
  getErrorMessage,
  isAbortError,
  savesApi,
} from "@/lib/api";

export default function CreateSavePage() {
  const [name, setName] = useState<string>("");
  const [competitionId, setCompetitionId] = useState<string>("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [isLoadingCompetitions, setIsLoadingCompetitions] =
    useState<boolean>(true);

  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [createdSaveId, setCreatedSaveId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCompetitions() {
      try {
        const loaded = await competitionsApi.list(controller.signal);
        setCompetitions(loaded);
      } catch (error) {
        // Abort is expected on unmount / StrictMode remount — ignore it.
        if (isAbortError(error)) return;
        setErrorMessage(getErrorMessage(error, "Could not load competitions"));
      } finally {
        if (!controller.signal.aborted) setIsLoadingCompetitions(false);
      }
    }

    void loadCompetitions();

    return () => controller.abort(); // cleanup: cancel on unmount / re-run
  }, []);

  const competitionPlaceholder = isLoadingCompetitions
    ? "Loading competitions…"
    : competitions.length === 0
      ? "No competitions available"
      : "Select a competition";

  const competitionItems: { label: string; value: string | null }[] = [
    { label: competitionPlaceholder, value: null },
    ...competitions.map((competition) => ({
      label: competition.name,
      value: competition.competitionId,
    })),
  ];

  const isCompetitionDisabled =
    isLoadingCompetitions || competitions.length === 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setSuccessMessage("");
    setCreatedSaveId("");
    setIsSubmitting(true);

    try {
      const save = await savesApi.create({
        name: name.trim(),
        competitionId,
      });

      setSuccessMessage(
        `Save "${save.name}" created! Invite code: ${save.inviteCode}`,
      );
      setCreatedSaveId(save.saveId);
      setName("");
      setCompetitionId("");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Sorry, creating the save failed."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Create Save</CardTitle>
          <CardDescription>
            Set up a new save and invite friends to join.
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
                <FieldLabel htmlFor="save-name">Save name</FieldLabel>
                <Input
                  id="save-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={4}
                  maxLength={20}
                  required
                />
              </Field>

              <Field data-disabled={isCompetitionDisabled}>
                <FieldLabel htmlFor="competition">Competition</FieldLabel>
                <Select
                  items={competitionItems}
                  value={competitionId === "" ? null : competitionId}
                  onValueChange={(value) => setCompetitionId(value ?? "")}
                  disabled={isCompetitionDisabled}
                >
                  <SelectTrigger id="competition" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} side="bottom">
                    <SelectGroup>
                      {competitionItems.map((item) => (
                        <SelectItem
                          key={item.value ?? "placeholder"}
                          value={item.value}
                          disabled={item.value === null}
                        >
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              {errorMessage && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertTitle>Could not create save</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              {successMessage && (
                <Alert role="status">
                  <CircleCheckIcon />
                  <AlertTitle>Save created</AlertTitle>
                  <AlertDescription className="flex flex-col gap-2">
                    <span>{successMessage}</span>
                    {createdSaveId && (
                      <Button
                        variant="link"
                        className="h-auto justify-start p-0"
                        render={<Link to={`/saves/${createdSaveId}`} />}
                        nativeButton={false}
                      >
                        Open the new save
                      </Button>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                disabled={isSubmitting || competitionId.length === 0}
              >
                {isSubmitting && <Spinner data-icon="inline-start" />}
                {isSubmitting ? "Creating…" : "Create save"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
