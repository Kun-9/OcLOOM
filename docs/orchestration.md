# 오케스트레이션 설계 기준

이 문서는 이 프로젝트의 오케스트레이션을 설계할 때 먼저 맞춰야 할 핵심 규칙만 요약한다. 세부 동작은 코드가 기준이며, 특히 `src/engine/promptGenerator.ts`, `src/engine/markdownParser.ts`, `src/store/workflowStore.ts`를 source of truth로 본다.

## 1. 기준 파일

- `src/engine/promptGenerator.ts`: 실제 실행 프롬프트 구조와 흐름 규칙을 만든다.
- `src/engine/markdownParser.ts`: Markdown 기반 워크플로 입력 형식을 정의한다.
- `src/store/workflowStore.ts`: 캔버스에서 지켜야 하는 구조 제약을 정의한다.
- `test-orchestration.ocloom.json`: 노드 구성 예시를 보여준다.
- `package.json`: 검증 명령(`npm run build`, `npm run lint`)의 기준이다.

## 2. 기본 구조

- 워크플로는 `orchestrator → role → context/step/decision/output` 흐름을 기본으로 잡는다.
- 오케스트레이터는 전체 `mission`과 `goal`을 정의하고, 역할 간 실행 순서를 조율한다.
- 역할은 `persona`, `expertise`, `constraints`를 가진다.
- `context`는 입력 데이터, `step`은 수행 작업, `decision`은 조건 분기, `output`은 최종 출력 형식을 맡는다.

## 3. 반드시 지켜야 하는 실행 규칙

- 실행 순서는 그래프의 flow order를 따른다.
- 이전 노드의 출력은 다음 노드의 입력 컨텍스트가 된다.
- 병렬 브랜치는 동시에 실행하고, 합류 지점은 필요한 입력이 모두 모일 때까지 기다린다.
- 명시된 에이전트/단계를 임의로 건너뛰거나 재배열하지 않는다.
- 사이클이 있는 그래프는 유효하지 않다.

## 4. 설계 시 중요한 세부 기준

- 스토어의 기본 상태에는 오케스트레이터가 1개 생성되며, 수동 추가와 삭제는 막혀 있다.
- 워크플로를 불러올 때는 오케스트레이터가 없으면 자동으로 추가된다.
- 프롬프트 생성 시에는 현재 그래프에서 찾은 첫 번째 오케스트레이터를 기준으로 사용한다.
- 각 role 프롬프트는 자신에게 연결된 하위 노드만 범위로 삼아야 한다.
- 유효성 측면에서 코드가 직접 보장하는 핵심 제약은 중복 edge 방지와 cycle 감지다.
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
