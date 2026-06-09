import { NextResponse } from "next/server";
import { parseScheduleFromText } from "@/lib/gemini";

/**
 * POST /api/parse
 * 자연어 입력 → Gemini 구조화 JSON 파싱 (F1)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = body?.text;

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "입력 텍스트가 필요합니다." },
        { status: 400 },
      );
    }

    const { parsed, needsReview } = await parseScheduleFromText(text.trim());

    return NextResponse.json({
      parsed: {
        category: parsed.category,
        customer: parsed.customer,
        title: parsed.title,
        assignee: parsed.assignee ?? "",
        assignee_email: parsed.assignee_email ?? "",
        as_received_at: parsed.as_received_at ?? undefined,
        scheduled_at: parsed.scheduled_at,
        status: "예정" as const,
      },
      confidence: parsed.confidence,
      needsReview,
      ...(needsReview && {
        reviewMessage:
          "파싱 신뢰도가 낮습니다. 저장 전 내용을 확인해 주세요.",
      }),
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "일정 파싱 중 오류가 발생했습니다.";

    const isValidationError =
      message.includes("필수 정보") || message.includes("추출하지 못했습니다");

    return NextResponse.json(
      { error: message },
      { status: isValidationError ? 422 : 500 },
    );
  }
}
