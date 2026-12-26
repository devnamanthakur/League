//this is used as a paraser when a user enters an input to check if it is right format or not 

import * as z from "zod"
import { INVITE_CODE_LENGTH,alphabet } from "./constants.ts"

export const logInInput=z.object({
    email:z.email(),
    password:z.string().trim().min(8).max(25)
})

export const signUpInput=z.object({
    name:z.string().trim().min(4).max(20),
    email:z.email(),
    password:z.string().trim().min(8).max(25)
})

export const saveInput =z.object({
    name:z.string().trim().min(4).max(20),
    competitionId:z.uuid()
})

export const resultInput=z.object({
    homeGoals:z.number().int().min(0),
    awayGoals:z.number().int().min(0),
})

export const fixtureIdInput=z.object({
    fixtureId:z.uuid()
})



export const saveIdInput=z.object({
    saveId:z.uuid()
})

export const autoSimInput = saveIdInput.extend({
  targetUserId: z.uuid(),
  autoSim: z.boolean(),
});


export const teamPickInput= saveIdInput.extend({
    teamId:z.uuid()
})
export const removedUserInput=saveIdInput.extend({
    targetUserId:z.uuid()
})

export const startSaveInput=saveIdInput

export const forceSimInput=saveIdInput.extend({
    n:z.coerce.number().int().min(1)
})


export const inviteCode=z
.string()
.trim()
.toLowerCase()
.length(INVITE_CODE_LENGTH)
.refine((code)=>[...code].every((ch)=>alphabet.has(ch)),{
    message:"Invite code contains a character outside the allowed alphabet",
})

export const joinSaveInput=z.object({inviteCode})



//derived types
export type LogInInput= z.infer<typeof logInInput>;
export type SignUpInput=z.infer<typeof signUpInput>;
export type SaveInput = z.infer<typeof saveInput>;
export type ResultInput=z.infer<typeof resultInput>;
export type FixtureIdInput=z.infer<typeof fixtureIdInput>;
export type TeamPickInput=z.infer<typeof teamPickInput>;
export type SaveIdInput=z.infer<typeof saveIdInput>;
export type AutoSimInput=z.infer<typeof autoSimInput>;
export type JoinSaveInput=z.infer<typeof joinSaveInput>;
export type RemovedUserInput=z.infer<typeof removedUserInput>;
export type StartSaveInput=z.infer<typeof startSaveInput>;
export type ForceSimInput=z.infer<typeof forceSimInput>;

