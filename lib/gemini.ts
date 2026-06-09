import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ScheduleCategory } from "@/lib/types/schedule";

const VALID_CATEGORIES: ScheduleCategory[] = [
  "AS",
  "유지보수",
  "정기점검",
  "장비",
];

const LOW_CONFIDENCE_THRESHOLD = 0.7;

/** Gemini 파싱 결과 (context/gemini-parse-prompt.md 기준) */
export interface GeminiParsedSchedule {
  category: ScheduleCategory;
  customer: string;
  title: string;
  assignee: string | null;
  assignee_email: string | null;
  as_received_at: string | null;
  scheduled_at: string;
  confidence: number;
}

export interface ParseScheduleResult {
  parsed: GeminiParsedSchedule;
  needsReview: boolean;
  missingFields: string[];
}

/** KST 기준 오늘 날짜 (YYYY-MM-DD) */
function getTodayKst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** context/gemini-parse-prompt.md 기반 프롬프트 생성 */
function buildParsePrompt(text: string, today: string): string {
  return `# 역할
너는 한국어 일정 문장을 구조화 JSON으로 변환하는 파서다.

# 입력
- 기준일(오늘): ${today}
- 사용자 문장: ${text}

# 출력 (반드시 이 JSON만, 설명 금지)
{
  "category": "AS | 유지보수 | 정기점검 | 장비",
  "customer": "고객사명",
  "title": "핵심 작업 내용",
  "assignee": "담당자명 또는 null",
  "assignee_email": "이메일 또는 null",
  "as_received_at": "AS접수일시 ISO8601 또는 null",
  "scheduled_at": "ISO8601 (예 2026-06-09T14:00:00+09:00)",
  "confidence": 0.0~1.0
}

# 제약
- category 는 4종 중 하나로만. 애매하면 가장 가까운 값 + confidence 낮춤.
- "내일/모레/다음 주 화요일" 등은 기준일로 절대시각 환산. 시간 없으면 09:00.
- 한국 시간(+09:00) 기준.
- 필수값(customer, scheduled_at) 추출 불가 시 해당 값 null.
- as_received_at: 문장에 접수 시각이 있으면 추출, 없으면 null. category가 AS가 아니면 보통 null.`;
}

function isValidCategory(value: unknown): value is ScheduleCategory {
  return (
    typeof value === "string" &&
    VALID_CATEGORIES.includes(value as ScheduleCategory)
  );
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

/** 파싱 결과 검증 — 필수값 누락 필드 목록 반환 */
function findMissingFields(raw: Record<string, unknown>): string[] {
  const missing: string[] = [];

  if (!raw.customer || typeof raw.customer !== "string") {
    missing.push("customer");
  }
  if (!isValidIsoDate(raw.scheduled_at)) {
    missing.push("scheduled_at");
  }
  if (!isValidCategory(raw.category)) {
    missing.push("category");
  }
  if (!raw.title || typeof raw.title !== "string") {
    missing.push("title");
  }

  return missing;
}

function normalizeParsed(
  raw: Record<string, unknown>,
): GeminiParsedSchedule {
  const confidence =
    typeof raw.confidence === "number"
      ? Math.min(1, Math.max(0, raw.confidence))
      : 0.5;

  return {
    category: raw.category as ScheduleCategory,
    customer: String(raw.customer),
    title: String(raw.title || raw.customer || "미확인"),
    assignee:
      typeof raw.assignee === "string" && raw.assignee ? raw.assignee : null,
    assignee_email:
      typeof raw.assignee_email === "string" && raw.assignee_email
        ? raw.assignee_email
        : null,
    as_received_at:
      typeof raw.as_received_at === "string" && raw.as_received_at
        ? raw.as_received_at
        : null,
    scheduled_at: String(raw.scheduled_at),
    confidence,
  };
}

/** 자연어 일정 문장을 Gemini로 구조화 JSON 파싱 */
export async function parseScheduleFromText(
  text: string,
): Promise<ParseScheduleResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY가 설정되지 않았습니다. .env.local을 확인하세요.",
    );
  }

  const today = getTodayKst();
  const prompt = buildParsePrompt(text, today);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    // gemini-2.0-flash는 2026-06-01 종료 → 2.5 Flash-Lite로 교체
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
    },
  });

  let result;
  try {
    result = await model.generateContent(prompt);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes("404") && message.includes("no longer available")) {
      throw new Error(
        "Gemini 모델이 종료되었습니다. .env.local에 GEMINI_MODEL=gemini-2.5-flash-lite 를 추가하세요.",
      );
    }
    if (message.includes("429") || message.includes("depleted")) {
      throw new Error(
        "Gemini API 사용 한도가 초과되었습니다. AI Studio에서 크레딧/결제 설정을 확인해 주세요.",
      );
    }
    if (message.includes("API key not valid") || message.includes("API_KEY_INVALID")) {
      throw new Error(
        "GEMINI_API_KEY가 유효하지 않습니다. .env.local의 키를 확인해 주세요.",
      );
    }

    throw new Error(`Gemini API 호출 실패: ${message}`);
  }

  const responseText = result.response.text();

  if (!responseText) {
    throw new Error("Gemini 응답이 비어 있습니다.");
  }

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    throw new Error("Gemini 응답을 JSON으로 파싱하지 못했습니다.");
  }

  const missingFields = findMissingFields(raw);
  if (missingFields.length > 0) {
    const fieldLabels: Record<string, string> = {
      customer: "고객사",
      scheduled_at: "예정 일시",
      category: "구분",
      title: "제목",
    };
    const labels = missingFields.map((f) => fieldLabels[f] ?? f).join(", ");
    throw new Error(
      `필수 정보를 추출하지 못했습니다. 다음 항목을 확인해 주세요: ${labels}`,
    );
  }

  const parsed = normalizeParsed(raw);
  const needsReview = parsed.confidence < LOW_CONFIDENCE_THRESHOLD;

  return { parsed, needsReview, missingFields: [] };
}
