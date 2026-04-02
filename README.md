# OcLoom

AI 에이전트 오케스트레이션을 위한 비주얼 워크플로 빌더.

> 영문 문서: [README.en.md](./README.en.md)

---

## 개요

OcLoom은 AI 에이전트 팀의 역할, 컨텍스트, 실행 흐름을 시각적으로 설계하고 프롬프트를 자동 생성하는 도구입니다. React Flow 기반 캔버스에서 노드를 연결하면, 실행 가능한 AI 프롬프트 구조가 만들어집니다.

---

## 주요 기능

### 캔버스

| 기능 | 설명 |
|------|------|
| 노드 배치 | 키보드 단축키로 커서 위치에 고스트 노드 미리보기 후 클릭 배치 |
| 자동 정렬 | BFS / 최장경로 두 가지 알고리즘으로 노드 계층 자동 배치 |
| 연결 | 노드 핸들을 드래그해 엣지 연결 |
| 선택 / 편집 | 노드 클릭 시 우측 속성 패널에서 내용 편집 |

### 키보드 단축키

| 키 | 한글 키 | 노드 타입 |
|----|---------|----------|
| `R` | `ㄱ` | Role |
| `C` | `ㅊ` | Context |
| `S` | `ㄴ` | Step |
| `D` | `ㅇ` | Decision |
| `O` | `ㅐ` | Output |
| `N` | `ㅜ` | Note |
| `Esc` | — | 배치 취소 |

### 워크플로 관리

- **Save** — JSON 파일로 저장
- **Open** — JSON 파일 불러오기
- **Export / Import** — 클립보드 또는 파일로 JSON 교환
- **Save as Skill** — 현재 워크플로를 스킬로 저장

### 프롬프트 생성

그래프 구조를 분석해 각 Role별 실행 프롬프트를 자동 생성합니다. 실행 순서, 의존성, 핸드오프 프로토콜이 XML 구조로 출력됩니다.

---

## 노드 타입

| 타입 | 역할 |
|------|------|
| **Orchestrator** | 전체 미션과 목표 정의. 워크플로당 1개 고정 |
| **Role** | 에이전트 역할 (페르소나, 전문성, 제약) |
| **Context** | 입력 데이터 및 배경 정보 |
| **Step** | 수행 작업 단계 |
| **Decision** | 조건 분기 |
| **Output** | 최종 산출물 형식 |
| **Note** | 메모 |

---

## 시작하기

```bash
npm install
npm run dev
```

빌드:

```bash
npm run build
```

---

## 기술 스택

- **React 18** + **TypeScript**
- **Vite**
- **React Flow** — 캔버스 및 노드/엣지 렌더링
- **Zustand** — 전역 상태 관리
- **Tailwind CSS** — 스타일링

---

## 프로젝트 구조

```
src/
├── components/
│   ├── canvas/       # React Flow 캔버스
│   └── nodes/        # 노드 컴포넌트들
├── engine/
│   ├── autoLayout.ts       # 자동 레이아웃 (BFS / 최장경로)
│   ├── promptGenerator.ts  # 프롬프트 생성 엔진
│   └── topoSort.ts         # 위상 정렬 (사이클 감지)
├── pages/            # 페이지 컴포넌트 (Canvas, Skills, Settings)
├── store/            # Zustand 스토어
└── types/            # 핵심 타입 정의
docs/
└── orchestration.md  # 오케스트레이션 설계 기준
```

---

## 오케스트레이션 설계 기준

노드 구조, 실행 규칙, 검증 기준은 [docs/orchestration.md](./docs/orchestration.md)를 참고하세요.
