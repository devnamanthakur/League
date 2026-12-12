//simEngine make up a score for a match between two AI teams


import type { SeasonTeam } from "@league/shared";

type SimRatings=Pick<SeasonTeam,"attackRating" |"defenseRating"|"midfieldRating">

//to turn seed into repeatable randome numbers 
export function mulberry32(seed:number):()=>number{
    let t = seed >>0;
    return function(){
          t = (t + 0x6d2b79f5) >>> 0;
          let x=Math.imul(t ^ (t>>>15),t|1);
          x^=x+ Math.imul(x^(x>>>7),x|61);
          return ((x^(x>>>14))>>>0)/4294967296;
    };
}

