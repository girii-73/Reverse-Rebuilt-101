# Reverse Rebuilt 101 — Team Generator (SheBuilds Chennai Chapter)

Client-side Round 2 team pairing and PDF export tool built for the **SheBuilds Chennai Chapter** meetup **Reverse Rebuilt 101**.

## Features
- **100% Browser-Only Privacy:** No backend, database, or external API calls — participant spreadsheets never leave the organizer's browser.
- **Forgiving Sheet Parsing:** Supports `.xlsx`, `.xls`, and `.csv` via SheetJS (`xlsx`), automatically finding `name` / `participant` columns or scanning row-major cells, ignoring numeric serials (`S.No`) and blank cells, and detecting case-insensitive duplicates.
- **Unbiased Cryptographic Pairing:** Uses rejection-sampled Fisher–Yates shuffle backed by `crypto.getRandomValues` to form pairs (`Team 1`, `Team 2`, ...), assigning any odd remaining participant a `SOLO` tag.
- **Neobrutalist PDF Export:** Exports an A4 portrait `reverse-rebuilt-101-teams.pdf` using `jspdf` + `jspdf-autotable` with embedded Unicode-safe `DejaVuSans` fonts, logo header, `Asia/Kolkata` timestamp, repeated table headers, and page numbers.
- **Local Persistence:** Stores the latest generated teams in `localStorage` with an in-page re-shuffle confirmation modal and a `Clear` control.

## Project Structure
- `app/` — Next.js App Router layout, global neobrutalist tokens, and main page.
- `components/` — UI components and React Bits-inspired motion wrappers (`DecryptedText`, `ClickSpark`, `Magnet`, `FooterMarquee`, `TeamCard`, `ConfirmModal`).
- `lib/parseExcel.ts` — Spreadsheet validation, column/row-major extraction, and duplicate detection.
- `lib/pairTeams.ts` — Cryptographic Fisher–Yates pairing and `localStorage` persistence.
- `lib/exportPdf.ts` — Client-side A4 PDF generation with base64 logo and Unicode fonts.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). A 11-participant sample workbook is available at `/sample-participants.xlsx`.
