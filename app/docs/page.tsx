import Link from "next/link";

export const metadata = {
  title: "설정/가이드 | Finance Viz + AI",
};

function hasValue(v: string | undefined) {
  return typeof v === "string" && v.trim().length > 0;
}

export default function DocsPage() {
  const hasDart = hasValue(process.env.OPENDART_API_KEY);
  const hasGemini = hasValue(process.env.GEMINI_API_KEY);
  const geminiModel = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">설정/가이드</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            API 키는 클라이언트로 노출되지 않도록 서버 환경변수로만 관리합니다.
          </p>
        </div>
        <Link
          href="/search"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
        >
          회사 검색
        </Link>
      </div>

      <div className="mt-6 grid gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">OpenDART</div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              {hasDart ? "설정됨" : "미설정"}
            </div>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            `.env.local`에 <span className="font-medium text-zinc-900 dark:text-zinc-50">OPENDART_API_KEY</span>를 입력하세요.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Gemini</div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              {hasGemini ? `설정됨 (${geminiModel})` : "미설정"}
            </div>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            `.env.local`에 <span className="font-medium text-zinc-900 dark:text-zinc-50">GEMINI_API_KEY</span>를 입력하세요.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-semibold">단일회사 주요계정 가이드</div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            필요하면 `.env.local`의 <span className="font-medium text-zinc-900 dark:text-zinc-50">DART_SINGLE_CORP_MAJOR_ACCOUNTS_GUIDE</span>에
            가이드 내용을 붙여 넣어 둘 수 있습니다(앱 내부 표시/활용은 이후 단계에서 연결).
          </p>
        </div>
      </div>
    </div>
  );
}

