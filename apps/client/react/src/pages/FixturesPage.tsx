import type { Fixture, FixtureWithResult, SaveFixturesResponse } from "@league/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router";

export function FixturePage() {
  const [fixture, setFixture] = useState<FixtureWithResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { saveId } = useParams<{ saveId: string }>();

  useEffect(() => {
    async function loadFixtures() {
      if (!saveId) return;
      try {
        const response = await fetch(`/api/saves/${saveId}/fixtures`,{method:"GET"});

        if (!response.ok) {
          const problem = (await response.json()) as { message: string };
          setErrorMessage(
            problem.message ?? "There was an error loading the fixtures",
          );
        }

        const data = (await response.json()) as SaveFixturesResponse
        setFixture(data.fixtures);
      } catch (err) {
        if (err instanceof Error) {
          console.error(err.message);
        } else {
          console.log(err);
        }
      } finally {
        setIsLoading(false);
      }
    }



    void loadFixtures();
  }, [saveId]);

  return (
    <main>
      <h1>Fixtures</h1>
      <h2>fixtures for this Save</h2>

      {errorMessage && <p>{errorMessage}</p>}

      {isLoading ? (
        <p> youn fixtures are loading ... </p>
      ) : fixture.length == 0 ? (
        <p>there are no fixtures for this save</p>
      ) : (
        <ul>
            {fixture.map((fixture)=>(
                <li key={fixture.fixtureId}>
                    <span> Home Team - {fixture.homeTeamName} Away team -{fixture.awayTeamName}
                        Match day-{fixture.matchDay}
                    </span>
                    <span></span>
                </li>
            ))}
        </ul>
      )}
    </main>
  );
}


