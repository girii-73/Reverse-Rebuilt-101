import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Team } from "./pairTeams";

interface CachedAssets {
  regularFontBase64: string;
  boldFontBase64: string;
  logoDataUrl: string;
  logoWidth: number;
  logoHeight: number;
}

let cachedAssetsPromise: Promise<CachedAssets> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

async function fetchAsBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load local asset "${url}" (${res.status}).`);
  }
  const buffer = await res.arrayBuffer();
  return arrayBufferToBase64(buffer);
}

async function loadLogoAsset(): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const res = await fetch("/shebuilds_logo.png");
  if (!res.ok) {
    throw new Error(`Failed to load logo asset (${res.status}).`);
  }
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not convert logo to data URL."));
      }
    };
    reader.onerror = () => reject(new Error("Failed reading logo blob."));
    reader.readAsDataURL(blob);
  });

  const dims = await new Promise<{ width: number; height: number }>(
    (resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 606,
          height: img.naturalHeight || 502,
        });
      img.onerror = () => resolve({ width: 606, height: 502 });
      img.src = dataUrl;
    }
  );

  return { dataUrl, ...dims };
}

async function getAssets(): Promise<CachedAssets> {
  if (!cachedAssetsPromise) {
    cachedAssetsPromise = Promise.all([
      fetchAsBase64("/fonts/DejaVuSans.ttf"),
      fetchAsBase64("/fonts/DejaVuSans-Bold.ttf"),
      loadLogoAsset(),
    ])
      .then(([regularFontBase64, boldFontBase64, logo]) => ({
        regularFontBase64,
        boldFontBase64,
        logoDataUrl: logo.dataUrl,
        logoWidth: logo.width,
        logoHeight: logo.height,
      }))
      .catch((err) => {
        cachedAssetsPromise = null;
        throw err;
      });
  }
  return cachedAssetsPromise;
}

function formatKolkataTimestamp(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} IST`;
}

