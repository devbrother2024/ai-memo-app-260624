import { Memo, MemoFormData } from '@/types/memo'
import { supabase } from './supabaseClient'

interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  created_at: string
  updated_at: string
}

function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    summary: row.summary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const supabaseMemos = {
  getMemos: async (): Promise<Memo[]> => {
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching memos:', error)
      return []
    }

    return (data as MemoRow[]).map(rowToMemo)
  },

  getMemoById: async (id: string): Promise<Memo | null> => {
    const { data, error } = await supabase.from('memos').select('*').eq('id', id).single()

    if (error) {
      console.error('Error fetching memo:', error)
      return null
    }

    return rowToMemo(data as MemoRow)
  },

  addMemo: async (formData: MemoFormData & { id: string; createdAt: string; updatedAt: string }): Promise<Memo | null> => {
    const { data, error } = await supabase
      .from('memos')
      .insert({
        id: formData.id,
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: formData.tags,
        created_at: formData.createdAt,
        updated_at: formData.updatedAt,
      })
      .select()
      .single()

    if (error) {
      console.error('Error adding memo:', error)
      return null
    }

    return rowToMemo(data as MemoRow)
  },

  updateMemo: async (id: string, updates: Partial<MemoFormData> & { updatedAt: string }): Promise<Memo | null> => {
    const { data, error } = await supabase
      .from('memos')
      .update({
        ...(updates.title !== undefined && { title: updates.title }),
        ...(updates.content !== undefined && { content: updates.content }),
        ...(updates.category !== undefined && { category: updates.category }),
        ...(updates.tags !== undefined && { tags: updates.tags }),
        updated_at: updates.updatedAt,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating memo:', error)
      return null
    }

    return rowToMemo(data as MemoRow)
  },

  saveSummary: async (id: string, summary: string): Promise<void> => {
    const { error } = await supabase
      .from('memos')
      .update({ summary })
      .eq('id', id)

    if (error) {
      console.error('Error saving summary:', error)
    }
  },

  deleteMemo: async (id: string): Promise<void> => {
    const { error } = await supabase.from('memos').delete().eq('id', id)

    if (error) {
      console.error('Error deleting memo:', error)
    }
  },

  clearMemos: async (): Promise<void> => {
    const { error } = await supabase.from('memos').delete().neq('id', '')

    if (error) {
      console.error('Error clearing memos:', error)
    }
  },
}
