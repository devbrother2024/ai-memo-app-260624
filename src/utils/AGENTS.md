# Utils - AI Agent 지침서

## 모듈 역할

순수 유틸리티 함수 및 헬퍼 집합. 비즈니스 로직과 독립적인 재사용 가능한 기능을 제공한다.

## 의존성 관계

- `@/types/memo` — Memo 타입
- `@supabase/supabase-js` — Supabase 클라이언트

## 유틸리티 목록

| 파일 | 역할 |
|------|------|
| `supabaseClient.ts` | Supabase 브라우저 클라이언트 싱글톤 |
| `supabaseMemos.ts` | Supabase memos 테이블 비동기 CRUD 래퍼 |

## supabaseClient.ts 구조

```typescript
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(url, anonKey)
```

환경 변수:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## supabaseMemos.ts 구조

```typescript
export const supabaseMemos = {
  getMemos(): Promise<Memo[]>              // 전체 메모 조회 (created_at DESC)
  getMemoById(id): Promise<Memo | null>    // 단건 조회
  addMemo(data): Promise<Memo | null>      // 메모 추가
  updateMemo(id, updates): Promise<Memo | null>  // 메모 수정
  saveSummary(id, summary): Promise<void>  // AI 요약 저장
  deleteMemo(id): Promise<void>            // 메모 삭제
  clearMemos(): Promise<void>              // 전체 삭제
}
```

## DB 스키마 (public.memos)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | uuid | PK (클라이언트 생성 uuidv4) |
| title | text | 제목 |
| content | text | 내용 |
| category | text | 카테고리 |
| tags | text[] | 태그 배열 |
| summary | text | AI 요약 (nullable, 캐시) |
| created_at | timestamptz | 생성일 |
| updated_at | timestamptz | 수정일 |

## snake_case ↔ camelCase 매핑

DB row(snake_case)와 `Memo` 인터페이스(camelCase) 간 변환은 `supabaseMemos.ts` 내부의
`rowToMemo` 함수에서 처리한다. 외부에서는 항상 `Memo` 타입을 사용한다.

## Implementation Patterns

### 비동기 Supabase 호출 패턴

```typescript
const { data, error } = await supabase
  .from('memos')
  .select('*')
  .order('created_at', { ascending: false })

if (error) {
  console.error('Error:', error)
  return []
}
return (data as MemoRow[]).map(rowToMemo)
```

## Local Golden Rules

### Do's

- 모든 유틸리티는 순수 함수로 작성 (사이드 이펙트 최소화)
- Supabase 오류 발생 시 console.error 로깅 후 적절한 기본값 반환
- DB row 타입(`MemoRow`)과 도메인 타입(`Memo`) 명확히 분리

### Don'ts

- React 훅 사용 금지 (유틸리티는 훅이 아님)
- 전역 상태 변경 금지
- 직접 DOM 조작 금지 (React에 위임)
- 비동기 함수에서 에러 무시 금지
