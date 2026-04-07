import { describe, it, expect } from 'vitest'
import { parseMarkdownToWorkflow } from '../engine/markdownParser'

describe('parseMarkdownToWorkflow', () => {
  it('parses mission section into mission/goal fields (no orchestrator node)', () => {
    const md = `# PM

## Mission
Coordinate the team review

**Goal:** Find all issues`

    const { nodes, mission, goal } = parseMarkdownToWorkflow(md)
    // orchestrator 노드 생성 안 함
    expect(nodes.find((n) => (n.type as string) === 'orchestrator')).toBeUndefined()
    expect(mission).toContain('Coordinate the team review')
    expect(goal).toBe('Find all issues')
  })

  it('parses role with steps', () => {
    const md = `# Orchestrator

## Mission
Review

---

# Security Expert

## Role
**Persona:** Security analyst
**Expertise:** OWASP Top 10
**Constraints:** Focus on critical only

## Instructions
1. **Check SQL Injection**
   Scan all query parameters
2. **Check XSS**
   Review template outputs`

    const { nodes, edges, mission } = parseMarkdownToWorkflow(md)

    // mission은 전역 필드로
    expect(mission).toBe('Review')

    const role = nodes.find((n) => n.type === 'role')
    expect(role).toBeTruthy()
    expect(role!.title).toBe('Security Expert')
    expect((role!.properties as { persona: string }).persona).toBe('Security analyst')

    const steps = nodes.filter((n) => n.type === 'step')
    expect(steps).toHaveLength(2)
    expect(steps[0].title).toBe('Check SQL Injection')
    expect((steps[0].properties as { action: string }).action).toContain('Scan all query parameters')

    // Edges should connect: role -> step1 -> step2 (ownership 엣지 없음)
    expect(edges.length).toBeGreaterThanOrEqual(2)
    expect(edges.find((edge) => edge.kind === ('ownership' as never))).toBeUndefined()
    expect(edges.find((edge) => edge.target === steps[0].id)?.kind).toBe('execution')
  })

  it('parses context nodes', () => {
    const md = `# PM

## Mission
Analyze

---

# Analyst

## Role
**Persona:** Data analyst

## Context
### Sales Report
Q4 revenue data
*Source: Database*

## Instructions
1. **Analyze trends**
   Look for patterns`

    const { nodes } = parseMarkdownToWorkflow(md)
    const ctx = nodes.find((n) => n.type === 'context')
    expect(ctx).toBeTruthy()
    expect(ctx!.title).toBe('Sales Report')
    expect((ctx!.properties as { source: string }).source).toBe('Database')
  })

  it('parses output requirements', () => {
    const md = `# PM

## Mission
Write

---

# Writer

## Role
**Persona:** Tech writer

## Instructions
1. **Write docs**
   Create documentation

## Output Requirements
- **Format:** Markdown
- **Tone:** Professional
- **Length:** Detailed`

    const { nodes } = parseMarkdownToWorkflow(md)
    const output = nodes.find((n) => n.type === 'output')
    expect(output).toBeTruthy()
    expect((output!.properties as { format: string }).format).toBe('Markdown')
    expect((output!.properties as { tone: string }).tone).toBe('Professional')
  })

  it('parses multiple roles in parallel', () => {
    const md = `# PM

## Mission
Multi-review

---

# Security

## Role
**Persona:** Security expert

## Instructions
1. **Check vulns**
   Find vulnerabilities

---

# Performance

## Role
**Persona:** Perf engineer

## Instructions
1. **Check perf**
   Find bottlenecks`

    const { nodes, mission } = parseMarkdownToWorkflow(md)
    const roles = nodes.filter((n) => n.type === 'role')
    expect(roles).toHaveLength(2)
    expect(roles[0].title).toBe('Security')
    expect(roles[1].title).toBe('Performance')
    expect(mission).toBe('Multi-review')
  })

  it('returns empty mission/goal when no mission section present', () => {
    const md = `# Security

## Role
**Persona:** Security analyst

## Instructions
1. **Check vulns**
   Find vulnerabilities`

    const { mission, goal } = parseMarkdownToWorkflow(md)
    expect(mission).toBe('')
    expect(goal).toBe('')
  })
})