export async function exportTeamsPdf(options: {
  teams: readonly Team[];
  participantCount: number;
  generatedAt?: Date;
}): Promise<void> {
  const { teams, participantCount, generatedAt = new Date() } = options;
  if (teams.length === 0) {
    throw new Error("No generated teams available to export.");
  }

  const assets = await getAssets();

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  doc.addFileToVFS("DejaVuSans.ttf", assets.regularFontBase64);
  doc.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
  doc.addFileToVFS("DejaVuSans-Bold.ttf", assets.boldFontBase64);
  doc.addFont("DejaVuSans-Bold.ttf", "DejaVuSans", "bold");
  doc.setFont("DejaVuSans", "normal");

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  // Brand + site palette RGB tuples
  const INK: [number, number, number] = [20, 16, 14]; // #14100E
  const CREAM: [number, number, number] = [248, 240, 224]; // #F8F0E0
  const STEM_CREAM: [number, number, number] = [246, 228, 200]; // #F6E4C8
  const CORAL: [number, number, number] = [240, 120, 100]; // #F07864
  const MAROON: [number, number, number] = [139, 39, 43]; // #8B272B
  const TEAL: [number, number, number] = [80, 200, 200]; // #50C8C8
  const MUTED: [number, number, number] = [104, 99, 92]; // #68635C
  const WHITE: [number, number, number] = [255, 255, 255];

  // Page 1 header card (neobrutalist hard shadow + thick border)
  const headerX = marginX;
  const headerY = 12;
  const headerH = 38;

  // Hard offset shadow
  doc.setFillColor(...INK);
  doc.rect(headerX + 1.6, headerY + 1.6, contentWidth, headerH, "F");

  // Header card background & border
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.8);
  doc.rect(headerX, headerY, contentWidth, headerH, "FD");

  // Left logo sticker frame inside header card
  const stickerPad = 3.5;
  const stickerH = headerH - stickerPad * 2;
  const logoAspect = assets.logoWidth / assets.logoHeight;
  const stickerW = Math.min(40, stickerH * logoAspect + 4);
  const stickerX = headerX + 4.5;
  const stickerY = headerY + stickerPad;

  doc.setFillColor(...INK);
  doc.rect(stickerX + 1, stickerY + 1, stickerW, stickerH, "F");
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.6);
  doc.rect(stickerX, stickerY, stickerW, stickerH, "FD");

  const maxImgW = stickerW - 3;
  const maxImgH = stickerH - 3;
  let drawW = maxImgW;
  let drawH = drawW / logoAspect;
  if (drawH > maxImgH) {
    drawH = maxImgH;
    drawW = drawH * logoAspect;
  }
  const imgX = stickerX + (stickerW - drawW) / 2;
  const imgY = stickerY + (stickerH - drawH) / 2;
  doc.addImage(assets.logoDataUrl, "PNG", imgX, imgY, drawW, drawH);

  // Header text block to the right of logo
  const textX = stickerX + stickerW + 6;
  doc.setFont("DejaVuSans", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...MAROON);
  doc.text("REVERSE REBUILT 101", textX, headerY + 11);

  // Round badge pill
  const roundLabel = "ROUND 2 — REVERSE ENGINEERING";
  doc.setFont("DejaVuSans", "bold");
  doc.setFontSize(8.5);
  const badgeW = doc.getTextWidth(roundLabel) + 6;
  const badgeY = headerY + 14.2;
  doc.setFillColor(...TEAL);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.5);
  doc.rect(textX, badgeY, badgeW, 6.2, "FD");
  doc.setTextColor(...INK);
  doc.text(roundLabel, textX + 3, badgeY + 4.4);

  // Chapter line
  doc.setFont("DejaVuSans", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text("SheBuilds Chennai Chapter", textX, headerY + 26.5);

  // Generated date/time & summary line
  const timestampStr = formatKolkataTimestamp(generatedAt);
  const summaryText = `Generated: ${timestampStr}  |  ${participantCount} ${
    participantCount === 1 ? "participant" : "participants"
  } → ${teams.length} ${teams.length === 1 ? "team" : "teams"}`;
  doc.setFont("DejaVuSans", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...MUTED);
  doc.text(summaryText, textX, headerY + 32.8);

  // Table rows: Team | Member 1 | Member 2
  const rows = teams.map((team) => [
    team.isSolo ? `${team.name} (SOLO)` : team.name,
    team.members[0] ?? "—",
    team.members[1] ?? "—",
  ]);

  autoTable(doc, {
    startY: headerY + headerH + 7,
    margin: { left: marginX, right: marginX, top: 20, bottom: 18 },
    head: [["Team", "Member 1", "Member 2"]],
    body: rows,
    theme: "grid",
    showHead: "everyPage",
    tableLineColor: INK,
    tableLineWidth: 0.85,
    styles: {
      font: "DejaVuSans",
      fontStyle: "normal",
      fontSize: 9.8,
      textColor: INK,
      lineColor: INK,
      lineWidth: 0.55,
      cellPadding: { top: 3.3, right: 3.5, bottom: 3.3, left: 3.5 },
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      font: "DejaVuSans",
      fontStyle: "bold",
      fontSize: 10.2,
      fillColor: CORAL,
      textColor: INK,
      lineColor: INK,
      lineWidth: 0.7,
      cellPadding: { top: 3.8, right: 3.5, bottom: 3.8, left: 3.5 },
    },
    bodyStyles: {
      fillColor: CREAM,
      textColor: INK,
    },
    alternateRowStyles: {
      fillColor: STEM_CREAM,
    },
    columnStyles: {
      0: { cellWidth: 40, fontStyle: "bold" },
      1: { cellWidth: 71 },
      2: { cellWidth: 71 },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 2) {
        const rawText = String(data.cell.raw ?? "");
        if (rawText === "—") {
          data.cell.styles.textColor = MUTED;
          data.cell.styles.fontStyle = "bold";
        }
      }
    },
  });

  // Add running continuation header (pages 2+) and footer page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);

    if (pageNum > 1) {
      doc.setFont("DejaVuSans", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...MAROON);
      doc.text("REVERSE REBUILT 101  —  ROUND 2 TEAMS", marginX, 11.5);
      doc.setFont("DejaVuSans", "normal");
      doc.setTextColor(...MUTED);
      doc.text("SheBuilds Chennai Chapter", pageWidth - marginX, 11.5, {
        align: "right",
      });
      doc.setDrawColor(...INK);
      doc.setLineWidth(0.5);
      doc.line(marginX, 13.8, pageWidth - marginX, 13.8);
    }

    const footerLineY = pageHeight - 13;
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.5);
    doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);

    doc.setFont("DejaVuSans", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      "Reverse Rebuilt 101  •  SheBuilds Chennai Chapter  •  Pure Random Pairing",
      marginX,
      pageHeight - 8.2
    );

    doc.setFont("DejaVuSans", "bold");
    doc.setTextColor(...INK);
    doc.text(
      `Page ${pageNum} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8.2,
      { align: "right" }
    );
  }

  doc.save("reverse-rebuilt-101-teams.pdf");
}
