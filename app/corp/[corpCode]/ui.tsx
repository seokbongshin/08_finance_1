"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useMemo, useState } from "react";

type NormalizedRow = {
  account_nm: string;
  sj_div: string;
  sj_nm: string;
  fs_div: string;
  fs_nm: string;
  currency?: string;
  thstrm_dt: string;
  thstrm_nm: string;
  thstrmAmountNumber: number | null;
  thstrmAddAmountNumber: number | null;
  frmtrmAmountNumber: number | null;
  frmtrmAddAmountNumber: number | null;
};

type MajorAccountsResponse = {
  ok: true;
  corpCode: string;
  bsnsYear: string;
  reprtCode: string;
  byFsDiv: Record<string, { currency: string | null; rows: NormalizedRow[] }>;
};

type ErrorResponse = {
  ok: false;
  error?: string;
  dartStatus?: string;
  dartMessage?: string;
};

const reprtCodes = [
  { value: "11011", label: "사업보고서(11011)" },
  { value: "11013", label: "1분기(11013)" },
  { value: "11012", label: "반기(11012)" },
  { value: "11014", label: "3분기(11014)" },
];

function formatWon(v: number | null) {
  if (v === null) return "-";
  const abs = Math.abs(v);
  if (abs >= 1e12) return `${(v / 1e12).toFixed(1)}조`;
  if (abs >= 1e8) return `${(v / 1e8).toFixed(1)}억`;
  return v.toLocaleString();
}

function pickAccounts(rows: NormalizedRow[]) {
  const targets = [
    "매출액",
    "영업이익",
    "당기순이익",
    "자산총계",
    "부채총계",
    "자본총계",
  ];
  const byName = new Map<string, NormalizedRow>();
  for (const r of rows) {
    if (!r.account_nm) continue;
    if (targets.includes(r.account_nm) && !byName.has(r.account_nm)) byName.set(r.account_nm, r);
  }
  return targets.filter((t) => byName.has(t)).map((t) => byName.get(t)!);
}

