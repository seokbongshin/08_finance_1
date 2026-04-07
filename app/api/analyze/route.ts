import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function hasValue(v: string | undefined) {
  return typeof v === "string" && v.trim().length > 0;
}

type AnalyzeRequest = {
  corpCode: string;
  bsnsYear: string;
  reprtCode: string;
  fsDiv: string;
  facts: Array<{
    name: string;
    value: number | null;
    prevValue?: number | null;
    unit?: string;
  }>;
  tone?: "beginner" | "investor" | "risk";
};

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!hasValue(apiKey)) {
    return NextResponse.json(
      { ok: false, error: "GEMINI_API_KEY is not configured" },
      { status: 503 },
    );
  }

  const modelName = (process.env.GEMINI_MODEL ?? "gemini-2.0-flash").trim();

  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.corpCode || !body?.bsnsYear || !body?.reprtCode || !body?.fsDiv) {
    return NextResponse.json(
      { ok: false, error: "Missing required fields: corpCode, bsnsYear, reprtCode, fsDiv" },
      { status: 400 },
    );
  }

  const tone = body.tone ?? "beginner";
  const toneInstruction =
    tone === "investor"
      ? "투자 관점으로 핵심 지표 변화와 의미를 설명하되 과장하지 마세요."
      : tone === "risk"
        ? "리스크/주의 관점으로 변동성과 해석상의 한계를 분명히 적어주세요."
        : "초보자도 이해할 수 있게 쉬운 말로 풀어주세요. 용어는 짧게 정의해 주세요.";

  const factsText = (body.facts ?? [])
    .slice(0, 20)
    .map((f) => {
      const v = f.value === null ? "N/A" : String(f.value);
      const pv = f.prevValue === undefined ? "" : `, prev=${f.prevValue === null ? "N/A" : f.prevValue}`;
      return `- ${f.name}: ${v}${pv}${f.unit ? ` (${f.unit})` : ""}`;
    })
    .join("\n");

  const prompt = [
    "너는 재무 데이터를 일반인에게 쉽게 설명하는 한국어 분석가야.",
    "",
    `회사(corp_code): ${body.corpCode}`,
    `연도: ${body.bsnsYear}`,
    `보고서코드: ${body.reprtCode}`,
    `연결/별도: ${body.fsDiv}`,
    "",
    "아래 수치 요약을 기반으로 다음 형식으로 작성해:",
    "1) 한 문장 요약(20~35자)",
    "2) 핵심 포인트 3~5개(각 1~2문장, 숫자/증감 언급 포함)",
    "3) 해석 주의사항 2개(투자조언 아님 포함)",
    "",
    toneInstruction,
    "",
    "수치 요약:",
    factsText || "- (수치 없음)",
  ].join("\n");

  const genai = new GoogleGenerativeAI(apiKey!.trim());
  const model = genai.getGenerativeModel({ model: modelName });

  try {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4 },
    });

    const text = result.response.text();
    return NextResponse.json({ ok: true, model: modelName, text });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Gemini request failed";
    const looksLikeQuota =
      message.includes("Quota") ||
      message.includes("RESOURCE_EXHAUSTED") ||
      message.includes("429");

    return NextResponse.json(
      {
        ok: false,
        error: looksLikeQuota
          ? "Gemini API quota/rate limit exceeded. Please try again later."
          : "Gemini API request failed.",
        details: message,
      },
      { status: looksLikeQuota ? 429 : 502 },
    );
  }
}

