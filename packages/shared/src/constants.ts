export const DEFAULT_POINTS_WIN = 3;
export const DEFAULT_POINTS_LOSS = 0;
export const DEFAULT_POINTS_DRAW = 1;
export const RESULT_SOURCES = ["user", "simulated"] as const;
export type ResultSource = (typeof RESULT_SOURCES)[number];

export const TIEBREAKERS = [
  "total_goal_difference",
  "goals_scored",
  "head_to_head_points",
  "head_to_head_goal_diff",
] as const;
export type Tiebreaker = (typeof TIEBREAKERS)[number];

export const SAVE_STATUS = ["lobby", "active", "archived"];
export type save_status = (typeof SAVE_STATUS)[number];

export const MODES = ["career", "sandbox"];
export type modes = (typeof MODES)[number];

export const MEMBER_STATUS = ["active", "removed"];
export type member_status = (typeof MEMBER_STATUS)[number];

export const INVITE_CODE_LENGTH: number = 8;
export const INVITE_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export const alphabet = new Set(INVITE_CODE_ALPHABET);

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const TEAMS_PER_LEAGUE_MIN = 2;
export const TEAMS_PER_LEAGUE_MAX = 36;

export type TeamSeed = {
  name: string;
  league: string;
  attackRat: number;
  defenseRat: number;
  midfieldRat: number;
};
//preset teams data
// Ratings fitted offline from historical goals (see apps/server/db/ratings/fit_ratings.py).
// Source: football-data.co.uk domestic CSVs 2324,2425,2526,2627; openfootball UCL/UEL/UECL 2023-24,2024-25 (+2025-26 UCL).
// Fit date: 2026-12-09. Model: per-pyramid penalised Poisson (18mo half-life, sigma=0.4) + European league shifts.
// League shifts c_L: {'Premier League': 0.176, 'La Liga': -0.035, 'Bundesliga': -0.033, 'Serie A': -0.049, 'Ligue 1': 0.055, 'Liga Portugal Betclic': -0.199}. Anchor 75 = mean over 114 clubs, scale 30/log-unit.
// Frozen simEngine constants (tuned held-out 2025-26): {'BASE_HOME_XG': 1.4865, 'BASE_AWAY_XG': 1.1774, 'GAMMA': 0.4477, 'K_MIDFIELD': 0.4487, 'RATING_SCALE': 30.0, 'XG_MIN': 0.15, 'XG_MAX': 4.5, 'note': 'tuned on held-out 2025-26, user-frozen 2026-12-12'}.
export const PRESET_TEAM: TeamSeed[] = [
  // Premier League
  { name: "Arsenal", league: "Premier League", attackRat: 89, defenseRat: 96, midfieldRat: 94 },
  { name: "Aston Villa", league: "Premier League", attackRat: 85, defenseRat: 80, midfieldRat: 82 },
  { name: "Bournemouth", league: "Premier League", attackRat: 83, defenseRat: 81, midfieldRat: 84 },
  { name: "Brentford", league: "Premier League", attackRat: 86, defenseRat: 82, midfieldRat: 80 },
  {
    name: "Brighton & Hove Albion",
    league: "Premier League",
    attackRat: 85,
    defenseRat: 84,
    midfieldRat: 87,
  },
  { name: "Chelsea", league: "Premier League", attackRat: 88, defenseRat: 80, midfieldRat: 86 },
  {
    name: "Coventry City",
    league: "Premier League",
    attackRat: 81,
    defenseRat: 75,
    midfieldRat: 74,
  },
  {
    name: "Crystal Palace",
    league: "Premier League",
    attackRat: 79,
    defenseRat: 77,
    midfieldRat: 78,
  },
  { name: "Everton", league: "Premier League", attackRat: 76, defenseRat: 83, midfieldRat: 78 },
  { name: "Fulham", league: "Premier League", attackRat: 79, defenseRat: 81, midfieldRat: 82 },
  { name: "Hull City", league: "Premier League", attackRat: 74, defenseRat: 76, midfieldRat: 68 },
  {
    name: "Ipswich Town",
    league: "Premier League",
    attackRat: 80,
    defenseRat: 73,
    midfieldRat: 74,
  },
  {
    name: "Leeds United",
    league: "Premier League",
    attackRat: 82,
    defenseRat: 85,
    midfieldRat: 84,
  },
  { name: "Liverpool", league: "Premier League", attackRat: 90, defenseRat: 84, midfieldRat: 90 },
  {
    name: "Manchester City",
    league: "Premier League",
    attackRat: 92,
    defenseRat: 89,
    midfieldRat: 94,
  },
  {
    name: "Manchester United",
    league: "Premier League",
    attackRat: 84,
    defenseRat: 78,
    midfieldRat: 84,
  },
  {
    name: "Newcastle United",
    league: "Premier League",
    attackRat: 86,
    defenseRat: 80,
    midfieldRat: 82,
  },
  {
    name: "Nottingham Forest",
    league: "Premier League",
    attackRat: 79,
    defenseRat: 82,
    midfieldRat: 81,
  },
  { name: "Sunderland", league: "Premier League", attackRat: 71, defenseRat: 81, midfieldRat: 74 },
  {
    name: "Tottenham Hotspur",
    league: "Premier League",
    attackRat: 82,
    defenseRat: 79,
    midfieldRat: 82,
  },
  // La Liga
  { name: "Athletic Club", league: "La Liga", attackRat: 75, defenseRat: 79, midfieldRat: 81 },
  { name: "Atlético de Madrid", league: "La Liga", attackRat: 83, defenseRat: 80, midfieldRat: 81 },
  { name: "CA Osasuna", league: "La Liga", attackRat: 70, defenseRat: 73, midfieldRat: 72 },
  { name: "Celta Vigo", league: "La Liga", attackRat: 73, defenseRat: 75, midfieldRat: 73 },
  { name: "Deportivo Alavés", league: "La Liga", attackRat: 70, defenseRat: 75, midfieldRat: 74 },
  { name: "Elche CF", league: "La Liga", attackRat: 70, defenseRat: 72, midfieldRat: 72 },
  { name: "FC Barcelona", league: "La Liga", attackRat: 95, defenseRat: 81, midfieldRat: 92 },
  { name: "Getafe CF", league: "La Liga", attackRat: 60, defenseRat: 78, midfieldRat: 71 },
  { name: "Levante UD", league: "La Liga", attackRat: 72, defenseRat: 70, midfieldRat: 70 },
  { name: "Málaga CF", league: "La Liga", attackRat: 70, defenseRat: 66, midfieldRat: 67 },
  { name: "Racing Santander", league: "La Liga", attackRat: 78, defenseRat: 63, midfieldRat: 69 },
  { name: "Rayo Vallecano", league: "La Liga", attackRat: 67, defenseRat: 75, midfieldRat: 75 },
  { name: "RC Deportivo", league: "La Liga", attackRat: 71, defenseRat: 71, midfieldRat: 69 },
  { name: "RCD Espanyol", league: "La Liga", attackRat: 68, defenseRat: 75, midfieldRat: 71 },
  { name: "Real Betis", league: "La Liga", attackRat: 78, defenseRat: 75, midfieldRat: 78 },
  { name: "Real Madrid", league: "La Liga", attackRat: 87, defenseRat: 85, midfieldRat: 87 },
  { name: "Real Sociedad", league: "La Liga", attackRat: 75, defenseRat: 71, midfieldRat: 74 },
  { name: "Sevilla FC", league: "La Liga", attackRat: 74, defenseRat: 71, midfieldRat: 76 },
  { name: "Valencia CF", league: "La Liga", attackRat: 69, defenseRat: 74, midfieldRat: 72 },
  { name: "Villarreal CF", league: "La Liga", attackRat: 82, defenseRat: 75, midfieldRat: 77 },
  // Bundesliga
  { name: "Bayern Munich", league: "Bundesliga", attackRat: 95, defenseRat: 81, midfieldRat: 92 },
  {
    name: "Borussia Dortmund",
    league: "Bundesliga",
    attackRat: 81,
    defenseRat: 81,
    midfieldRat: 81,
  },
  { name: "RB Leipzig", league: "Bundesliga", attackRat: 83, defenseRat: 74, midfieldRat: 80 },
  { name: "VfB Stuttgart", league: "Bundesliga", attackRat: 82, defenseRat: 73, midfieldRat: 79 },
  { name: "TSG Hoffenheim", league: "Bundesliga", attackRat: 77, defenseRat: 68, midfieldRat: 74 },
  {
    name: "Bayer Leverkusen",
    league: "Bundesliga",
    attackRat: 85,
    defenseRat: 77,
    midfieldRat: 84,
  },
  { name: "SC Freiburg", league: "Bundesliga", attackRat: 75, defenseRat: 72, midfieldRat: 74 },
  {
    name: "Eintracht Frankfurt",
    league: "Bundesliga",
    attackRat: 79,
    defenseRat: 69,
    midfieldRat: 75,
  },
  { name: "FC Augsburg", league: "Bundesliga", attackRat: 74, defenseRat: 70, midfieldRat: 73 },
  { name: "Mainz 05", league: "Bundesliga", attackRat: 74, defenseRat: 72, midfieldRat: 74 },
  { name: "Union Berlin", league: "Bundesliga", attackRat: 66, defenseRat: 68, midfieldRat: 70 },
  {
    name: "Borussia Mönchengladbach",
    league: "Bundesliga",
    attackRat: 73,
    defenseRat: 67,
    midfieldRat: 70,
  },
  { name: "Hamburger SV", league: "Bundesliga", attackRat: 73, defenseRat: 70, midfieldRat: 71 },
  { name: "1. FC Köln", league: "Bundesliga", attackRat: 69, defenseRat: 70, midfieldRat: 73 },
  { name: "Werder Bremen", league: "Bundesliga", attackRat: 73, defenseRat: 70, midfieldRat: 73 },
  { name: "Schalke 04", league: "Bundesliga", attackRat: 66, defenseRat: 69, midfieldRat: 70 },
  { name: "SV Elversberg", league: "Bundesliga", attackRat: 75, defenseRat: 68, midfieldRat: 71 },
  { name: "SC Paderborn", league: "Bundesliga", attackRat: 72, defenseRat: 70, midfieldRat: 72 },
  // Serie A
  { name: "Atalanta", league: "Serie A", attackRat: 81, defenseRat: 77, midfieldRat: 80 },
  { name: "Bologna", league: "Serie A", attackRat: 75, defenseRat: 78, midfieldRat: 80 },
  { name: "Cagliari", league: "Serie A", attackRat: 67, defenseRat: 71, midfieldRat: 70 },
  { name: "Como", league: "Serie A", attackRat: 78, defenseRat: 81, midfieldRat: 83 },
  { name: "Fiorentina", league: "Serie A", attackRat: 75, defenseRat: 72, midfieldRat: 77 },
  { name: "Frosinone", league: "Serie A", attackRat: 76, defenseRat: 70, midfieldRat: 73 },
  { name: "Genoa", league: "Serie A", attackRat: 69, defenseRat: 74, midfieldRat: 72 },
  { name: "Inter", league: "Serie A", attackRat: 91, defenseRat: 81, midfieldRat: 89 },
  { name: "Juventus", league: "Serie A", attackRat: 79, defenseRat: 83, midfieldRat: 84 },
  { name: "Lazio", league: "Serie A", attackRat: 77, defenseRat: 79, midfieldRat: 78 },
  { name: "Lecce", league: "Serie A", attackRat: 61, defenseRat: 71, midfieldRat: 69 },
  { name: "Milan", league: "Serie A", attackRat: 81, defenseRat: 79, midfieldRat: 81 },
  { name: "Monza", league: "Serie A", attackRat: 70, defenseRat: 69, midfieldRat: 70 },
  { name: "Napoli", league: "Serie A", attackRat: 77, defenseRat: 82, midfieldRat: 83 },
  { name: "Parma", league: "Serie A", attackRat: 65, defenseRat: 73, midfieldRat: 69 },
  { name: "Roma", league: "Serie A", attackRat: 83, defenseRat: 83, midfieldRat: 84 },
  { name: "Sassuolo", league: "Serie A", attackRat: 74, defenseRat: 68, midfieldRat: 70 },
  { name: "Torino", league: "Serie A", attackRat: 70, defenseRat: 72, midfieldRat: 71 },
  { name: "Udinese", league: "Serie A", attackRat: 69, defenseRat: 71, midfieldRat: 72 },
  { name: "Venezia", league: "Serie A", attackRat: 72, defenseRat: 72, midfieldRat: 74 },
  // Ligue 1
  { name: "AJ Auxerre", league: "Ligue 1", attackRat: 75, defenseRat: 74, midfieldRat: 73 },
  { name: "Angers SCO", league: "Ligue 1", attackRat: 67, defenseRat: 71, midfieldRat: 67 },
  { name: "AS Monaco", league: "Ligue 1", attackRat: 85, defenseRat: 77, midfieldRat: 80 },
  { name: "ESTAC Troyes", league: "Ligue 1", attackRat: 72, defenseRat: 73, midfieldRat: 72 },
  { name: "Le Havre AC", league: "Ligue 1", attackRat: 69, defenseRat: 72, midfieldRat: 71 },
  { name: "Le Mans FC", league: "Ligue 1", attackRat: 75, defenseRat: 76, midfieldRat: 74 },
  { name: "FC Lorient", league: "Ligue 1", attackRat: 77, defenseRat: 77, midfieldRat: 75 },
  { name: "LOSC Lille", league: "Ligue 1", attackRat: 78, defenseRat: 85, midfieldRat: 82 },
  { name: "OGC Nice", league: "Ligue 1", attackRat: 78, defenseRat: 77, midfieldRat: 76 },
  { name: "Olympique Lyonnais", league: "Ligue 1", attackRat: 82, defenseRat: 79, midfieldRat: 78 },
  {
    name: "Olympique de Marseille",
    league: "Ligue 1",
    attackRat: 87,
    defenseRat: 77,
    midfieldRat: 82,
  },
  { name: "Paris FC", league: "Ligue 1", attackRat: 76, defenseRat: 78, midfieldRat: 77 },
  {
    name: "Paris Saint-Germain",
    league: "Ligue 1",
    attackRat: 92,
    defenseRat: 86,
    midfieldRat: 92,
  },
  { name: "RC Lens", league: "Ligue 1", attackRat: 82, defenseRat: 81, midfieldRat: 83 },
  { name: "Stade Brestois", league: "Ligue 1", attackRat: 80, defenseRat: 75, midfieldRat: 77 },
  { name: "Stade Rennais", league: "Ligue 1", attackRat: 85, defenseRat: 72, midfieldRat: 79 },
  { name: "RC Strasbourg", league: "Ligue 1", attackRat: 81, defenseRat: 74, midfieldRat: 76 },
  { name: "Toulouse FC", league: "Ligue 1", attackRat: 77, defenseRat: 77, midfieldRat: 77 },
  // Liga Portugal Betclic
  {
    name: "Académico de Viseu",
    league: "Liga Portugal Betclic",
    attackRat: 66,
    defenseRat: 66,
    midfieldRat: 64,
  },
  {
    name: "Alverca",
    league: "Liga Portugal Betclic",
    attackRat: 64,
    defenseRat: 64,
    midfieldRat: 65,
  },
  {
    name: "Arouca",
    league: "Liga Portugal Betclic",
    attackRat: 66,
    defenseRat: 63,
    midfieldRat: 67,
  },
  {
    name: "Benfica",
    league: "Liga Portugal Betclic",
    attackRat: 83,
    defenseRat: 78,
    midfieldRat: 86,
  },
  {
    name: "Braga",
    league: "Liga Portugal Betclic",
    attackRat: 73,
    defenseRat: 71,
    midfieldRat: 77,
  },
  {
    name: "Casa Pia",
    league: "Liga Portugal Betclic",
    attackRat: 58,
    defenseRat: 62,
    midfieldRat: 61,
  },
  {
    name: "Estoril Praia",
    league: "Liga Portugal Betclic",
    attackRat: 66,
    defenseRat: 59,
    midfieldRat: 66,
  },
  {
    name: "Estrela da Amadora",
    league: "Liga Portugal Betclic",
    attackRat: 60,
    defenseRat: 61,
    midfieldRat: 63,
  },
  {
    name: "Famalicão",
    league: "Liga Portugal Betclic",
    attackRat: 65,
    defenseRat: 71,
    midfieldRat: 70,
  },
  {
    name: "Gil Vicente",
    league: "Liga Portugal Betclic",
    attackRat: 63,
    defenseRat: 69,
    midfieldRat: 70,
  },
  {
    name: "Marítimo",
    league: "Liga Portugal Betclic",
    attackRat: 62,
    defenseRat: 55,
    midfieldRat: 63,
  },
  {
    name: "Moreirense",
    league: "Liga Portugal Betclic",
    attackRat: 62,
    defenseRat: 64,
    midfieldRat: 63,
  },
  {
    name: "Nacional",
    league: "Liga Portugal Betclic",
    attackRat: 59,
    defenseRat: 63,
    midfieldRat: 64,
  },
  {
    name: "Porto",
    league: "Liga Portugal Betclic",
    attackRat: 77,
    defenseRat: 83,
    midfieldRat: 83,
  },
  {
    name: "Rio Ave",
    league: "Liga Portugal Betclic",
    attackRat: 60,
    defenseRat: 60,
    midfieldRat: 60,
  },
  {
    name: "Santa Clara",
    league: "Liga Portugal Betclic",
    attackRat: 62,
    defenseRat: 73,
    midfieldRat: 72,
  },
  {
    name: "Sporting CP",
    league: "Liga Portugal Betclic",
    attackRat: 84,
    defenseRat: 76,
    midfieldRat: 85,
  },
  {
    name: "Vitória de Guimarães",
    league: "Liga Portugal Betclic",
    attackRat: 64,
    defenseRat: 68,
    midfieldRat: 74,
  },
];

export type CompetitionSeed = {
  name: string;
  avatar: string;
};

export const PRESET_COMPETITION: CompetitionSeed[] = [
  { name: "Premier League", avatar: "" },
  { name: "La Liga", avatar: "" },
  { name: "Bundesliga", avatar: "" },
  { name: "Serie A", avatar: "" },
  { name: "Ligue 1", avatar: "" },
  { name: "Liga Portugal Betclic", avatar: "" },
];