export default function CorpDashboardClient({ corpCode }: { corpCode: string }) {
  const yearNow = new Date().getFullYear();
  const [bsnsYear, setBsnsYear] = useState(String(yearNow - 1));
  const [reprtCode, setReprtCode] = useState("11011");
  const [fsDiv, setFsDiv] = useState<string>("CFS");
  const [data, setData] = useState<MajorAccountsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [analysisErr, setAnalysisErr] = useState<string | null>(null);
  const [tone, setTone] = useState<"beginner" | "investor" | "risk">("beginner");

  const fetchData = async () => {
    setLoading(true);
    setErr(null);
    setData(null);
    setAnalysisText(null);
    setAnalysisErr(null);
    try {
      const url = new URL("/api/dart/major-accounts", window.location.origin);
      url.searchParams.set("corp_code", corpCode);
      url.searchParams.set("bsns_year", bsnsYear);
      url.searchParams.set("reprt_code", reprtCode);
      const res = await fetch(url.toString(), { cache: "no-store" });
      const json = (await res.json()) as MajorAccountsResponse | ErrorResponse;
      if (!json.ok) {
        const fallback = `${json.dartStatus ?? ""} ${json.dartMessage ?? ""}`.trim();
        const msg = json.error ?? (fallback || "요청 실패");
        setErr(msg);
        return;
      }
      setData(json);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    if (!data) return;
    const block = data.byFsDiv[fsDiv] ?? data.byFsDiv[Object.keys(data.byFsDiv)[0]];
    const picked = block ? pickAccounts(block.rows) : [];
    if (!picked.length) return;

    setAnalysisLoading(true);
    setAnalysisErr(null);
    setAnalysisText(null);
    try {
      const facts = picked.map((r) => ({
        name: r.account_nm,
        value: r.thstrmAmountNumber,
        prevValue: r.frmtrmAmountNumber,
        unit: block?.currency ?? undefined,
      }));

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          corpCode: data.corpCode,
          bsnsYear: data.bsnsYear,
          reprtCode: data.reprtCode,
          fsDiv,
          tone,
          facts,
        }),
      });
      const raw = await res.text();
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;

      if (!parsed || typeof parsed !== "object") {
        setAnalysisErr("AI 분석 응답을 해석할 수 없습니다.");
        return;
      }

      const json = parsed as { ok: boolean; text?: string; error?: string; details?: string };
      if (!json.ok) {
        setAnalysisErr(json.error || json.details || "AI 분석 실패");
        return;
      }
      setAnalysisText(json.text ?? "");
    } catch (e) {
      setAnalysisErr(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setAnalysisLoading(false);
    }
  };

  const fsOptions = useMemo(() => {
    if (!data) return [{ value: "CFS", label: "연결(CFS)" }, { value: "OFS", label: "별도(OFS)" }];
    const keys = Object.keys(data.byFsDiv);
    const opts = keys.map((k) => ({ value: k, label: k === "CFS" ? "연결(CFS)" : k === "OFS" ? "별도(OFS)" : k }));
    return opts.length ? opts : [{ value: "CFS", label: "연결(CFS)" }];
  }, [data]);

  const chartRows = useMemo(() => {
    if (!data) return null;
    const block = data.byFsDiv[fsDiv] ?? data.byFsDiv[Object.keys(data.byFsDiv)[0]];
    if (!block) return null;
    const picked = pickAccounts(block.rows);
    if (!picked.length) return null;

    return picked.map((r) => ({
      name: r.account_nm,
      thstrm: r.thstrmAmountNumber,
      thstrmAdd: r.thstrmAddAmountNumber,
      frmtrm: r.frmtrmAmountNumber,
    }));
  }, [data, fsDiv]);

  return (
    <div className="grid gap-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-semibold">조회 조건</div>
            <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              필수 파라미터: corp_code / bsns_year / reprt_code
            </div>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "불러오는 중…" : "불러오기"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">사업연도</div>
            <input
              value={bsnsYear}
              onChange={(e) => setBsnsYear(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              placeholder="예: 2024"
              inputMode="numeric"
            />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">보고서 코드</div>
            <select
              value={reprtCode}
              onChange={(e) => setReprtCode(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {reprtCodes.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">연결/별도</div>
            <select
              value={fsDiv}
              onChange={(e) => setFsDiv(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {fsOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {err && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
            {err}
          </div>
        )}

        {!err && !data && (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            “불러오기”를 눌러 실제 OpenDART 데이터를 조회하세요. (키가 없으면 설정/가이드에서 안내됩니다)
          </div>
        )}
      </div>

      {data && (
        <div className="grid gap-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-sm font-semibold">주요 계정(당기)</div>
            <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              일부 대표 계정(매출/이익/자산/부채/자본)만 우선 시각화합니다.
            </div>

            {chartRows ? (
              <div className="mt-5 grid gap-6 lg:grid-cols-2">
                <div className="h-72">
                  <div className="mb-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">당기 금액</div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartRows}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                      <YAxis tickFormatter={(v) => formatWon(typeof v === "number" ? v : null)} width={80} />
                      <Tooltip formatter={(v) => formatWon(typeof v === "number" ? v : null)} />
                      <Legend />
                      <Bar dataKey="thstrm" name="당기" fill="#0f172a" />
                      <Bar dataKey="frmtrm" name="전기" fill="#64748b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-72">
                  <div className="mb-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">당기 누적 금액(제공 시)</div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartRows}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                      <YAxis tickFormatter={(v) => formatWon(typeof v === "number" ? v : null)} width={80} />
                      <Tooltip formatter={(v) => formatWon(typeof v === "number" ? v : null)} />
                      <Legend />
                      <Line type="monotone" dataKey="thstrmAdd" name="당기 누적" stroke="#0f172a" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                이 조건에서 대표 계정 데이터를 찾지 못했습니다. 다른 사업연도/보고서 코드를 시도해 보세요.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-sm font-semibold">AI 쉬운 해설</div>
                <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  Gemini로 주요 계정을 쉬운 말로 요약합니다. (키 미설정이면 동작하지 않습니다)
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as "beginner" | "investor" | "risk")}
                  className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="beginner">초보자용</option>
                  <option value="investor">투자 관점</option>
                  <option value="risk">리스크 관점</option>
                </select>
                <button
                  onClick={runAnalysis}
                  disabled={analysisLoading}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  {analysisLoading ? "분석 중…" : "AI 해설 생성"}
                </button>
              </div>
            </div>

            {analysisErr && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                {analysisErr}
              </div>
            )}

            {analysisText ? (
              <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-50">
                {analysisText}
              </pre>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                “AI 해설 생성”을 누르면 현재 선택된 대표 계정(매출/이익/자산/부채/자본)을 기반으로 해설이 생성됩니다.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

