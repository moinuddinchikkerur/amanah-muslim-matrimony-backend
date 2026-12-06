import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  BiodataStatus,
  type Gender,
  type Preference,
  type Profile
} from "@prisma/client";

type ProfileWithPreference = Pick<
  Profile,
  | "id"
  | "profileCode"
  | "gender"
  | "fullName"
  | "age"
  | "height"
  | "city"
  | "nativePlace"
  | "education"
  | "profession"
  | "incomeRange"
  | "maritalStatus"
  | "community"
  | "religiousPractice"
  | "familySummary"
> & {
  preferences: Preference | null;
};

type GeneratedBiodata = {
  filePath: string;
  publicPath: string;
  status: BiodataStatus;
};

function escapeXml(value?: string | null): string {
  return (value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function normalizeFileName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function formatGender(gender: Gender): string {
  return gender === "GROOM" ? "Groom" : "Bride";
}

function valueOrFallback(value?: string | null, fallback = "Available on request"): string {
  return value?.trim() ? value : fallback;
}

function compactList(values: string[]): string {
  return values.length > 0 ? values.join(", ") : "Open";
}

function wrapText(value: string, maxChars: number): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
      continue;
    }

    if (current) {
      lines.push(current);
    }
    current = word;
  }

  if (current) {
    lines.push(current);
  }

  return lines.length > 0 ? lines : [value];
}

function signatureMarkup(x: number, y: number): string {
  return [
    `<text x="${x}" y="${y}" font-size="18" font-style="italic" font-family="Snell Roundhand, Brush Script MT, cursive" fill="#7d6855">Aamanah</text>`,
    `<text x="${x}" y="${y + 18}" font-size="9" letter-spacing="2" font-family="Arial, sans-serif" fill="#a08971">with duas</text>`
  ].join("");
}

function buildKeyValueRows(
  x: number,
  startY: number,
  rowHeight: number,
  labelWidth: number,
  rows: Array<{ label: string; value: string }>
): string {
  return rows
    .map((row, index) => {
      const y = startY + index * rowHeight;
      return [
        `<text x="${x}" y="${y}" font-size="11" letter-spacing="1.8" font-family="Arial, sans-serif" fill="#8c7762">${escapeXml(row.label.toUpperCase())}</text>`,
        `<text x="${x + labelWidth}" y="${y}" font-size="19" font-family="Georgia, serif" fill="#302721">${escapeXml(row.value)}</text>`
      ].join("");
    })
    .join("");
}

function measureWrappedRows(
  rows: Array<{ label: string; value: string }>,
  maxChars: number,
  lineHeight: number,
  rowGap: number
): number {
  let total = 0;
  for (const row of rows) {
    const lines = wrapText(row.value, maxChars).length;
    total += Math.max(1, lines) * lineHeight + rowGap;
  }
  return total;
}

function buildWrappedRows(
  x: number,
  startY: number,
  rows: Array<{ label: string; value: string }>,
  maxChars: number,
  labelWidth: number,
  lineHeight: number,
  rowGap: number
): string {
  let currentY = startY;

  return rows
    .map((row) => {
      const valueLines = wrapText(row.value, maxChars);
      const block = [
        `<text x="${x}" y="${currentY}" font-size="11" letter-spacing="1.8" font-family="Arial, sans-serif" fill="#8c7762">${escapeXml(row.label.toUpperCase())}</text>`
      ];

      valueLines.forEach((line, index) => {
        block.push(
          `<text x="${x + labelWidth}" y="${currentY + index * lineHeight}" font-size="19" font-family="Georgia, serif" fill="#302721">${escapeXml(line)}</text>`
        );
      });

      currentY += Math.max(1, valueLines.length) * lineHeight + rowGap;
      return block.join("");
    })
    .join("");
}

function buildParagraph(
  x: number,
  startY: number,
  lineHeight: number,
  maxChars: number,
  value: string,
  color = "#3d332c",
  fontSize = 19
): string {
  return wrapText(value, maxChars)
    .map(
      (line, index) =>
        `<text x="${x}" y="${startY + index * lineHeight}" font-size="${fontSize}" font-family="Georgia, serif" fill="${color}">${escapeXml(line)}</text>`
    )
    .join("");
}

