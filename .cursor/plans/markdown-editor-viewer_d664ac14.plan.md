---
name: markdown-editor-viewer
overview: "@uiw/react-md-editor를 도입하여 메모 작성/편집 폼에 실시간 마크다운 프리뷰(live) 편집기를, 상세 보기 모달에 마크다운 렌더링 뷰어를 추가한다."
todos:
  - id: install
    content: "@uiw/react-md-editor 설치 및 layout.tsx에 CSS import 추가"
    status: completed
  - id: wrappers
    content: MarkdownEditor.tsx / MarkdownPreview.tsx 공용 래퍼 컴포넌트 생성 (dynamic, ssr:false)
    status: completed
  - id: form
    content: MemoForm의 content textarea를 MarkdownEditor(preview=live)로 교체
    status: completed
  - id: viewer
    content: MemoDetailModal 본문을 MarkdownPreview 렌더링으로 교체
    status: completed
  - id: verify
    content: dev 서버/lint로 편집·프리뷰·넷뷰 동작 검증
    status: completed
isProject: false
---

# 마크다운 뷰어/편집기 추가

## 라이브러리

- `@uiw/react-md-editor` (Context7: `/uiwjs/react-md-editor`) 설치
- Next.js(App Router)에서는 SSR 시 `window` 참조 문제로 `next/dynamic` + `ssr: false`로 로드해야 함
- React 19 / Next 16 환경이라 peer dependency 경고 발생 시 설치 옵션 조정 (`--legacy-peer-deps` fallback)

## 1. 의존성 및 CSS

- `npm install @uiw/react-md-editor`
- `[src/app/layout.tsx](src/app/layout.tsx)` 상단에 CSS import 추가:

```tsx
import '@uiw/react-md-editor/markdown-editor.css'
```

## 2. 공용 래퍼 컴포넌트 신규 생성

중복 dynamic import를 피하기 위해 래퍼 2개 생성.

- `src/components/MarkdownEditor.tsx` — `'use client'`, 편집기 (live 프리뷰)

```tsx
'use client'
import dynamic from 'next/dynamic'
const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false })

interface Props { value: string; onChange: (v: string) => void }
export default function MarkdownEditor({ value, onChange }: Props) {
  return (
    <div data-color-mode="light">
      <MDEditor
        value={value}
        onChange={v => onChange(v ?? '')}
        height={320}
        preview="live"   // 작성 시 실시간 프리뷰 기본 모드
      />
    </div>
  )
}
```

- `src/components/MarkdownPreview.tsx` — `'use client'`, 읽기 전용 뷰어

```tsx
'use client'
import dynamic from 'next/dynamic'
const MDPreview = dynamic(
  () => import('@uiw/react-md-editor').then(m => m.default.Markdown),
  { ssr: false }
)
export default function MarkdownPreview({ source }: { source: string }) {
  return (
    <div data-color-mode="light">
      <MDPreview source={source} />
    </div>
  )
}
```

## 3. 작성/편집 폼 연동

`[src/components/MemoForm.tsx](src/components/MemoForm.tsx)`의 내용(content) `<textarea>` (179-192행)를 `MarkdownEditor`로 교체:

- `value={formData.content}` / `onChange`로 `setFormData(prev => ({ ...prev, content }))`
- 기존 제목/카테고리/태그/검증(`handleSubmit`) 로직은 그대로 유지

## 4. 상세 보기 뷰어 연동

`[src/components/MemoDetailModal.tsx](src/components/MemoDetailModal.tsx)` 본문에서 평문 렌더링하던 부분
(`<p className="... whitespace-pre-wrap">{memo.content}</p>`)을 `MarkdownPreview source={memo.content}`로 교체.

## 5. 데이터 흐름

```mermaid
flowchart LR
  Form[MemoForm] -->|"value/onChange"| MdEditor[MarkdownEditor preview=live]
  MdEditor --> content[(formData.content)]
  content --> store[useMemos / localStorage]
  store --> Detail[MemoDetailModal]
  Detail -->|"source"| MdView[MarkdownPreview]
```

## 검증

- `npm run dev`로 작성 폼에서 마크다운 입력 시 우측 실시간 프리뷰 확인
- 저장 후 카드 클릭 → 상세 모달에서 마크다운 렌더링 확인
- `npm run lint` 통과 확인

## 참고/주의

- 데이터 타입(`Memo.content: string`) 변경 없음 — 기존 메모/샘플 데이터와 호환
- 다크모드는 현재 앱이 라이트 고정이므로 `data-color-mode="light"`로 통일