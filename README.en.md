# OcLoom

A visual workflow builder for AI agent orchestration.

> Korean documentation: [README.md](./README.md)

---

## Overview

OcLoom is a tool for visually designing AI agent teams — roles, contexts, and execution flows — and auto-generating prompts. Connect nodes on a React Flow canvas and get a structured, executable AI prompt.

---

## Features

### Canvas

| Feature | Description |
|---------|-------------|
| Node placement | Keyboard shortcuts show a ghost preview at cursor position; click to place |
| Auto layout | Two algorithms: BFS or longest-path layering |
| Connections | Drag node handles to create edges |
| Edit | Click a node to edit its properties in the right panel |

### Keyboard Shortcuts

| Key | Korean key | Node type |
|-----|-----------|-----------|
| `R` | `ㄱ` | Role |
| `C` | `ㅊ` | Context |
| `S` | `ㄴ` | Step |
| `D` | `ㅇ` | Decision |
| `O` | `ㅐ` | Output |
| `N` | `ㅜ` | Note |
| `Esc` | — | Cancel placement |

### Workflow Management

- **Save** — export as JSON file
- **Open** — load from JSON file
- **Export / Import** — exchange JSON via clipboard or file
- **Save as Skill** — save the current workflow as a reusable skill

### Prompt Generation

Analyzes the graph structure and auto-generates execution prompts per Role. Output includes execution order, dependencies, and handoff protocol in XML format.

---

## Node Types

| Type | Purpose |
|------|---------|
| **Orchestrator** | Defines overall mission and goal. One per workflow, fixed |
| **Role** | Agent role (persona, expertise, constraints) |
| **Context** | Input data and background information |
| **Step** | Task execution step |
| **Decision** | Conditional branch |
| **Output** | Final output format |
| **Note** | Memo / annotation |

---

## Getting Started

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

---

## Tech Stack

- **React 18** + **TypeScript**
- **Vite**
- **React Flow** — canvas and node/edge rendering
- **Zustand** — global state management
- **Tailwind CSS** — styling

---

## Project Structure

```
src/
├── components/
│   ├── canvas/       # React Flow canvas
│   └── nodes/        # Node components
├── engine/
│   ├── autoLayout.ts       # Auto layout (BFS / longest-path)
│   ├── promptGenerator.ts  # Prompt generation engine
│   └── topoSort.ts         # Topological sort (cycle detection)
├── pages/            # Page components (Canvas, Skills, Settings)
├── store/            # Zustand store
└── types/            # Core type definitions
docs/
└── orchestration.md  # Orchestration design reference
```

---

## Orchestration Design Reference

For node structure rules, execution constraints, and validation criteria, see [docs/orchestration.md](./docs/orchestration.md).
