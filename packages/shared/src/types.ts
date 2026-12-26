//defining types here 

import type { ResultSource, Tiebreaker,save_status,modes,member_status,JsonValue } from "./constants.ts";


export interface User{
userId:string;
name:string;
email:string;
createdAt:string;
}
export interface UserRecord extends User{
    passwordHash:string;
}

export interface Save{
    saveId:string;
    competitionId:string; //FK
    hostUserId:string; //FK
    inviteCode:string;
    status:save_status;
    mode:modes;
    number:number;
    name:string;
    rngSeed:string;
    createdAt:string;
    currentSeasonId:string | null;
}

export interface SaveMember{
    saveMemberId:string; //PK
    saveId:string;
    userId:string;
    teamId:string | null;
    autoSim:boolean;
    status:member_status;
    joinedAt:string;
}

export interface SaveMemberWithUser extends SaveMember {
    userName:string;
}

export interface SaveEvent{
    saveEventId:string; //PK
    saveId:string; //FK
    actorUserId:string | null;
    type:string;
    payload:JsonValue;
    createdAt:string;
}

export interface Season{
    seasonId:string; //(PK)
    saveId:string; //(FK)
    number:number;
    label :string;   // eg :- 2025/26 
}

export interface SeasonTeam{
    seasonTeamId:string; //(PK) - this means this team playing in this competiton 
    seasonCompetitionId:string; //(FK)
    teamId:string;  //this means this team EXISTS
    attackRating:number; //changed from Team as these rating can change season to season
    midfieldRating:number;
    defenseRating:number;
}



//schema for every competition
export interface Competition{
    competitionId:string; //(PK)
    name:string;
    avatar:string;
    createdAt:string;
    ownerId:string | null;
}

/* this will define how the competiton will function
as each competition has their own set of rules so that will be taken 
care of inside this schema */
export interface SeasonCompetition{
    seasonCompetitionId:string;//(PK)
    seasonId:string; //(FK)
    competitionId:string;//(FK)
    pointsWin:number;
    pointsLoss:number;
    pointsDraw:number;
    tiebreakers:Tiebreaker[]//tie breakers rules are different for each league
}


export interface Team{
    teamId:string;
    name:string;
    attackRating:number;
    midfieldRating:number;
    defenseRating:number;
}

export interface RosterTeam extends Team {
    claimedByUserId:string | null;
    claimedByUserName:string | null;
}

export interface Fixture{
    fixtureId:string;
    seasonCompetitionId:string; //(FK)
    homeTeamId:string;
    awayTeamId:string;
    leg : 1 | 2 | null;
    matchDay:number;
    createdAt:string;
}



export interface Result{
    fixtureId:string //(FK)    //a unique id not needed as there is fixtureId already that connects to that unique match fixture 
    homeGoals:number;
    awayGoals:number;
    source:ResultSource;
    createdAt:string;
    enteredByUserId:string | null;
}

export interface StandingRow{
    competitionId:string;  //(FK)
    position:number;
    teamId:string; //(FK)
    teamName:string;
    goalsScored:number;
    goalsConceded:number;
    goalDifference:number;
    pointsScored:number;
    gamesPlayed:number;
    won:number;
    loss:number;
    draw:number;
}

export interface FixtureWithResult extends Fixture{
    homeTeamName:string;
    awayTeamName:string;
    result:Result | null;
}

export interface SaveFixturesResponse{
    saveId:string;
    seasonId:string | null;
    seasonCompetitionId:string | null;
    fixtures:FixtureWithResult[];
}

export interface StandingsResponse{
    saveId:string;
    seasonId:string | null;
    seasonCompetitionId:string | null;
    standings:StandingRow[];
}

export interface EnterResultResponse{
    result:Result;
    simulated:Result[];
}

export interface ForceSimResponse{
    matchday:number;
    simulated:Result[];
}
