import Link from "next/link";
import CorpDashboardClient from "./ui";

export const runtime = "nodejs";

export const metadata = {
  title: "재무 대시보드 | Finance Viz + AI",
};

export default async function CorpDashboardPage({
  params,
}: {
  params: Promise<{ corpCode: string }>;
}) {
  const { corpCode } = await params;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-xs text-zinc-600 dark:text-zinc-400">선택된 회사</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">corp_code: {corpCode}</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            OpenDART 단일회사 주요계정 데이터를 불러와 차트로 표시합니다.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/search"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            회사 다시 선택
          </Link>
          <Link
            href="/docs"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            설정/가이드
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <CorpDashboardClient corpCode={corpCode} />
      </div>
    </div>
  );
}

