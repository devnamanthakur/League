import type { StandingRow } from "@league/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { StandingsTable } from "@/components/league-table";

export default function StandingPage(){

    const {saveId}=useParams<{saveId:string}>()
    const [standings,setStandings]=useState<StandingRow[]>([])
    const [errorMessage,setErrorMessage]=useState<string>("")
    const [isLoading,setIsLoading]=useState<boolean>(true)
    useEffect(()=>{
        async function loadStandings(){
            const response=await fetch(`/api/saves/${saveId}/standings`)
            if(!response.ok){
                const problem= (await response.json()) as {message:string}
                setErrorMessage(problem.message??"There was an error loading the standings")
                setIsLoading(false)
                return
            }

            const data =(await response.json()) as {standings:StandingRow[]}
            setStandings(data.standings)
            setIsLoading(false)
        }

        void loadStandings()
    },[saveId])


    return (
        <main>
            <h1>
                STANDINGS:
            </h1>
            {errorMessage && <p>{errorMessage}</p>}
            {isLoading ? (<p>competitions are loading</p>):standings.length === 0 ? (<p>There are no standings for you</p>)
            :(
            <StandingsTable standings={standings} />
            )}

         </main>
    )
}
