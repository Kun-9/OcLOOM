# 오케스트레이션 설계 기준

이 문서는 이 프로젝트의 오케스트레이션을 설계할 때 먼저 맞춰야 할 핵심 규칙만 요약한다. 세부 동작은 코드가 기준이며, 특히 `src/engine/promptGenerator.ts`, `src/engine/markdownParser.ts`, `src/store/workflowStore.ts`를 source of truth로 본다.

## 1. 기준 파일

- `src/engine/promptGenerator.ts`: 실제 실행 프롬프트 구조와 흐름 규칙을 만든다.
- `src/engine/markdownParser.ts`: Markdown 기반 워크플로 입력 형식을 정의한다.
- `src/store/workflowStore.ts`: 캔버스에서 지켜야 하는 구조 제약을 정의한다.
- `test-orchestration.ocloom.json`: 노드 구성 예시를 보여준다.
- `package.json`: 검증 명령(`npm run build`, `npm run lint`)의 기준이다.

## 2. 기본 구조

- 워크플로는 `orchestrator`를 메타/root 노드로 유지한다.
- `orchestrator → role`은 기본적으로 **ownership edge**로 해석한다. 이 연결은 팀 소속을 나타내며 실행 순서를 뜻하지 않는다.
- `role/context/step/decision/output` 사이의 실제 handoff와 순서는 **execution edge**로 표현한다.
- 캔버스 기본 뷰에서는 ownership edge를 숨기고, 필요할 때만 토글로 확인한다.
- 사용자는 기본적으로 execution edge만 직접 그린다. role 생성 시 ownership은 엔진이 자동으로 보장한다.
- 오케스트레이터는 전체 `mission`과 `goal`을 정의하고, 역할 간 실행 순서를 조율한다.
- 역할은 `persona`, `expertise`, `constraints`를 가진다.
- `context`는 입력 데이터, `step`은 수행 작업, `decision`은 조건 분기, `output`은 최종 출력 형식을 맡는다.

## 3. 반드시 지켜야 하는 실행 규칙

- 실행 순서는 execution edge 기준 flow order를 따른다.
- 이전 노드의 출력은 다음 노드의 입력 컨텍스트가 된다.
- 병렬 브랜치는 동시에 실행하고, 합류 지점은 필요한 입력이 모두 모일 때까지 기다린다.
- 명시된 에이전트/단계를 임의로 건너뛰거나 재배열하지 않는다.
- execution edge에 사이클이 있는 그래프는 유효하지 않다.

## 4. 설계 시 중요한 세부 기준

- 스토어의 기본 상태에는 오케스트레이터가 1개 생성되며, 수동 추가와 삭제는 막혀 있다.
- 워크플로를 불러올 때는 오케스트레이터가 없으면 자동으로 추가된다.
- legacy `.ocloom.json`처럼 edge에 `kind`가 없으면, `orchestrator → role`은 ownership으로, 나머지는 execution으로 정규화해서 로드한다.
- 프롬프트 생성 시에는 현재 그래프에서 찾은 첫 번째 오케스트레이터를 기준으로 사용한다.
- 각 role 프롬프트는 execution edge로 연결된 자신의 하위 노드만 범위로 삼아야 한다.
- 자동 정렬은 execution edge로 레이어를 계산하되, orchestrator는 항상 최상단 메타 노드로 유지한다.
- ownership edge는 디버깅/구조 확인용 보조 정보로 취급하며, 기본 시각 우선순위는 execution edge보다 낮다.
- 캔버스 연결은 drag-to-connect 외에도 `노드 클릭 → 연결 대상 노드 클릭` 방식으로 만들 수 있다.
- `Cmd/Ctrl + 클릭`은 연결이 아니라 다중 선택으로 동작한다.
- `Shift + 드래그`는 박스 선택으로 다중 노드를 선택하는 용도로 사용한다.
- 드래그 중 선택 박스는 유지하되, 선택 완료 후 남는 그룹 점선 테두리는 숨기고 선택 상태만 유지한다.
- 유효성 측면에서 코드가 직접 보장하는 핵심 제약은 중복 edge 방지와 execution graph cycle 감지다.
- 역할 간 handoff 내용과 성공 기준은 각 step의 `expectedOutput`에서 파생되므로, 이 값은 가능하면 구체적으로 적는다.

## 5. 문서/입력 작성 규칙

Markdown으로 워크플로를 표현할 때는 아래 섹션명과 필드 형식을 기준으로 작성한다.

- `## Mission`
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
- 예시는 `test-orchestration.ocloom.json`의 노드 구성 방식을 참고한다.

## 6. 검증 기준

설계나 변경 후에는 최소한 아래 두 가지를 통과 기준으로 본다.

- `npm run build`
- `npm run lint`

이 문서는 핵심 흐름만 요약한 운영 기준이다. 세부 프롬프트 포맷, 파싱 규칙, 상태 전이는 해당 코드 파일을 기준으로 확인한다.
