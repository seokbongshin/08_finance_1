"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type CorpIndexRecord = {
  corpCode: string;
  corpName: string;
  corpNameNormalized: string;
  stockCode: string | null;
};

type CorpIndex = {
  version: number;
  records: CorpIndexRecord[];
};

function normalizeQuery(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[()\-.,]/g, "")
    .replace(/&/g, "and");
}

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [index, setIndex] = useState<CorpIndex | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        setLoadError(null);
        const res = await fetch("/data/corp-index.json", { cache: "force-cache" });
        if (!res.ok) throw new Error(`Failed to load corp index (${res.status})`);
        const json = (await res.json()) as CorpIndex;
        if (!cancelled) setIndex(json);
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const results = useMemo(() => {
    if (!index) return [];
    const q = normalizeQuery(query);
    if (!q) return [];

    // 빠른 부분일치 검색(정규화된 corpName 기준). 대용량 최적화가 필요하면 MiniSearch 인덱스로 교체 가능.
    const matches: CorpIndexRecord[] = [];
    for (const r of index.records) {
      if (r.corpNameNormalized.includes(q) || r.corpName.includes(query.trim())) {
        matches.push(r);
        if (matches.length >= 50) break;
      }
    }
    return matches;
  }, [index, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const help = isLoading
    ? "인덱스를 불러오는 중…"
    : loadError
      ? `오류: ${loadError}`
      : index
        ? `총 ${index.records.length.toLocaleString()}개 기업 데이터`
        : "";

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-50" htmlFor="corpQuery">
        회사명
      </label>
      <div className="mt-2 flex gap-2">
        <input
          ref={inputRef}
          id="corpQuery"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (!results.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((v) => Math.min(v + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((v) => Math.max(v - 1, 0));
            } else if (e.key === "Enter") {
              const hit = results[activeIdx];
              if (hit) window.location.href = `/corp/${encodeURIComponent(hit.corpCode)}`;
            }
          }}
          placeholder="예: 삼성전자"
          className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none ring-0 placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
          autoComplete="off"
        />
      </div>
      <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{help}</p>

      {!!query.trim() && !results.length && !isLoading && !loadError && (
        <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          검색 결과가 없습니다. 다른 키워드로 다시 검색해 보세요.
        </div>
      )}

      {!!results.length && (
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {results.map((r, idx) => {
              const active = idx === activeIdx;
              return (
                <li key={r.corpCode}>
                  <Link
                    href={`/corp/${encodeURIComponent(r.corpCode)}`}
                    className={[
                      "flex items-center justify-between gap-3 px-4 py-3 text-sm",
                      active
                        ? "bg-zinc-50 text-zinc-900 dark:bg-zinc-900/40 dark:text-zinc-50"
                        : "bg-white text-zinc-900 hover:bg-zinc-50 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900/30",
                    ].join(" ")}
                    onMouseEnter={() => setActiveIdx(idx)}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.corpName}</div>
                      <div className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">
                        corp_code: {r.corpCode}
                        {r.stockCode ? ` · stock_code: ${r.stockCode}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">보기</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

