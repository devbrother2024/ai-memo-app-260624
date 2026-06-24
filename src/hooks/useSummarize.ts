'use client'

import { useState, useCallback } from 'react'
import { supabaseMemos } from '@/utils/supabaseMemos'

interface SummarizeState {
  summary: string | null
  isLoading: boolean
  error: string | null
}

interface UseSummarizeReturn extends SummarizeState {
  summarize: (memoId: string, content: string, onSaved?: (summary: string) => void) => Promise<void>
  reset: () => void
}

export function useSummarize(): UseSummarizeReturn {
  const [state, setState] = useState<SummarizeState>({
    summary: null,
    isLoading: false,
    error: null,
  })

  const summarize = useCallback(
    async (memoId: string, content: string, onSaved?: (summary: string) => void) => {
      setState({ summary: null, isLoading: true, error: null })

      try {
        const res = await fetch('/api/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        })

        const data = await res.json()

        if (!res.ok) {
          setState({ summary: null, isLoading: false, error: data.error ?? '요약에 실패했습니다.' })
          return
        }

        const summary: string = data.summary ?? ''
        setState({ summary, isLoading: false, error: null })

        // DB에 요약 저장
        await supabaseMemos.saveSummary(memoId, summary)
        onSaved?.(summary)
      } catch {
        setState({ summary: null, isLoading: false, error: '네트워크 오류가 발생했습니다.' })
      }
    },
    []
  )

  const reset = useCallback(() => {
    setState({ summary: null, isLoading: false, error: null })
  }, [])

  return { ...state, summarize, reset }
}
