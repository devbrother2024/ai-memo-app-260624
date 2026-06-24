# Hooks - AI Agent 지침서

## 모듈 역할

클라이언트 상태 관리를 위한 커스텀 React 훅 집합. 메모 CRUD, 검색, 필터링, AI 요약 로직을 캡슐화한다.

## 의존성 관계

- `@/types/memo` — Memo, MemoFormData 타입
- `@/utils/supabaseMemos` — Supabase 비동기 CRUD 유틸리티
- `uuid` — ID 생성

## 훅 목록

| 파일 | 역할 | 반환값 |
|------|------|--------|
| `useMemos.ts` | 메모 상태 전체 관리 | memos, CRUD 함수, 필터 함수, stats |
| `useSummarize.ts` | AI 요약 생성 및 DB 저장 | summary, isLoading, error, summarize, reset |
| `useTagGenerate.ts` | AI 태그 자동 생성 | suggestedTags, isLoading, error, generateTags, reset |

## useMemos 구조

```tsx
const {
  // 상태
  memos,              // 필터링된 메모 배열
  allMemos,           // 전체 메모 배열
  loading,            // 로딩 상태
  searchQuery,        // 현재 검색어
  selectedCategory,   // 선택된 카테고리
  stats,              // 통계 (total, byCategory, filtered)

  // CRUD (모두 비동기, 낙관적 업데이트 적용)
  createMemo,         // (formData) => Promise<Memo>
  updateMemo,         // (id, formData) => Promise<void>
  deleteMemo,         // (id) => Promise<void>
  getMemoById,        // (id) => Memo | undefined
  updateMemoSummary,  // (id, summary) => void  — 요약 저장 후 state 반영

  // 필터링
  searchMemos,        // (query) => void
  filterByCategory,   // (category) => void

  // 유틸리티
  clearAllMemos,      // () => Promise<void>
} = useMemos()
```

## useSummarize 구조

```tsx
const { summary, isLoading, error, summarize, reset } = useSummarize()

// summarize 시그니처
summarize(
  memoId: string,              // 요약을 저장할 메모 ID
  content: string,             // 요약할 내용
  onSaved?: (summary: string) => void  // 저장 완료 콜백
): Promise<void>
```

요약 성공 시 `/api/summarize` 응답 → `supabaseMemos.saveSummary(memoId, summary)` 순서로 DB 저장.

## Implementation Patterns

### 낙관적 업데이트 패턴

```tsx
const createMemo = useCallback(async (formData: MemoFormData) => {
  // 1. 즉시 UI 반영
  const optimistic = { id: uuidv4(), ...formData, ... }
  setMemos(prev => [optimistic, ...prev])

  // 2. DB 저장
  const saved = await supabaseMemos.addMemo(optimistic)

  // 3. 실패 시 롤백, 성공 시 실제 데이터로 교체
  if (!saved) {
    setMemos(prev => prev.filter(m => m.id !== optimistic.id))
  } else {
    setMemos(prev => prev.map(m => (m.id === optimistic.id ? saved : m)))
  }
}, [])
```

## Local Golden Rules

### Do's

- 훅 이름은 `use` 접두사 필수
- Supabase 접근은 `supabaseMemos` 통해서만
- 에러 처리: try-catch로 감싸고 console.error 로깅
- 로딩 상태 항상 제공
- 낙관적 업데이트 시 실패 롤백 구현

### Don'ts

- 훅 내부에서 직접 UI 렌더링 금지
- 조건부 훅 호출 금지 (React 규칙)
- 무한 루프 유발하는 의존성 배열 주의
- 훅 외부에서 useState/useEffect 호출 금지

## 확장 시 고려사항

새 기능 추가 시 useMemos 훅 확장 또는 별도 훅 생성:

- **useMemos 확장**: 메모 관련 기능 (정렬, 페이지네이션)
- **별도 훅 생성**: 독립적 기능 (useTheme, useToast 등)
