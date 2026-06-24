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

  let title: string
  let content: string
  try {
    const body = await req.json()
    title = body.title ?? ''
    content = body.content ?? ''
  } catch {
    return NextResponse.json({ error: '요청 파싱에 실패했습니다.' }, { status: 400 })
  }

  if (title.trim() === '' && content.trim() === '') {
    return NextResponse.json({ error: '제목 또는 내용을 먼저 입력해주세요.' }, { status: 400 })
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모의 제목과 내용을 분석하여 관련 태그를 최대 5개 추천해줘.
반드시 JSON 배열 형식으로만 응답해. 예: ["태그1", "태그2", "태그3"]
태그는 한국어로, 짧고 핵심적인 단어나 짧은 구문으로 작성해줘.

제목: ${title}
내용: ${content}`,
    })

    const raw = (response.text ?? '').trim()
    const jsonMatch = raw.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      console.error('[generate-tags] JSON 배열을 파싱할 수 없음:', raw)
      return NextResponse.json(
        { error: 'AI 태그 생성 결과를 처리할 수 없습니다. 다시 시도해주세요.' },
        { status: 500 }
      )
    }

    const tags: unknown = JSON.parse(jsonMatch[0])
    if (!Array.isArray(tags)) {
      return NextResponse.json(
        { error: 'AI 태그 생성 결과를 처리할 수 없습니다. 다시 시도해주세요.' },
        { status: 500 }
      )
    }

    const validTags = tags.filter((t): t is string => typeof t === 'string' && t.trim() !== '')

    return NextResponse.json({ tags: validTags })
  } catch (err) {
    console.error('[generate-tags] Gemini API 호출 실패:', err)
    return NextResponse.json(
      { error: 'AI 태그 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 }
    )
  }
}
