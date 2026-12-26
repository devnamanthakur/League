import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";
import { authApi, type LogInResult, type SignUpResult } from "@/lib/api";

type SessionStatus = "checking" | "authed" | "guest";

export const useSessionStore = defineStore("session", () => {
  const status = shallowRef<SessionStatus>("checking");
  const userId = shallowRef<string | null>(null);

  let pendingCheck: Promise<void> | null = null;

  const isAuthed = computed(() => status.value === "authed");
  const isChecking = computed(() => status.value === "checking");

  /** Resolve the session once; concurrent navigations share the same request. */
  function checkSession(): Promise<void> {
    if (status.value !== "checking") return Promise.resolve();

    pendingCheck ??= authApi
      .me()
      .then((me) => {
        userId.value = me.userId;
        status.value = "authed";
      })
      .catch(() => {
        status.value = "guest";
      })
      .finally(() => {
        pendingCheck = null;
      });

    return pendingCheck;
  }

  async function logIn(input: { email: string; password: string }): Promise<LogInResult> {
    const result = await authApi.logIn(input);
    userId.value = result.userId;
    status.value = "authed";
    return result;
  }

  async function signUp(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<SignUpResult> {
    const result = await authApi.signUp(input);
    userId.value = result.userId;
    status.value = "authed";
    return result;
  }

  async function logOut(): Promise<void> {
    await authApi.logOut();
    userId.value = null;
    status.value = "guest";
  }

  return {
    status,
    userId,
    isAuthed,
    isChecking,
    checkSession,
    logIn,
    signUp,
    logOut,
  };
});
