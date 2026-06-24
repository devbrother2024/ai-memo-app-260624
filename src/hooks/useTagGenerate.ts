'use client'

import { useState, useCallback } from 'react'

interface TagGenerateState {
  suggestedTags: string[]
  isLoading: boolean
  error: string | null
}

interface UseTagGenerateReturn extends TagGenerateState {
  generateTags: (title: string, content: string) => Promise<void>
  reset: () => void
}

export function useTagGenerate(): UseTagGenerateReturn {
  const [state, setState] = useState<TagGenerateState>({
    suggestedTags: [],
    isLoading: false,
    error: null,
  })

  const generateTags = useCallback(async (title: string, content: string) => {
    setState({ suggestedTags: [], isLoading: true, error: null })

    try {
      const res = await fetch('/api/generate-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      })

      const data = await res.json()

      if (!res.ok) {
        setState({ suggestedTags: [], isLoading: false, error: data.error ?? '태그 생성에 실패했습니다.' })
        return
      }

      setState({ suggestedTags: data.tags ?? [], isLoading: false, error: null })
    } catch {
      setState({ suggestedTags: [], isLoading: false, error: '네트워크 오류가 발생했습니다.' })
    }
  }, [])

  const reset = useCallback(() => {
    setState({ suggestedTags: [], isLoading: false, error: null })
  }, [])

  return { ...state, generateTags, reset }
}
