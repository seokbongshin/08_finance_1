import { NextResponse } from "next/server";

export const runtime = "nodejs";

function hasValue(v: string | undefined) {
  return typeof v === "string" && v.trim().length > 0;
}

function parseAmount(v: string | null | undefined) {
  if (!v) return null;
  const cleaned = v.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

type DartMajorAccountRow = {
  rcept_no: string;
  bsns_year: string;
  stock_code: string;
  reprt_code: string;
  account_nm: string;
  fs_div: "OFS" | "CFS" | string;
  fs_nm: string;
  sj_div: "BS" | "IS" | string;
  sj_nm: string;
  thstrm_nm: string;
  thstrm_dt: string;
  thstrm_amount: string;
  thstrm_add_amount?: string;
  frmtrm_nm: string;
  frmtrm_dt: string;
  frmtrm_amount: string;
  frmtrm_add_amount?: string;
  bfefrmtrm_nm?: string;
  bfefrmtrm_dt?: string;
  bfefrmtrm_amount?: string;
  ord?: string;
  currency?: string;
};

type DartApiResponse = {
  status: string;
  message: string;
  list?: DartMajorAccountRow[];
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const corpCode = (url.searchParams.get("corp_code") ?? "").trim();
  const bsnsYear = (url.searchParams.get("bsns_year") ?? "").trim();
  const reprtCode = (url.searchParams.get("reprt_code") ?? "").trim();

  if (!corpCode || !bsnsYear || !reprtCode) {
    return NextResponse.json(
      {
        ok: false,
        error: "Missing required params: corp_code, bsns_year, reprt_code",
      },
      { status: 400 },
    );
  }

  const apiKey = process.env.OPENDART_API_KEY;
  if (!hasValue(apiKey)) {
    return NextResponse.json(
      {
        ok: false,
        error: "OPENDART_API_KEY is not configured",
      },
      { status: 503 },
    );
  }

  const dartUrl = new URL("https://opendart.fss.or.kr/api/fnlttSinglAcnt.json");
  dartUrl.searchParams.set("crtfc_key", apiKey!.trim());
  dartUrl.searchParams.set("corp_code", corpCode);
  dartUrl.searchParams.set("bsns_year", bsnsYear);
  dartUrl.searchParams.set("reprt_code", reprtCode);

  const res = await fetch(dartUrl.toString(), { cache: "no-store" });
  const json = (await res.json()) as DartApiResponse;

  if (json.status !== "000") {
    return NextResponse.json(
      {
        ok: false,
        dartStatus: json.status,
        dartMessage: json.message,
      },
      { status: 502 },
    );
  }

  const rows = json.list ?? [];

  // Normalize into a structure that's easy to chart: by fs_div (CFS/OFS) and account_nm.
  const byFsDiv: Record<
    string,
    {
      currency: string | null;
      rows: Array<
        DartMajorAccountRow & {
          thstrmAmountNumber: number | null;
          thstrmAddAmountNumber: number | null;
          frmtrmAmountNumber: number | null;
          frmtrmAddAmountNumber: number | null;
          bfefrmtrmAmountNumber: number | null;
        }
      >;
    }
  > = {};

  for (const r of rows) {
    const key = r.fs_div || "UNKNOWN";
    if (!byFsDiv[key]) byFsDiv[key] = { currency: null, rows: [] };
    if (!byFsDiv[key].currency && r.currency) byFsDiv[key].currency = r.currency;

    byFsDiv[key].rows.push({
      ...r,
      thstrmAmountNumber: parseAmount(r.thstrm_amount),
      thstrmAddAmountNumber: parseAmount(r.thstrm_add_amount),
      frmtrmAmountNumber: parseAmount(r.frmtrm_amount),
      frmtrmAddAmountNumber: parseAmount(r.frmtrm_add_amount),
      bfefrmtrmAmountNumber: parseAmount(r.bfefrmtrm_amount),
    });
  }

  return NextResponse.json({
    ok: true,
    corpCode,
    bsnsYear,
    reprtCode,
    byFsDiv,
  });
}

