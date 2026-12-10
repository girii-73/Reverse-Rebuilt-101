"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import {
  deduplicateNames,
  findCaseInsensitiveDuplicates,
  parseParticipantsFile,
  type ParsedParticipants,
} from "@/lib/parseExcel";
import {
  clearSavedTeams,
  generateTeams,
  loadSavedTeams,
  saveTeamsToStorage,
  type GeneratedTeamsRecord,
} from "@/lib/pairTeams";
import { exportTeamsPdf } from "@/lib/exportPdf";
import { BackgroundDecor } from "./BackgroundDecor";
import { ClickSpark } from "./ClickSpark";
import { ConfirmModal } from "./ConfirmModal";
import { DecryptedText } from "./DecryptedText";
import { FooterMarquee } from "./FooterMarquee";
import { Magnet } from "./Magnet";
import { TeamCard } from "./TeamCard";

export function TeamGeneratorApp() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const uploadInputId = useId();

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [parsed, setParsed] = useState<ParsedParticipants | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [teamsRecord, setTeamsRecord] = useState<GeneratedTeamsRecord | null>(
    null
  );
  const [generationId, setGenerationId] = useState(1);
  const [isShuffleModalOpen, setIsShuffleModalOpen] = useState(false);

  useEffect(() => {
    const saved = loadSavedTeams();
    if (saved) {
      startTransition(() => {
        setTeamsRecord(saved);
      });
    }
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    setIsParsing(true);
    setParseError(null);
    setExportError(null);

    const result = await parseParticipantsFile(file);
    setIsParsing(false);

    if (!result.ok) {
      setParsed(null);
      setParseError(result.error);
      return;
    }

    setParsed(result.data);
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handleFile(file);
    // Reset so selecting the exact same file again still triggers onChange.
    e.target.value = "";
  };

  const handleDropZoneDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDropZoneDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDropZoneDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleDropZoneKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFilePicker();
    }
  };

  const handleRemoveDuplicates = () => {
    if (!parsed) return;
    const uniqueNames = deduplicateNames(parsed.names);
    const { duplicates, duplicateTotalCount } =
      findCaseInsensitiveDuplicates(uniqueNames);

    setParsed({
      ...parsed,
      names: uniqueNames,
      duplicates,
      duplicateTotalCount,
    });
  };

  const runTeamGeneration = useCallback(
    (sourceNames: readonly string[], sourceFileName: string | null) => {
      if (sourceNames.length === 0) return;

      const teams = generateTeams(sourceNames);
      const record: GeneratedTeamsRecord = {
        teams,
        participantCount: sourceNames.length,
        generatedAtIso: new Date().toISOString(),
        sourceFileName,
      };

      setTeamsRecord(record);
      setGenerationId((prev) => prev + 1);
      setExportError(null);
      saveTeamsToStorage(record);

      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    },
    []
  );

  const handleGenerateClick = () => {
    if (!parsed || parsed.names.length === 0) return;
    runTeamGeneration(parsed.names, parsed.fileName);
  };

  const handleShuffleAgainRequest = () => {
    if (!teamsRecord) return;
    setIsShuffleModalOpen(true);
  };

  const handleConfirmShuffle = () => {
    setIsShuffleModalOpen(false);
    if (parsed && parsed.names.length > 0) {
      runTeamGeneration(parsed.names, parsed.fileName);
      return;
    }
    if (teamsRecord) {
      const existingNames = teamsRecord.teams.flatMap((t) => t.members);
      runTeamGeneration(existingNames, teamsRecord.sourceFileName);
    }
  };

  const handleClearResults = () => {
    clearSavedTeams();
    setTeamsRecord(null);
    setExportError(null);
  };

  const handleDownloadPdf = async () => {
    if (!teamsRecord || isExporting) return;
    setIsExporting(true);
    setExportError(null);

    try {
      await exportTeamsPdf({
        teams: teamsRecord.teams,
        participantCount: teamsRecord.participantCount,
        generatedAt: new Date(),
      });
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Unable to generate PDF. Please try again."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const duplicateKeys = new Set(parsed?.duplicates.map((d) => d.key) ?? []);

  return (
    <ClickSpark>
      <BackgroundDecor />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16 flex flex-col items-center">
        {/* 1. LOGO */}
        <div className="mb-5 sm:mb-6">
          <div className="neo-card bg-white px-4 py-3 sm:px-5 sm:py-4 -rotate-2 inline-block">
            <Image
              src="/shebuilds_logo.png"
              alt="SheBuilds Chennai Chapter logo"
              width={606}
              height={502}
              priority
              className="h-auto w-32 sm:w-40 md:w-44 select-none"
            />
          </div>
        </div>

        {/* 2. MEETUP NAME */}
        <header className="text-center mb-4 sm:mb-5">
          <h1 className="font-display text-[2.45rem] sm:text-6xl md:text-7xl uppercase tracking-tight leading-[0.95] text-maroon neo-headline-shadow">
            REVERSE REBUILT 101
          </h1>
          <p className="mt-2.5 font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-ink">
            by SheBuilds Chennai Chapter
          </p>
        </header>

        {/* 3. ROUND LINE */}
        <div className="mb-8 sm:mb-10">
          <div className="neo-card-sm bg-teal px-4 sm:px-6 py-2 sm:py-2.5 inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-[2px] border-2 border-ink bg-yellow"
            />
            <DecryptedText
              text="ROUND 2 — REVERSE ENGINEERING"
              className="font-mono text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider text-ink"
            />
          </div>
        </div>

        {/* 4. UPLOAD SECTION */}
        <section
          aria-labelledby="upload-heading"
          className="w-full max-w-3xl"
        >
          <div className="neo-card bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink bg-stem-cream px-4 sm:px-5 py-2.5">
              <h2
                id="upload-heading"
                className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-ink flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>Step 1 — Upload Shortlist Sheet</span>
              </h2>
              <span className="font-mono text-[11px] font-bold uppercase text-muted">
                100% Client-Side
              </span>
            </div>

            <div className="p-4 sm:p-6">
              <input
                ref={fileInputRef}
                id={uploadInputId}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileInputChange}
                className="sr-only"
              />

              {/* Drag and drop zone */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload participants Excel or CSV file. Press Enter or Space to browse."
                onClick={openFilePicker}
                onKeyDown={handleDropZoneKeyDown}
                onDragOver={handleDropZoneDragOver}
                onDragLeave={handleDropZoneDragLeave}
                onDrop={handleDropZoneDrop}
                className={`neo-focus rounded-[8px] border-[3px] border-dashed border-ink p-6 sm:p-8 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? "bg-teal/35"
                    : "bg-cream hover:bg-stem-cream/80"
                }`}
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[8px] border-[3px] border-ink bg-yellow shadow-[4px_4px_0_0_#14100E]">
                  <Upload
                    className="h-6 w-6 text-ink stroke-[2.5]"
                    aria-hidden="true"
                  />
                </div>

                <p className="font-display text-xl sm:text-2xl uppercase tracking-tight text-ink">
                  {isParsing
                    ? "Parsing spreadsheet..."
                    : isDragging
                    ? "Drop spreadsheet to parse"
                    : "Drop Excel or CSV file here"}
                </p>

                <p className="mt-1.5 text-xs sm:text-sm font-medium text-muted">
                  Supports <span className="font-mono font-bold text-ink">.xlsx</span>,{" "}
                  <span className="font-mono font-bold text-ink">.xls</span>, and{" "}
                  <span className="font-mono font-bold text-ink">.csv</span>. Names
                  stay strictly inside your browser.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFilePicker();
                    }}
                    className="neo-btn-sm neo-focus bg-coral text-ink font-mono text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 inline-flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    <span>{parsed ? "Browse Another File" : "Browse File"}</span>
                  </button>
                </div>
              </div>

              {/* Sample download link */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="font-medium text-muted">
                  Need a test sheet?
                </span>
                <a
                  href="/sample-participants.xlsx"
                  download="sample-participants.xlsx"
                  className="neo-focus font-mono text-xs sm:text-sm font-bold text-maroon underline decoration-2 underline-offset-4 hover:text-ink"
                >
                  Download sample Excel (11 participants)
                </a>
              </div>

              {/* Parse Error Alert */}
              {parseError && (
                <div
                  role="alert"
                  className="mt-5 neo-card-sm bg-white overflow-hidden"
                >
                  <div className="flex items-center gap-2 border-b-[3px] border-ink bg-tomato px-3.5 py-2 text-white font-mono text-xs font-bold uppercase tracking-wider">
                    <XCircle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Could Not Parse File</span>
                  </div>
                  <p className="p-3.5 text-sm font-semibold text-ink">
                    {parseError}
                  </p>
                </div>
              )}

              {/* Parsed File Preview */}
              {parsed && (
                <div className="mt-5 pt-5 border-t-[3px] border-ink space-y-4">
                  {/* Metadata chips */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="neo-chip bg-white px-3 py-1.5 font-mono text-xs font-bold text-ink inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-4 h-4 text-maroon stroke-[2.5]"
                        aria-hidden="true"
                      />
                      <span>{parsed.fileName}</span>
                    </span>

                    <span className="neo-chip bg-teal px-3 py-1.5 font-mono text-xs font-bold uppercase text-ink inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                      <span>
                        {parsed.names.length}{" "}
                        {parsed.names.length === 1
                          ? "Participant"
                          : "Participants"}
                      </span>
                    </span>

                    <span className="neo-chip bg-stem-cream px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-ink">
                      {parsed.detectedHeader
                        ? `Col: "${parsed.detectedHeader}"`
                        : `Sheet "${parsed.sheetName}"`}
                    </span>
                  </div>

                  {/* Case-insensitive duplicate warning */}
                  {parsed.duplicates.length > 0 && (
                    <div
                      role="status"
                      className="neo-card-sm bg-yellow p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle
                          className="w-5 h-5 shrink-0 mt-0.5 text-ink stroke-[2.5]"
                          aria-hidden="true"
                        />
                        <div className="text-xs sm:text-sm text-ink">
                          <p className="font-mono font-bold uppercase">
                            Duplicate names detected ({parsed.duplicateTotalCount}{" "}
                            extra)
                          </p>
                          <p className="mt-0.5 font-medium">
                            {parsed.duplicates
                              .map((d) => `${d.canonical} (×${d.count})`)
                              .join(", ")}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveDuplicates}
                        className="neo-btn-sm neo-focus shrink-0 bg-white text-ink font-mono text-xs font-bold uppercase px-3.5 py-2"
                      >
                        Remove duplicates
                      </button>
                    </div>
                  )}

                  {/* Participant names chip preview */}
                  <div>
                    <p className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-muted">
                      Parsed Names Preview
                    </p>
                    <ul
                      aria-label="Parsed participant names"
                      className="max-h-56 overflow-y-auto rounded-[8px] border-[3px] border-ink bg-cream p-3 flex flex-wrap gap-2"
                    >
                      {parsed.names.map((name, idx) => {
                        const isDup = duplicateKeys.has(name.toLowerCase());
                        return (
                          <li
                            key={`${idx}-${name}`}
                            className={`neo-chip px-2.5 py-1 text-xs sm:text-sm font-semibold text-ink inline-flex items-center gap-1.5 ${
                              isDup ? "bg-yellow" : "bg-white"
                            }`}
                          >
                            <span className="font-mono text-[11px] font-bold text-muted">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span>{name}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. GENERATE BUTTON & RESULTS SECTION */}
        {parsed && parsed.names.length > 0 && (
          <div className="mt-8 flex justify-center">
            <Magnet>
              <button
                type="button"
                onClick={handleGenerateClick}
                className="neo-btn neo-focus bg-coral text-ink font-display text-xl sm:text-2xl uppercase tracking-wide px-8 py-3.5 sm:px-10 sm:py-4 inline-flex items-center gap-3"
              >
                <Sparkles className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
                <span>GENERATE TEAMS</span>
              </button>
            </Magnet>
          </div>
        )}

        {teamsRecord && teamsRecord.teams.length > 0 && (
          <section
            ref={resultsRef}
            aria-labelledby="results-summary-heading"
            aria-live="polite"
            className="mt-10 w-full"
          >
            {/* Summary & Actions Header */}
            <div className="neo-card bg-white p-4 sm:p-5 mb-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-maroon mb-1">
                  Round 2 Pairings Ready
                </p>
                <h2
                  id="results-summary-heading"
                  className="font-display text-2xl sm:text-3xl uppercase tracking-tight text-ink"
                >
                  {teamsRecord.participantCount}{" "}
                  {teamsRecord.participantCount === 1
                    ? "participant"
                    : "participants"}{" "}
                  → {teamsRecord.teams.length}{" "}
                  {teamsRecord.teams.length === 1 ? "team" : "teams"}
                </h2>
                {teamsRecord.teams.some((t) => t.isSolo) && (
                  <p className="mt-1 font-mono text-xs font-bold text-muted">
                    Odd count: final team assigned as SOLO (max 2 per team).
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleShuffleAgainRequest}
                  className="neo-btn-sm neo-focus bg-yellow text-ink font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2.5 inline-flex items-center gap-2"
                >
                  <Shuffle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>SHUFFLE AGAIN</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isExporting}
                  className="neo-btn-sm neo-focus bg-teal text-ink font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2.5 inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>{isExporting ? "EXPORTING..." : "DOWNLOAD PDF"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearResults}
                  className="neo-btn-sm neo-focus bg-white text-ink font-mono text-xs sm:text-sm font-bold uppercase px-3.5 py-2.5 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {exportError && (
              <div
                role="alert"
                className="mb-6 neo-card-sm bg-white overflow-hidden"
              >
                <div className="flex items-center gap-2 border-b-[3px] border-ink bg-tomato px-3.5 py-2 text-white font-mono text-xs font-bold uppercase">
                  <XCircle className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>PDF Export Error</span>
                </div>
                <p className="p-3.5 text-sm font-semibold text-ink">
                  {exportError}
                </p>
              </div>
            )}

            {/* Team Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {teamsRecord.teams.map((team, idx) => (
                <TeamCard
                  key={`${generationId}-${team.teamNumber}`}
                  team={team}
                  index={idx}
                  generationId={generationId}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* 6. FOOTER MARQUEE */}
      <FooterMarquee />

      <ConfirmModal
        isOpen={isShuffleModalOpen}
        teamCount={teamsRecord?.teams.length ?? 0}
        onCancel={() => setIsShuffleModalOpen(false)}
        onConfirm={handleConfirmShuffle}
      />
    </ClickSpark>
  );
}
