# OcLoom — 프로젝트 코딩 규칙

React 19 + TypeScript + Zustand + ReactFlow 기반의 프롬프트 플로우 에디터.
아래 규칙은 Claude Code와 함께 작업할 때 항상 준수한다.

---

## 네이밍 컨벤션

| 대상 | 규칙 | 예시 |
|------|------|------|
| 컴포넌트 파일 | PascalCase.tsx | `Canvas.tsx`, `RoleNode.tsx` |
| 유틸/엔진 파일 | camelCase.ts | `promptGenerator.ts`, `autoLayout.ts` |
| 함수 / 변수 | camelCase | `addNode`, `buildUniqueRoleNames` |
| 타입 / 인터페이스 | PascalCase | `WorkflowNode`, `NodeType` |
| 상수 | UPPER_SNAKE_CASE | `GAP_X`, `GAP_Y` |

함수 이름은 동작을 명확히 표현하는 동사로 시작한다 (`get`, `build`, `detect`, `add`, `remove`, `update`).

---

## 파일 / 폴더 구조

```
src/
├── components/
│   ├── canvas/   # 캔버스 UI (Canvas.tsx, PromptPreview.tsx 등)
│   ├── nodes/    # ReactFlow 노드 컴포넌트
│   └── ui/       # 범용 UI (Modal, 버튼 등)
├── engine/       # 순수 비즈니스 로직 (ReactFlow 의존성 없음)
├── store/        # Zustand 스토어
├── pages/        # 페이지 컴포넌트
└── types.ts      # 전역 타입 정의
```

- `engine/`의 함수는 ReactFlow 타입을 import하지 않는다. 입출력은 `types.ts`의 타입만 사용.
- 컴포넌트 파일 **300줄**, 엔진 파일 **200줄** 초과 시 분리를 검토한다.

---

## TypeScript 타입 패턴

```typescript
// ✅ 구조 정의: interface 사용
export interface WorkflowNode {
  id: string
  type: NodeType
  position: { x: number; y: number }
}

// ✅ 유니온 / 유틸리티 타입: type 사용
export type NodeType = 'orchestrator' | 'role' | 'context' | 'step' | 'decision' | 'output' | 'note'
export type EdgeUpdate = Partial<Pick<WorkflowEdge, 'maxIterations'>>

// ✅ 타입 전용 import 명시
import type { WorkflowNode, WorkflowEdge } from '../../types'

// ❌ 금지: any 타입
function process(data: any) { ... }

// ❌ 금지: 근거 없는 as 단언 (불가피한 경우 이유를 주석으로 명시)
const node = data as WorkflowNode
```

---

## 주석 패턴

변수명/함수명은 영어. 비즈니스 로직 설명 주석은 한국어도 허용.

```typescript
// ✅ 함수 위: JSDoc (영어 또는 한국어)
/** 롤의 표시 이름을 반환. persona가 있으면 persona 우선 */
function roleName(node: WorkflowNode): string

// ✅ 섹션 구분: --- 대시선 스타일
// --- Orchestrator prompt ---
// --- Graph utilities ---

// ✅ 자명하지 않은 로직만 설명 (한국어 허용)
// BFS: 첫 방문 기준 계층 결정 (짧은 경로 우선)
// 중복 페르소나가 있으면 "Role #1", "Role #2" 형태로 구분

// ❌ 금지: 코드를 그대로 풀어 쓴 주석
// nodes 배열 반복
for (const node of nodes) { ... }

// ❌ 금지: 커밋에 TODO 잔류
// TODO: 나중에 고치기
```

---

## 로그 패턴

`console`을 직접 호출하지 않는다. 개발 디버깅에만 `import.meta.env.DEV` 조건으로 감싸고, `[컴포넌트명]` 태그를 붙인다.

```typescript
// ✅ 허용
if (import.meta.env.DEV) console.log('[Canvas] onNodesChange:', changes)
if (import.meta.env.DEV) console.warn('[Store] undo: 히스토리 없음')
if (import.meta.env.DEV) console.error('[promptGenerator] 사이클 감지:', cycle)

// ❌ 금지
console.log('nodes:', nodes)
console.error('error occurred')
```

**에러 처리는 throw 대신 반환값 구조를 사용한다** (현재 `generatePrompts()`의 사이클 감지 패턴 유지).

---

## Import 순서

```typescript
// 1. React / 외부 라이브러리
import { useCallback, useState } from 'react'
import { ReactFlow, Background } from '@xyflow/react'

// 2. 스토어 / 엔진
import { useWorkflowStore } from '../../store/workflowStore'
import { generatePrompts } from '../../engine/promptGenerator'

// 3. 컴포넌트
import { OrchestratorNode } from '../nodes/OrchestratorNode'

// 4. 타입 (import type 명시)
import type { WorkflowNode } from '../../types'
```

---

## 상태 관리 (Zustand)

- 모든 상태 변경 액션은 `withHistory()` 헬퍼를 통해 undo 지원을 포함한다.
- 스토어 액션에서 파생 상태(예: role ownership 엣지 자동 생성)는 액션 내부에서 처리한다.

```typescript
// ✅ 올바른 패턴
addNode: (type, position) =>
  set((state) => {
    const newNode = createNode(type, position)
    return withHistory(state, { nodes: [...state.nodes, newNode] })
  })

// ❌ 금지: withHistory 없이 직접 set
addNode: (type, position) =>
  set({ nodes: [...nodes, newNode] })
```

---

## 코드 품질 제약

- 단일 함수 **40줄** 이내. 초과 시 헬퍼 함수로 분리한다.
- 단일 책임 원칙: 하나의 함수/컴포넌트는 하나의 역할만.
- 추측 기반 추상화(YAGNI) 금지 — 현재 필요한 것만 구현한다.
- 비슷한 코드 3회 이상 반복 시 헬퍼로 추출한다.

---

## 테스트

- 테스트 파일 위치: `src/__tests__/`
- 파일명: `<대상>.test.ts`
- 패턴: `it('should ...', () => { ... })`
- 엔진 함수(`promptGenerator`, `autoLayout`, `topologicalSort`)는 단위 테스트 필수.
- 컴포넌트 테스트는 `@testing-library/react` 사용.

---

## 커밋 메시지 컨벤션

```
[FEAT] 새 기능 추가
[FIX]  버그 수정
[REFACTOR] 동작 변경 없는 코드 개선
[CHORE] 설정, 빌드, 의존성 변경
[DOCS] 문서 변경
[TEST] 테스트 추가/수정
```
