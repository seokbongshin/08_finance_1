import SearchClient from "./search-client";

export const metadata = {
  title: "회사 검색 | Finance Viz + AI",
};

export default function SearchPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">회사 검색</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            `corp.xml`을 인덱싱한 데이터로 회사명을 검색해 `corp_code`를 선택하세요.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <SearchClient />
      </div>
    </div>
  );
}

