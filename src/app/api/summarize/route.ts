import { GoogleGenAI } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' },
      { status: 500 }
    )
  }

  let content: string
  try {
    const body = await req.json()
    content = body.content
  } catch {
    return NextResponse.json({ error: '요청 파싱에 실패했습니다.' }, { status: 400 })
  }

  if (!content || content.trim() === '') {
    return NextResponse.json({ error: '요약할 내용이 없습니다.' }, { status: 400 })
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모를 한국어로 3줄 이내로 핵심만 간결하게 요약해줘:\n\n${content}`,
    })

    return NextResponse.json({ summary: response.text })
  } catch (err) {
    console.error('[summarize] Gemini API 호출 실패:', err)
    return NextResponse.json(
      { error: 'AI 요약 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 }
    )
  }
}
