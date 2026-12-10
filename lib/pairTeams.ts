export interface Team {
  teamNumber: number;
  name: string;
  members: string[];
  manualFlags: boolean[];
  isSolo: boolean;
}

export interface ParticipantEntry {
  name: string;
  isManual: boolean;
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

export function normalizeParticipantName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Enforces the hard max-2-members rule, drops empty teams, and renumbers sequentially (Team 1..N).
 */
export function normalizeTeams(
  rawTeams: ReadonlyArray<{
    members: readonly string[];
    manualFlags?: readonly boolean[];
  }>
): Team[] {
  const nonEmpty = rawTeams.filter((team) => team.members.length > 0);

  return nonEmpty.map((team, idx) => {
    if (team.members.length > 2) {
      throw new Error(
        `Team capacity violation: a team cannot exceed 2 members (got ${team.members.length}).`
      );
    }
    const members = [...team.members];
    const manualFlags = members.map((_, mIdx) =>
      Boolean(team.manualFlags?.[mIdx])
    );
    const teamNumber = idx + 1;

    return {
      teamNumber,
      name: `Team ${teamNumber}`,
      members,
      manualFlags,
      isSolo: members.length === 1,
    };
  });
}

export function countTeamParticipants(teams: readonly Team[]): number {
  return teams.reduce((sum, team) => sum + team.members.length, 0);
}

export function flattenTeamEntries(teams: readonly Team[]): ParticipantEntry[] {
  const entries: ParticipantEntry[] = [];
  for (const team of teams) {
    team.members.forEach((name, idx) => {
      entries.push({
        name,
        isManual: Boolean(team.manualFlags?.[idx]),
      });
    });
  }
  return entries;
}

/**
 * Randomly pair participants into teams of max 2.
 * If odd, the last team has 1 member with isSolo: true (never a team of 3).
 */
export function generateTeams(
  participants: readonly (string | ParticipantEntry)[]
): Team[] {
  if (participants.length === 0) return [];

  const entries: ParticipantEntry[] = participants.map((p) =>
    typeof p === "string" ? { name: p, isManual: false } : p
  );
  const shuffled = fisherYatesShuffle(entries);
  const rawTeams: Array<{ members: string[]; manualFlags: boolean[] }> = [];

  for (let i = 0; i < shuffled.length; i += 2) {
    const pair = shuffled.slice(i, i + 2);
    rawTeams.push({
      members: pair.map((p) => p.name),
      manualFlags: pair.map((p) => p.isManual),
    });
  }

  return normalizeTeams(rawTeams);
}

/**
 * Moves a participant to another team that has open capacity (< 2 members).
 * Enforces the hard max-2 rule and drops/renumbers empty teams.
 */
export function moveParticipantToTeam(
  teams: readonly Team[],
  fromTeamIdx: number,
  fromMemberIdx: number,
  targetTeamIdx: number
): Team[] {
  if (fromTeamIdx === targetTeamIdx) return [...teams];

  const sourceTeam = teams[fromTeamIdx];
  const targetTeam = teams[targetTeamIdx];
  if (!sourceTeam || !targetTeam) return [...teams];
  if (fromMemberIdx < 0 || fromMemberIdx >= sourceTeam.members.length) {
    return [...teams];
  }
  if (targetTeam.members.length >= 2) {
    throw new Error(
      `Cannot move into ${targetTeam.name}: team already has 2 members.`
    );
  }

  const movingName = sourceTeam.members[fromMemberIdx];
  const movingManual = Boolean(sourceTeam.manualFlags?.[fromMemberIdx]);

  const draft = teams.map((team, tIdx) => {
    if (tIdx === fromTeamIdx) {
      return {
        members: team.members.filter((_, mIdx) => mIdx !== fromMemberIdx),
        manualFlags: team.manualFlags.filter((_, mIdx) => mIdx !== fromMemberIdx),
      };
    }
    if (tIdx === targetTeamIdx) {
      return {
        members: [...team.members, movingName],
        manualFlags: [...team.manualFlags, movingManual],
      };
    }
    return {
      members: [...team.members],
      manualFlags: [...team.manualFlags],
    };
  });

  return normalizeTeams(draft);
}

/**
 * Moves a participant out of their current team into a brand-new solo team.
 * Drops and renumbers teams sequentially if the source team becomes empty.
 */
export function moveParticipantToNewTeam(
  teams: readonly Team[],
  fromTeamIdx: number,
  fromMemberIdx: number
): Team[] {
  const sourceTeam = teams[fromTeamIdx];
  if (!sourceTeam) return [...teams];
  if (fromMemberIdx < 0 || fromMemberIdx >= sourceTeam.members.length) {
    return [...teams];
  }

  const movingName = sourceTeam.members[fromMemberIdx];
  const movingManual = Boolean(sourceTeam.manualFlags?.[fromMemberIdx]);

  const draft = teams.map((team, tIdx) => {
    if (tIdx === fromTeamIdx) {
      return {
        members: team.members.filter((_, mIdx) => mIdx !== fromMemberIdx),
        manualFlags: team.manualFlags.filter((_, mIdx) => mIdx !== fromMemberIdx),
      };
    }
    return {
      members: [...team.members],
      manualFlags: [...team.manualFlags],
    };
  });

  draft.push({
    members: [movingName],
    manualFlags: [movingManual],
  });

  return normalizeTeams(draft);
}

/**
 * Swaps two participants between two different teams.
 */
export function swapParticipants(
  teams: readonly Team[],
  teamAIdx: number,
  memberAIdx: number,
  teamBIdx: number,
  memberBIdx: number
): Team[] {
  if (teamAIdx === teamBIdx) return [...teams];
  const teamA = teams[teamAIdx];
  const teamB = teams[teamBIdx];
  if (!teamA || !teamB) return [...teams];
  if (
    memberAIdx < 0 ||
    memberAIdx >= teamA.members.length ||
    memberBIdx < 0 ||
    memberBIdx >= teamB.members.length
  ) {
    return [...teams];
  }

  const nameA = teamA.members[memberAIdx];
  const manualA = Boolean(teamA.manualFlags?.[memberAIdx]);
  const nameB = teamB.members[memberBIdx];
  const manualB = Boolean(teamB.manualFlags?.[memberBIdx]);

  const draft = teams.map((team, tIdx) => {
    const members = [...team.members];
    const manualFlags = [...team.manualFlags];

    if (tIdx === teamAIdx) {
      members[memberAIdx] = nameB;
      manualFlags[memberAIdx] = manualB;
    } else if (tIdx === teamBIdx) {
      members[memberBIdx] = nameA;
      manualFlags[memberBIdx] = manualA;
    }

    return { members, manualFlags };
  });

  return normalizeTeams(draft);
}

/**
 * Adds a manually entered participant to either an open team (<2 members) or a new team.
 * Enforces the hard max-2-members rule.
 */
export function addParticipantToTeams(
  teams: readonly Team[],
  rawName: string,
  targetTeamIdxOrNew: number | "new"
): Team[] {
  const name = normalizeParticipantName(rawName);
  if (!name) return [...teams];

  if (targetTeamIdxOrNew === "new") {
    const draft = teams.map((team) => ({
      members: [...team.members],
      manualFlags: [...team.manualFlags],
    }));
    draft.push({ members: [name], manualFlags: [true] });
    return normalizeTeams(draft);
  }

  const targetTeam = teams[targetTeamIdxOrNew];
  if (!targetTeam || targetTeam.members.length >= 2) {
    throw new Error(
      `Cannot place "${name}" in Team ${targetTeamIdxOrNew + 1}: team already has 2 members.`
    );
  }

  const draft = teams.map((team, tIdx) => {
    if (tIdx === targetTeamIdxOrNew) {
      return {
        members: [...team.members, name],
        manualFlags: [...team.manualFlags, true],
      };
    }
    return {
      members: [...team.members],
      manualFlags: [...team.manualFlags],
    };
  });

  return normalizeTeams(draft);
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
    const validRaw = parsed.teams.filter(
      (t): t is Team =>
        Boolean(t) &&
        typeof t.teamNumber === "number" &&
        typeof t.name === "string" &&
        Array.isArray(t.members) &&
        t.members.length >= 1 &&
        t.members.length <= 2 &&
        typeof t.isSolo === "boolean"
    );
    if (validRaw.length === 0) return null;

    const validTeams = normalizeTeams(validRaw);
    return {
      teams: validTeams,
      participantCount: countTeamParticipants(validTeams),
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
