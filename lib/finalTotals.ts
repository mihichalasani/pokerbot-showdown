// The final's running totals: each team's wins and summed places after every CHECKPOINT_GAMES games.
// Stored instead of every game's place, so the final stays small in Redis (about 40 KB for 16 teams
// and 20,000 games, not 0.8 MB). The leaderboard counts up through these checkpoints, and the last
// one gives the final standings. Pure: used by the projector laptop, the server and /screen.

/** How often a running total is kept. 20,000 games gives 200 steps for the leaderboard to count through. */
export const CHECKPOINT_GAMES = 100;

export interface Checkpoint {
  games: number;      // games played so far
  wins: number[];     // wins[team], so far
  placeSum: number[]; // placeSum[team]: sum of finishing places so far (lower is better)
}

export interface TotalStanding {
  index: number;
  name: string;
  wins: number;
  avgFinish: number;
}

/** Running totals from places[team][game]. The last checkpoint always covers every game. */
export function checkpointsFrom(places: number[][]): Checkpoint[] {
  const games = places[0]?.length ?? 0;
  const wins = places.map(() => 0);
  const placeSum = places.map(() => 0);
  const checkpoints: Checkpoint[] = [];
  for (let game = 0; game < games; game++) {
    places.forEach((teamPlaces, team) => {
      placeSum[team] += teamPlaces[game];
      if (teamPlaces[game] === 1) wins[team] += 1;
    });
    const played = game + 1;
    if (played % CHECKPOINT_GAMES === 0 || played === games) {
      checkpoints.push({ games: played, wins: [...wins], placeSum: [...placeSum] });
    }
  }
  return checkpoints;
}

/** The latest checkpoint at or before `revealed` games, or null before the first one. */
export function checkpointAt(checkpoints: Checkpoint[], revealed: number): Checkpoint | null {
  let latest: Checkpoint | null = null;
  for (const checkpoint of checkpoints) {
    if (checkpoint.games > revealed) break;
    latest = checkpoint;
  }
  return latest;
}

/** Most wins first, ties to the better (lower) average finish: the same order as the final's scoring. */
export function standingsFromTotals(teams: { name: string }[], checkpoint: Checkpoint | null): TotalStanding[] {
  return teams
    .map((team, index) => ({
      index,
      name: team.name,
      wins: checkpoint?.wins[index] ?? 0,
      avgFinish: checkpoint && checkpoint.games > 0 ? checkpoint.placeSum[index] / checkpoint.games : 0,
    }))
    .sort((a, b) => b.wins - a.wins || a.avgFinish - b.avgFinish);
}

/** Checks an uploaded list: in order, every team counted, ending at `games`. */
export function validCheckpoints(value: unknown, teams: number, games: number): value is Checkpoint[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  let previous = 0;
  for (const checkpoint of value as Checkpoint[]) {
    const ok = checkpoint && Number.isInteger(checkpoint.games) && checkpoint.games > previous &&
      Array.isArray(checkpoint.wins) && checkpoint.wins.length === teams && checkpoint.wins.every(Number.isFinite) &&
      Array.isArray(checkpoint.placeSum) && checkpoint.placeSum.length === teams && checkpoint.placeSum.every(Number.isFinite);
    if (!ok) return false;
    previous = checkpoint.games;
  }
  return previous === games;
}
