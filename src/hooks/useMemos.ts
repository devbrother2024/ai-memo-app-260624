'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Memo, MemoFormData } from '@/types/memo'
import { supabaseMemos } from '@/utils/supabaseMemos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  // 메모 로드
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const loadedMemos = await supabaseMemos.getMemos()
        setMemos(loadedMemos)
      } catch (error) {
        console.error('Failed to load memos:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // 메모 생성 (낙관적 업데이트)
  const createMemo = useCallback(async (formData: MemoFormData): Promise<Memo> => {
    const optimistic: Memo = {
      id: uuidv4(),
      ...formData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setMemos(prev => [optimistic, ...prev])

    const saved = await supabaseMemos.addMemo({
      ...optimistic,
    })

    if (!saved) {
      // 실패 시 롤백
      setMemos(prev => prev.filter(m => m.id !== optimistic.id))
      return optimistic
    }

    setMemos(prev => prev.map(m => (m.id === optimistic.id ? saved : m)))
    return saved
  }, [])

  // 메모 업데이트 (낙관적 업데이트)
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<void> => {
      const existing = memos.find(m => m.id === id)
      if (!existing) return

      const optimistic: Memo = {
        ...existing,
        ...formData,
        updatedAt: new Date().toISOString(),
      }

      setMemos(prev => prev.map(m => (m.id === id ? optimistic : m)))

      const saved = await supabaseMemos.updateMemo(id, {
        ...formData,
        updatedAt: optimistic.updatedAt,
      })

      if (!saved) {
        // 실패 시 롤백
        setMemos(prev => prev.map(m => (m.id === id ? existing : m)))
      } else {
        setMemos(prev => prev.map(m => (m.id === id ? saved : m)))
      }
    },
    [memos]
  )

  // 메모 삭제 (낙관적 업데이트)
  const deleteMemo = useCallback(async (id: string): Promise<void> => {
    setMemos(prev => prev.filter(m => m.id !== id))
    await supabaseMemos.deleteMemo(id)
  }, [])

  // 메모에 요약 반영 (useSummarize에서 저장 후 호출)
  const updateMemoSummary = useCallback((id: string, summary: string) => {
    setMemos(prev => prev.map(m => (m.id === id ? { ...m, summary } : m)))
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(m => m.id === id)
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(m => m.category === selectedCategory)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        m =>
          m.title.toLowerCase().includes(query) ||
          m.content.toLowerCase().includes(query) ||
          m.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<void> => {
    setMemos([])
    setSearchQuery('')
    setSelectedCategory('all')
    await supabaseMemos.clearMemos()
  }, [])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    // 상태
    memos: filteredMemos,
    allMemos: memos,
    loading,
    searchQuery,
    selectedCategory,
    stats,

    // 메모 CRUD
    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,
    updateMemoSummary,

    // 필터링 & 검색
    searchMemos,
    filterByCategory,

    // 유틸리티
    clearAllMemos,
  }
}