function buildSvg(profile: ProfileWithPreference): string {
  const preference = profile.preferences;
  const familySummary = valueOrFallback(
    profile.familySummary,
    "Shared respectfully during conversation."
  );
  const preferredAge = preference
    ? `${preference.preferredAgeMin} to ${preference.preferredAgeMax}`
    : "To be discussed";
  const preferredCities = preference ? compactList(preference.preferredCities) : "Open";
  const preferredEducation = preference ? compactList(preference.preferredEducation) : "Open";
  const preferredProfessions = preference
    ? compactList(preference.preferredProfessions)
    : "Open";
  const preferredCommunity = preference
    ? compactList(preference.preferredCommunities)
    : "Open";
  const religiousPreference = preference?.religiousPreference ?? "Open";
  const workingPreference =
    preference?.workingAfterMarriagePreference ?? "To be discussed mutually";
  const relocationPreference =
    preference?.relocationPreference ?? "To be discussed mutually";
  const dealBreakers =
    preference && preference.dealBreakers.length > 0
      ? preference.dealBreakers.join(", ")
      : "None specified";

  const familySummaryLines = wrapText(familySummary, 62);
  const noteText =
    "This biodata is shared for matrimonial consideration. Further details may be discussed mutually through the family.";
  const noteLines = wrapText(noteText, 72);
  const preferenceRows = [
    { label: "Preferred Age", value: preferredAge },
    { label: "Preferred Cities", value: preferredCities },
    { label: "Preferred Education", value: preferredEducation },
    { label: "Preferred Professions", value: preferredProfessions },
    { label: "Preferred Community", value: preferredCommunity },
    { label: "Religious Preference", value: religiousPreference },
    { label: "Working Preference", value: workingPreference },
    { label: "Relocation", value: relocationPreference }
  ];
  const preferenceContentHeight = measureWrappedRows(preferenceRows, 34, 28, 16);
  const preferenceCardHeight = Math.max(320, 56 + preferenceContentHeight);
  const familySectionTop = 924 + preferenceCardHeight + 56;
  const familyCardHeight = 82 + Math.max(1, familySummaryLines.length) * 28;
  const footerTop = familySectionTop + familyCardHeight + 54;
  const cardHeight = Math.max(1540, footerTop + 180);

  const personalRowsLeft = [
    { label: "Profile", value: profile.profileCode },
    { label: "Age", value: String(profile.age) },
    { label: "Height", value: valueOrFallback(profile.height) },
    { label: "City", value: profile.city }
  ];
  const personalRowsRight = [
    { label: "Native Place", value: valueOrFallback(profile.nativePlace) },
    { label: "Education", value: profile.education },
    { label: "Profession", value: profile.profession },
    { label: "Marital Status", value: profile.maritalStatus }
  ];
  const backgroundRows = [
    { label: "Community", value: valueOrFallback(profile.community, "Open") },
    { label: "Religious Practice", value: valueOrFallback(profile.religiousPractice, "Open") },
    { label: "Income Range", value: valueOrFallback(profile.incomeRange) }
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${cardHeight}" viewBox="0 0 900 ${cardHeight}" role="img" aria-label="Biodata for ${escapeXml(profile.fullName)}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fcf8f3" />
      <stop offset="100%" stop-color="#f2eadf" />
    </linearGradient>
    <linearGradient id="hero" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#28473f" />
      <stop offset="100%" stop-color="#17332d" />
    </linearGradient>
    <linearGradient id="panel" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fffdfa" />
      <stop offset="100%" stop-color="#fbf5eb" />
    </linearGradient>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="2" fill="#d8b88d" opacity="0.16" />
    </pattern>
  </defs>
  <rect width="900" height="${cardHeight}" fill="url(#bg)" />
  <rect width="900" height="${cardHeight}" fill="url(#dots)" />
  <rect x="44" y="44" width="812" height="${cardHeight - 88}" rx="36" fill="url(#panel)" stroke="#cfab77" stroke-width="2" />

  <rect x="78" y="78" width="744" height="198" rx="28" fill="url(#hero)" />
  <circle cx="735" cy="146" r="88" fill="#f7efe1" opacity="0.08" />
  <circle cx="784" cy="218" r="52" fill="#f7efe1" opacity="0.08" />
  <text x="96" y="122" font-size="13" letter-spacing="3" font-family="Arial, sans-serif" fill="#d9c8af">BIODATA</text>
  <text x="96" y="182" font-size="46" font-family="Georgia, serif" fill="#fffaf4">${escapeXml(profile.fullName)}</text>
  <rect x="96" y="236" width="128" height="28" rx="14" fill="#f1e0c6" opacity="0.98" />
  <text x="118" y="255" font-size="12" letter-spacing="1.4" font-family="Arial, sans-serif" fill="#6f563f">${escapeXml(profile.profileCode)}</text>

  <text x="84" y="336" font-size="13" letter-spacing="2.3" font-family="Arial, sans-serif" fill="#9a7c57">PERSONAL DETAILS</text>
  <rect x="84" y="356" width="732" height="218" rx="24" fill="#fffdfa" stroke="#ead8bc" />
  ${buildKeyValueRows(110, 402, 44, 118, personalRowsLeft)}
  ${buildKeyValueRows(482, 402, 44, 146, personalRowsRight)}

  <text x="84" y="640" font-size="13" letter-spacing="2.3" font-family="Arial, sans-serif" fill="#9a7c57">BACKGROUND</text>
  <rect x="84" y="660" width="732" height="176" rx="24" fill="#fffdfa" stroke="#ead8bc" />
  ${buildKeyValueRows(110, 706, 46, 168, backgroundRows)}

  <text x="84" y="904" font-size="13" letter-spacing="2.3" font-family="Arial, sans-serif" fill="#9a7c57">PREFERENCES</text>
  <rect x="84" y="924" width="732" height="${preferenceCardHeight}" rx="24" fill="#fffdfa" stroke="#ead8bc" />
  ${buildWrappedRows(110, 970, preferenceRows, 34, 200, 28, 16)}

  <text x="84" y="${familySectionTop}" font-size="13" letter-spacing="2.3" font-family="Arial, sans-serif" fill="#9a7c57">FAMILY NOTE</text>
  <rect x="84" y="${familySectionTop + 20}" width="732" height="${familyCardHeight}" rx="24" fill="#fff9f1" stroke="#e6d2b3" />
  ${buildParagraph(110, familySectionTop + 68, 28, 62, familySummary)}

  <text x="84" y="${footerTop}" font-size="17" font-family="Georgia, serif" fill="#40352d">Deal breakers: ${escapeXml(dealBreakers)}</text>
  <text x="84" y="${footerTop + 40}" font-size="11" letter-spacing="2" font-family="Arial, sans-serif" fill="#9a7c57">NOTE</text>
  ${buildParagraph(84, footerTop + 74, 22, 72, noteText, "#6a5a4d", 16)}
  ${signatureMarkup(694, footerTop + 58)}
</svg>`;
}

export async function generateBiodataImage(
  profile: ProfileWithPreference
): Promise<GeneratedBiodata> {
  const dir = path.resolve(process.cwd(), "generated", "biodata");
  await fs.mkdir(dir, { recursive: true });

  const fileName = `${profile.profileCode}-${normalizeFileName(profile.fullName)}.png`;
  const filePath = path.join(dir, fileName);
  const publicPath = `/profiles/${profile.id}/biodata/image`;
  const svg = buildSvg(profile);
  const png = await sharp(Buffer.from(svg, "utf8"))
    .png({ compressionLevel: 9, quality: 100 })
    .toBuffer();

  await fs.writeFile(filePath, png);

  return {
    filePath,
    publicPath,
    status: BiodataStatus.DRAFTED
  };
}

export function biodataDiskPath(profile: Pick<Profile, "profileCode" | "fullName">): string {
  return path.resolve(
    process.cwd(),
    "generated",
    "biodata",
    `${profile.profileCode}-${normalizeFileName(profile.fullName)}.png`
  );
}
