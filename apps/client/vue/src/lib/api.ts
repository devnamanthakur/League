import type { Competition, Save } from "@league/shared";

interface RequestOptions extends RequestInit {
  fallbackError?: string;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { fallbackError = "Something went wrong", ...init } = options;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new Error("Could not reach the server");
  }

  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(problem?.message ?? fallbackError);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function postJson<T>(path: string, body: unknown, fallbackError: string): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    fallbackError,
  });
}

export interface LogInResult {
  userId: string;
  email: string;
}

export interface SignUpResult {
  userId: string;
  name: string;
  email: string;
}

export const authApi = {
  logIn(input: { email: string; password: string }) {
    return postJson<LogInResult>("/auth/logIn", input, "Sorry, log in failed. Please try again.");
  },

 signUp(input: { name: string; email: string; password: string }) {
    return postJson<SignUpResult>("/auth/signUp", input, "Sign up failed. Please try again.");
  },

  logOut() {
    return request<void>("/auth/logOut", {
      method: "POST",
      fallbackError: "There was an error logging out.",
    });
  },
};

export const competitionsApi = {
  async list(signal?: AbortSignal): Promise<Competition[]> {
    const data = await request<{ competitions: Competition[] }>("/competitions", {
      signal,
      fallbackError: "Could not load competitions",
    });
    return data.competitions;
  },
};

export const savesApi = {
  async list(signal?: AbortSignal): Promise<Save[]> {
    const data = await request<{ saves: Save[] }>("/saves", {
      signal,
      fallbackError: "There was an error loading the saves.",
    });
    return data.saves;
  },

  async create(input: { name: string; competitionId: string }) {
    const data = await postJson<{ save: Save }>(
      "/saves",
      input,
      "Sorry, creating the save failed.",
    );
    return data.save;
  },
};
