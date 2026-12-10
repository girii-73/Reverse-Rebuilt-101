export interface Team {
  teamNumber: number;
  name: string;
  members: string[];
  isSolo: boolean;
}

export interface GeneratedTeamsRecord {
  teams: Team[];
  participantCount: number;
  generatedAtIso: string;
  sourceFileName: string | null;
}

const STORAGE_KEY = "reverse-rebuilt-101:latest-teams:v1";

/**
 * Unbiased random integer in [0, maxExclusive) using rejection sampling over crypto.getRandomValues.
 */
function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let value: number;

  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);

  return value % maxExclusive;
}

/**
 * Unbiased Fisher-Yates shuffle backed by Web Crypto API.
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

/**
 * Randomly pair participants into teams of max 2.
 * If odd, the last team has 1 member with isSolo: true (never a team of 3).
 */
export function generateTeams(participants: readonly string[]): Team[] {
  if (participants.length === 0) return [];

  const shuffled = fisherYatesShuffle(participants);
  const teams: Team[] = [];

  for (let i = 0; i < shuffled.length; i += 2) {
    const pair = shuffled.slice(i, i + 2);
    const teamNumber = teams.length + 1;
    teams.push({
      teamNumber,
      name: `Team ${teamNumber}`,
      members: pair,
      isSolo: pair.length === 1,
    });
  }

  return teams;
}

export function loadSavedTeams(): GeneratedTeamsRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GeneratedTeamsRecord>;
    if (!parsed || !Array.isArray(parsed.teams) || parsed.teams.length === 0) {
      return null;
    }
    const validTeams = parsed.teams.filter(
      (t): t is Team =>
        Boolean(t) &&
        typeof t.teamNumber === "number" &&
        typeof t.name === "string" &&
        Array.isArray(t.members) &&
        t.members.length >= 1 &&
        t.members.length <= 2 &&
        typeof t.isSolo === "boolean"
    );
    if (validTeams.length === 0) return null;
    return {
      teams: validTeams,
      participantCount:
        typeof parsed.participantCount === "number"
          ? parsed.participantCount
          : validTeams.reduce((sum, t) => sum + t.members.length, 0),
      generatedAtIso:
        typeof parsed.generatedAtIso === "string"
          ? parsed.generatedAtIso
          : new Date().toISOString(),
      sourceFileName:
        typeof parsed.sourceFileName === "string" ? parsed.sourceFileName : null,
    };
  } catch {
    return null;
  }
}

export function saveTeamsToStorage(record: GeneratedTeamsRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota or private browsing errors cleanly.
  }
}

export function clearSavedTeams(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
