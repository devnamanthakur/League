import type {
  Competition,
  EnterResultResponse,
  Fixture,
  ForceSimResponse,
  ResultInput,
  RosterTeam,
  Save,
  SaveFixturesResponse,
  SaveMember,
  SaveMemberWithUser,
  Season,
  SeasonCompetition,
  SeasonTeam,
  StandingsResponse,
} from "@league/shared";

interface RequestOptions extends RequestInit {
  fallbackError?: string;
}

interface ProblemBody {
  message?: string;
  data?: unknown;
}

export class ApiClientError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong",
): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function formatProblem(
  problem: ProblemBody | null,
  fallbackError: string,
): string {
  // Server error bodies are `{ success, message, data }` where `data` is
  // `[]` for a plain ApiError, a list of zod issues on a 400, or
  // `[{ code }]` for a domain ValidationError (which also sets `message`).
  // Only use `data` when it actually carries human-readable messages —
  // `[]` must fall through to `message`, not render as an empty string.
  if (Array.isArray(problem?.data)) {
    const items: unknown[] = problem.data;
    const details: string[] = [];
    for (const issue of items) {
      if (
        issue != null &&
        typeof issue === "object" &&
        "message" in issue &&
        typeof issue.message === "string"
      ) {
        const path =
          "path" in issue && Array.isArray(issue.path)
            ? (issue.path as unknown[]).map(String).join(".")
            : "";
        details.push(path ? `${path}: ${issue.message}` : issue.message);
      }
    }
    if (details.length > 0) return details.join("; ");
  }

  return problem?.message ?? fallbackError;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { fallbackError = "Something went wrong", ...init } = options;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new Error("Could not reach the server", { cause: error });
  }

  if (!response.ok) {
    const problem = (await response
      .json()
      .catch(() => null)) as ProblemBody | null;
    throw new ApiClientError(
      response.status,
      formatProblem(problem, fallbackError),
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("Unexpected response from the server");
  }
}

function postJson<T>(
  path: string,
  body: unknown,
  fallbackError: string,
): Promise<T> {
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

export interface MeResult {
  userId: string;
}

export interface WaitingOnFixture {
  fixtureId: string;
  homeTeamId: string;
  awayTeamId: string;
  matchDay: number;
}

export interface SaveDetailResponse {
  save: Save;
  competition: Competition;
  members: SaveMemberWithUser[];
  currentSeason: Season | null;
  waitingOn: WaitingOnFixture[];
}

export interface SaveTeamsResponse {
  saveId: string;
  saveStatus: Save["status"];
  teams: RosterTeam[];
}

export interface StartSaveResponse {
  save: Save;
  season: Season;
  seasonCompetition: SeasonCompetition;
  seasonTeams: SeasonTeam[];
  fixtures: Fixture[];
}

export const authApi = {
  logIn(input: { email: string; password: string }) {
    return postJson<LogInResult>(
      "/auth/logIn",
      input,
      "Sorry, log in failed. Please try again.",
    );
  },

  signUp(input: { name: string; email: string; password: string }) {
    return postJson<SignUpResult>(
      "/auth/signUp",
      input,
      "Sign up failed. Please try again.",
    );
  },

  logOut() {
    return request<void>("/auth/logOut", {
      method: "POST",
      fallbackError: "There was an error logging out.",
    });
  },

  me(signal?: AbortSignal) {
    return request<MeResult>("/auth/me", {
      signal,
      fallbackError: "Could not check your session.",
    });
  },
};

export const competitionsApi = {
  async list(signal?: AbortSignal): Promise<Competition[]> {
    const data = await request<{ competitions: Competition[] }>(
      "/competitions",
      { signal, fallbackError: "Could not load competitions" },
    );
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

  async join(input: { inviteCode: string }) {
    const data = await postJson<{ member: SaveMember }>(
      "/saves/joinSave",
      input,
      "Could not join that save.",
    );
    return data.member;
  },

  start(input: { saveId: string }) {
    return postJson<StartSaveResponse>(
      "/saves/startSave",
      input,
      "Could not start the save.",
    );
  },

  getDetail(saveId: string, signal?: AbortSignal) {
    return request<SaveDetailResponse>(`/saves/${encodeURIComponent(saveId)}`, {
      signal,
      fallbackError: "Could not load this save.",
    });
  },

  getTeams(saveId: string, signal?: AbortSignal) {
    return request<SaveTeamsResponse>(
      `/saves/${encodeURIComponent(saveId)}/teams`,
      { signal, fallbackError: "Could not load teams for this save." },
    );
  },

  getFixtures(saveId: string, signal?: AbortSignal) {
    return request<SaveFixturesResponse>(
      `/saves/${encodeURIComponent(saveId)}/fixtures`,
      { signal, fallbackError: "There was an error loading the fixtures." },
    );
  },

  getStandings(saveId: string, signal?: AbortSignal) {
    return request<StandingsResponse>(
      `/saves/${encodeURIComponent(saveId)}/standings`,
      { signal, fallbackError: "There was an error loading the standings." },
    );
  },

  forceSim(saveId: string, matchday: number) {
    return request<ForceSimResponse>(
      `/saves/${encodeURIComponent(saveId)}/matchdays/${matchday}/force-sim`,
      { method: "POST", fallbackError: "Could not force-sim that matchday." },
    );
  },
};

export const saveMembersApi = {
  async pickTeam(input: { saveId: string; teamId: string }) {
    const data = await postJson<{ member: SaveMember }>(
      "/saveMember/TeamChoice",
      input,
      "Could not pick that team.",
    );
    return data.member;
  },
};

export const fixturesApi = {
  enterResult(fixtureId: string, input: ResultInput) {
    return postJson<EnterResultResponse>(
      `/fixtures/${encodeURIComponent(fixtureId)}/result`,
      input,
      "Could not enter that result.",
    );
  },
};
