import * as z from "zod";
import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH, alphabet } from "./constants";

export const logInInput = z.object({
  email: z.email(),
  password: z.string().trim().min(8).max(25),
});

export const signUpInput = z.object({
  name: z.string().trim().min(4).max(20),
  email: z.email(),
  password: z.string().trim().min(8).max(25),
});

export const saveInput = z.object({
  name: z.string().trim().min(4).max(20),
  competitionId: z.uuid(),
});

export const resultInput = z.object({
  homeGoals: z.number().int().min(0),
  awayGoals: z.number().int().min(0),
});

export const inviteCode = z
  .string()
  .trim()
  .toLowerCase()
  .length(INVITE_CODE_LENGTH)
  .refine((code) => [...code].every((ch) => alphabet.has(ch)), {
    message: "Invite code contains a character outside the allowed alphabet",
  });

export const joinSaveInput = z.object({ inviteCode });

export type LogInInput = z.infer<typeof logInInput>;
export type SignUpInput = z.infer<typeof signUpInput>;
export type SaveInput = z.infer<typeof saveInput>;
export type ResultInput = z.infer<typeof resultInput>;
