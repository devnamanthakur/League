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

//here lambda->avgGoals 
export function poissonSample(avgGoals:number,random:()=>number):number{
    if(avgGoals<=0){
        return 0;
    }
    const limit =Math.exp(-avgGoals)
    let k=0;
    let p=1;

    while(p>limit){
        k++;
        p=p*random();
    }

    return k-1;
}


