import { XMLParser } from "fast-xml-parser";
import AdmZip from "adm-zip";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type CorpListItem = {
  corp_code?: string;
  corp_name?: string;
  corp_eng_name?: string;
  stock_code?: string;
  modify_date?: string;
};

type CorpIndexRecord = {
  corpCode: string;
  corpName: string;
  corpNameNormalized: string;
  stockCode: string | null;
};

function normalizeName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[()\-.,]/g, "")
    .replace(/&/g, "and");
}

async function main() {
  const outDir = path.join(process.cwd(), "public", "data");
  const outPath = path.join(outDir, "corp-index.json");

  const xml = await loadCorpXml({ outPath });
  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: false,
    trimValues: true,
  });
  const parsed = parser.parse(xml) as { result?: { list?: CorpListItem[] } };

  const list = parsed?.result?.list ?? [];
  const records: CorpIndexRecord[] = [];

  for (const item of list) {
    const corpCode = (item.corp_code ?? "").trim();
    const corpName = (item.corp_name ?? "").trim();
    if (!corpCode || !corpName) continue;
    const stockCodeRaw = (item.stock_code ?? "").trim();

    records.push({
      corpCode,
      corpName,
      corpNameNormalized: normalizeName(corpName),
      stockCode: stockCodeRaw ? stockCodeRaw : null,
    });
  }

  if (!records.length) {
    // If we reached here with empty data but an index already exists, keep build green.
    // eslint-disable-next-line no-console
    console.log("No corp records parsed. Skipping write.");
    return;
  }

  records.sort((a, b) => a.corpName.localeCompare(b.corpName, "ko"));

  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, JSON.stringify({ version: 1, records }, null, 2), "utf-8");

  // eslint-disable-next-line no-console
  console.log(`Wrote ${records.length} records to ${outPath}`);
}

async function fileExists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function loadCorpXml({ outPath }: { outPath: string }) {
  const inputPath =
    process.env.CORP_XML_PATH ?? "c:\\Users\\KE033\\Downloads\\corp.xml";

  // 1) Prefer local file (dev)
  if (await fileExists(inputPath)) {
    return await readFile(inputPath, "utf-8");
  }

  // 2) If already generated index exists, don't fail build (Vercel-friendly)
  if (await fileExists(outPath)) {
    // eslint-disable-next-line no-console
    console.log(`corp.xml not found; using existing ${outPath}`);
    return "<result></result>"; // caller will parse -> empty list; we will short-circuit below
  }

  // 3) Try downloading from OpenDART (corpCode.xml returns a ZIP containing CORPCODE.xml)
  const apiKey = process.env.OPENDART_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      `corp.xml not found at "${inputPath}" and OPENDART_API_KEY not configured to download corpCode.xml`,
    );
  }

  const url = new URL("https://opendart.fss.or.kr/api/corpCode.xml");
  url.searchParams.set("crtfc_key", apiKey);

  // eslint-disable-next-line no-console
  console.log("Downloading corpCode.zip from OpenDART...");
  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to download corpCode.xml (zip): ${res.status} ${res.statusText}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const zip = new AdmZip(buf);
  const entry =
    zip.getEntry("CORPCODE.xml") ??
    zip.getEntries().find((e) => e.entryName.toLowerCase().endsWith("corpcode.xml"));
  if (!entry) {
    throw new Error("Downloaded ZIP does not contain CORPCODE.xml");
  }

  const xml = zip.readAsText(entry, "utf-8");
  return xml;
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exitCode = 1;
});

