import * as XLSX from "xlsx";

export interface DuplicateGroup {
  key: string;
  canonical: string;
  count: number;
  variants: string[];
}

export interface ParsedParticipants {
  fileName: string;
  sheetName: string;
  extractionMode: "header-column" | "row-major";
  detectedHeader: string | null;
  names: string[];
  duplicates: DuplicateGroup[];
  duplicateTotalCount: number;
}

export type ParseExcelResult =
  | { ok: true; data: ParsedParticipants }
  | { ok: false; error: string };

const ALLOWED_EXTENSIONS = new Set([".xlsx", ".xls", ".csv"]);

const HEADER_WORD_RE = /(?:^|[^a-z])(participants?|names?)(?:[^a-z]|$)/i;
const HEADER_SUBSTRING_RE = /name|participant/i;
const NON_PERSON_HEADER_RE =
  /(?:college|school|university|institute|company|organization|organisation|team|track|project|mentor|city|chapter|parent|guardian)/i;
const NUMERIC_ONLY_RE = /^[+-]?\d+(?:[.,]\d+)?$/;

function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  if (dot === -1) return "";
  return fileName.slice(dot).toLowerCase();
}

export function normalizeCellText(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().replace(/\s+/g, " ");
}

function isPurelyNumeric(value: string): boolean {
  return NUMERIC_ONLY_RE.test(value);
}

function scoreHeaderCandidate(cell: string): number {
  const trimmed = cell.trim();
  if (!trimmed || isPurelyNumeric(trimmed)) return 0;

  let score = 0;
  if (/^(?:participant(?:'?s)?\s*name|full\s*name|student\s*name|attendee\s*name|name|participants?)$/i.test(trimmed)) {
    score = 100;
  } else if (HEADER_WORD_RE.test(trimmed)) {
    score = 70;
  } else if (HEADER_SUBSTRING_RE.test(trimmed)) {
    score = 35;
  }

  if (score > 0 && NON_PERSON_HEADER_RE.test(trimmed)) {
    score = Math.max(10, score - 55);
  }
  return score;
}

function findHeaderColumn(rows: string[][]): {
  rowIndex: number;
  colIndex: number;
  headerLabel: string;
} | null {
  const maxHeaderScanRows = Math.min(rows.length, 5);
  let bestMatch: {
    rowIndex: number;
    colIndex: number;
    headerLabel: string;
    score: number;
  } | null = null;

  for (let r = 0; r < maxHeaderScanRows; r++) {
    const row = rows[r];
    let rowBest: { colIndex: number; headerLabel: string; score: number } | null =
      null;

    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      const score = scoreHeaderCandidate(cell);
      if (score <= 0) continue;

      // Avoid misclassifying a single-cell sheet containing a name like "Nameera"
      const hasRowsBelow = rows.slice(r + 1).some((below) => Boolean(below[c]));
      const looksExplicitHeader = score >= 70;
      if (!hasRowsBelow && !looksExplicitHeader) continue;

      if (!rowBest || score > rowBest.score) {
        rowBest = { colIndex: c, headerLabel: cell, score };
      }
    }

    if (rowBest) {
      bestMatch = {
        rowIndex: r,
        colIndex: rowBest.colIndex,
        headerLabel: rowBest.headerLabel,
        score: rowBest.score,
      };
      break;
    }
  }

  if (!bestMatch) return null;
  return {
    rowIndex: bestMatch.rowIndex,
    colIndex: bestMatch.colIndex,
    headerLabel: bestMatch.headerLabel,
  };
}

export function findCaseInsensitiveDuplicates(names: string[]): {
  duplicates: DuplicateGroup[];
  duplicateTotalCount: number;
} {
  const groups = new Map<string, DuplicateGroup>();

  for (const name of names) {
    const key = name.toLowerCase();
    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      if (!existing.variants.includes(name)) {
        existing.variants.push(name);
      }
    } else {
      groups.set(key, {
        key,
        canonical: name,
        count: 1,
        variants: [name],
      });
    }
  }

  const duplicates = Array.from(groups.values()).filter((g) => g.count > 1);
  const duplicateTotalCount = duplicates.reduce(
    (sum, g) => sum + (g.count - 1),
    0
  );

  return { duplicates, duplicateTotalCount };
}

export function deduplicateNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const name of names) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }

  return result;
}

function decodeCsvBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder("utf-16le").decode(buffer).replace(/^\uFEFF/, "");
    }
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder("utf-16be").decode(buffer).replace(/^\uFEFF/, "");
    }
  }

  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(buffer)
      .replace(/^\uFEFF/, "");
  } catch {
    return new TextDecoder("windows-1252")
      .decode(buffer)
      .replace(/^\uFEFF/, "");
  }
}

export async function parseParticipantsFile(
  file: File
): Promise<ParseExcelResult> {
  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Unsupported file type "${ext || "unknown"}". Please upload a .xlsx, .xls, or .csv file.`,
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: `"${file.name}" is empty (0 bytes). Please upload a valid spreadsheet with participant names.`,
    };
  }

  let workbook: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    if (ext === ".csv") {
      const text = decodeCsvBuffer(buffer);
      workbook = XLSX.read(text, { type: "string" });
    } else {
      workbook = XLSX.read(buffer, { type: "array" });
    }
  } catch {
    return {
      ok: false,
      error: `Could not read "${file.name}". Make sure it is a valid, unencrypted .xlsx, .xls, or .csv spreadsheet.`,
    };
  }

  if (!workbook.SheetNames.length) {
    return {
      ok: false,
      error: `"${file.name}" contains no sheets.`,
    };
  }

  let targetSheetName: string | null = null;
  let normalizedRows: string[][] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      defval: "",
    });

    const cleanedRows = rawRows
      .map((row) =>
        Array.isArray(row) ? row.map((cell) => normalizeCellText(cell)) : []
      )
      .filter((row) => row.some((cell) => cell.length > 0));

    if (cleanedRows.length > 0) {
      targetSheetName = sheetName;
      normalizedRows = cleanedRows;
      break;
    }
  }

  if (!targetSheetName || normalizedRows.length === 0) {
    return {
      ok: false,
      error: `"${file.name}" has no non-empty sheets or cells.`,
    };
  }

  const header = findHeaderColumn(normalizedRows);
  const extractedNames: string[] = [];
  let extractionMode: "header-column" | "row-major" = "row-major";
  let detectedHeader: string | null = null;

  if (header) {
    extractionMode = "header-column";
    detectedHeader = header.headerLabel;
    for (let r = header.rowIndex + 1; r < normalizedRows.length; r++) {
      const value = normalizedRows[r]?.[header.colIndex] ?? "";
      if (!value || isPurelyNumeric(value)) continue;
      extractedNames.push(value);
    }
  } else {
    for (const row of normalizedRows) {
      for (const cell of row) {
        if (!cell || isPurelyNumeric(cell)) continue;
        extractedNames.push(cell);
      }
    }
  }

  if (extractedNames.length < 1) {
    return {
      ok: false,
      error: detectedHeader
        ? `Found header "${detectedHeader}" in sheet "${targetSheetName}", but no participant names below it.`
        : `No valid participant names found in "${file.name}" (empty or numeric-only cells were ignored).`,
    };
  }

  const { duplicates, duplicateTotalCount } =
    findCaseInsensitiveDuplicates(extractedNames);

  return {
    ok: true,
    data: {
      fileName: file.name,
      sheetName: targetSheetName,
      extractionMode,
      detectedHeader,
      names: extractedNames,
      duplicates,
      duplicateTotalCount,
    },
  };
}
