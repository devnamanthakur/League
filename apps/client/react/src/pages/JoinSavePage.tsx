import { INVITE_CODE_LENGTH } from "@league/shared";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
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
      navigate(`/saves/${member.saveId}`, { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Could not join that save."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="grid gap-3 text-xl">
        <h1>Join Save</h1>

        <label className="grid gap-1" htmlFor="invite-code">
          <span>Invite code:</span>
          <input
            id="invite-code"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            type="text"
            autoComplete="off"
            minLength={INVITE_CODE_LENGTH}
            maxLength={INVITE_CODE_LENGTH}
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
          {isSubmitting ? "Joining…" : "Join save"}
        </button>

        <Link to="/saves" className="text-base underline">
          Back to your saves
        </Link>
      </form>
    </main>
  );
}
