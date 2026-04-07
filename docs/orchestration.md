# 오케스트레이션 설계 기준

이 문서는 이 프로젝트의 오케스트레이션을 설계할 때 먼저 맞춰야 할 핵심 규칙만 요약한다. 세부 동작은 코드가 기준이며, 특히 `src/engine/promptGenerator.ts`, `src/engine/markdownParser.ts`, `src/store/workflowStore.ts`를 source of truth로 본다.

## 1. 기준 파일

- `src/engine/promptGenerator.ts`: 실제 실행 프롬프트 구조와 흐름 규칙을 만든다.
- `src/engine/markdownParser.ts`: Markdown 기반 워크플로 입력 형식을 정의한다.
- `src/store/workflowStore.ts`: 캔버스에서 지켜야 하는 구조 제약을 정의한다.
- `package.json`: 검증 명령(`npm run build`, `npm run lint`)의 기준이다.

## 2. 기본 구조

- 워크플로의 전역 목적(`mission`)과 목표(`goal`)는 노드가 아닌 **워크플로 전역 설정**으로 관리한다.
  - `WorkflowSnapshotData.mission` / `WorkflowSnapshotData.goal`
  - PropertiesPanel의 노드 미선택 상태에서 편집 가능하다.
- 노드 타입은 `role | context | step | decision | output | note` 6종이다. `orchestrator` 타입은 존재하지 않는다.
- 엣지 종류는 `execution`과 `feedback` 두 가지다. `ownership` 엣지는 존재하지 않는다.
- `role/context/step/decision/output` 사이의 handoff와 순서는 **execution edge**로 표현한다.

## 3. Role 위계 (루트 Role과 하위 Role)

- **루트 Role**: 다른 role로부터 incoming execution 엣지가 없는 role. 팀의 최상위 조율자 역할을 한다.
- **하위 Role**: 다른 role로부터 incoming execution 엣지가 있는 role. 상위 role이 위임한 작업을 실행한다.
- `role → role` execution 엣지는 "상위 role이 하위 role에게 위임"을 의미한다.
- 루트 role이 존재할 때 팀 조율 프롬프트(mission, goal, team, execution_flow)가 자동 생성된다.
- 각 role의 프롬프트는 자신의 직접 하위 노드(context/step/decision/output)만 범위로 삼는다.

## 4. 프롬프트 생성 규칙

- 실행 순서는 execution edge 기준 flow order를 따른다.
- 이전 노드의 출력은 다음 노드의 입력 컨텍스트가 된다.
- 병렬 브랜치는 동시에 실행하고, 합류 지점은 필요한 입력이 모두 모일 때까지 기다린다.
- 명시된 에이전트/단계를 임의로 건너뛰거나 재배열하지 않는다.
- execution edge에 사이클이 있는 그래프는 유효하지 않다.
- role이 없으면 fallback "General" 프롬프트를 생성한다.

## 5. 반드시 지켜야 하는 구조 제약

- 중복 edge 방지와 execution graph cycle 감지는 코드가 직접 보장한다.
- 역할 간 handoff 내용과 성공 기준은 각 step의 `expectedOutput`에서 파생된다.

## 6. 레거시 호환 (마이그레이션)

- 기존 `.ocloom.json`에 `orchestrator` 타입 노드가 있으면 로드 시 자동 마이그레이션된다.
  - orchestrator의 `mission`/`goal` → `WorkflowSnapshotData.mission`/`goal`로 추출
  - orchestrator 노드 제거
  - `ownership` 엣지 제거

## 7. 설계 시 중요한 세부 기준

- 자동 정렬은 execution edge로 계층을 계산하며, 루트 노드(indegree 0)는 layer 0에서 시작한다.
- 캔버스 연결은 drag-to-connect 외에도 `노드 클릭 → 연결 대상 노드 클릭` 방식으로 만들 수 있다.
- `Cmd/Ctrl + 클릭`은 연결이 아니라 다중 선택으로 동작한다.
- `Shift + 드래그`는 박스 선택으로 다중 노드를 선택하는 용도로 사용한다.

## 8. 문서/입력 작성 규칙

Markdown으로 워크플로를 표현할 때는 아래 섹션명과 필드 형식을 기준으로 작성한다.

- `## Mission` → 파싱 시 전역 `mission`/`goal` 추출 (노드 생성 안 함)
- `## Role`
- `## Context`
- `## Instructions`
- `## Conditional Logic`
- `## Output Requirements`

권장 방식은 다음과 같다.

- `Mission`에는 전체 목적을, `**Goal:**`에는 산출 목표를 분리해서 적는다.
- `Role`에는 `**Persona:**`, `**Expertise:**`, `**Constraints:**` 형식을 사용한다.
- `Context`와 `Conditional Logic`는 `###` 단위 블록으로 나눈다.
- `Instructions`는 `1. **제목** [관점]` 형식처럼 순서와 제목이 드러나게 작성한다.
- `Conditional Logic`는 `**If** ...` 와 `**Else:** ...` 패턴을 따른다.
- `Output Requirements`에는 `**Format:**`, `**Tone:**`, `**Length:**`를 명확히 적는다.

## 9. 검증 기준

설계나 변경 후에는 최소한 아래 두 가지를 통과 기준으로 본다.

- `npm run build`
- `npm run lint`

이 문서는 핵심 흐름만 요약한 운영 기준이다. 세부 프롬프트 포맷, 파싱 규칙, 상태 전이는 해당 코드 파일을 기준으로 확인한다.
