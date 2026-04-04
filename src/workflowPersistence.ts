import type { DraftWorkflowSnapshot, ExecutionMode, Skill, WorkflowEdge, WorkflowNode, WorkflowSnapshotData } from './types'

export const DRAFT_STORAGE_KEY = 'ocloom-draft'
export const DEFAULT_WORKFLOW_NAME = 'Untitled'
const DEFAULT_EXECUTION_MODE: ExecutionMode = 'claude-team'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPosition(value: unknown): value is { x: number; y: number } {
  if (!isRecord(value)) return false
  return typeof value.x === 'number' && typeof value.y === 'number'
}

function isWorkflowNode(value: unknown): value is WorkflowNode {
  if (!isRecord(value)) return false

  return typeof value.id === 'string'
    && typeof value.type === 'string'
    && typeof value.title === 'string'
    && typeof value.description === 'string'
    && isRecord(value.properties)
    && isPosition(value.position)
}

function isWorkflowEdge(value: unknown): value is WorkflowEdge {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' && typeof value.source === 'string' && typeof value.target === 'string'
}

function isExecutionMode(value: unknown): value is ExecutionMode {
  return value === 'claude-team' || value === 'sub-agent'
}

function sanitizeWorkflowName(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value : fallback
}

function stripWorkflowFileExtension(fileName: string): string {
  return fileName.replace(/\.ocloom\.json$|\.json$/i, '') || DEFAULT_WORKFLOW_NAME
}

export function deriveNodeCounter(nodes: WorkflowNode[], fallback = 0): number {
  return nodes.reduce((maxCounter, node) => {
    const match = node.id.match(/^node-(\d+)$/)
    if (!match) return maxCounter

    const counter = Number(match[1])
    return Number.isFinite(counter) ? Math.max(maxCounter, counter) : maxCounter
  }, fallback)
}

export function isDefaultWorkflowSnapshot(snapshot: WorkflowSnapshotData): boolean {
  if (snapshot.workflowName !== DEFAULT_WORKFLOW_NAME) return false
  if (snapshot.nodeCounter !== 0) return false
  if (snapshot.nodes.length !== 1 || snapshot.edges.length !== 0) return false

  const [node] = snapshot.nodes
  if (!node || node.type !== 'orchestrator') return false

  return node.id === 'orchestrator'
    && node.title === 'Orchestrator'
    && node.description === ''
    && isPosition(node.position)
    && node.position.x === 300
    && node.position.y === 30
    && 'mission' in node.properties
    && 'goal' in node.properties
    && node.properties.mission === ''
    && node.properties.goal === ''
}

export function writeDraftSnapshot(snapshot: WorkflowSnapshotData) {
  const draft: DraftWorkflowSnapshot = {
    ...snapshot,
    savedAt: new Date().toISOString(),
  }

  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
  }
}

export function clearDraftSnapshot() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
  }
}

export function readDraftSnapshot(): DraftWorkflowSnapshot | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed)) return null
    if (!Array.isArray(parsed.nodes) || !parsed.nodes.every(isWorkflowNode)) return null
    if (!Array.isArray(parsed.edges) || !parsed.edges.every(isWorkflowEdge)) return null
    if (typeof parsed.savedAt !== 'string') return null

    return {
      nodes: parsed.nodes,
      edges: parsed.edges,
      workflowName: sanitizeWorkflowName(parsed.workflowName, DEFAULT_WORKFLOW_NAME),
      nodeCounter: typeof parsed.nodeCounter === 'number'
        ? parsed.nodeCounter
        : deriveNodeCounter(parsed.nodes),
      executionMode: isExecutionMode(parsed.executionMode)
        ? parsed.executionMode
        : DEFAULT_EXECUTION_MODE,
      savedAt: parsed.savedAt,
    }
  } catch {
    clearDraftSnapshot()
    return null
  }
}

export function buildImportedWorkflowSnapshot(
  value: unknown,
  fileName: string,
  fallbackExecutionMode: ExecutionMode,
): WorkflowSnapshotData | null {
  if (!isRecord(value)) return null
  if (!Array.isArray(value.nodes) || !value.nodes.every(isWorkflowNode)) return null
  if (!Array.isArray(value.edges) || !value.edges.every(isWorkflowEdge)) return null

  return {
    nodes: value.nodes,
    edges: value.edges,
    workflowName: sanitizeWorkflowName(value.workflowName ?? value.name, stripWorkflowFileExtension(fileName)),
    nodeCounter: typeof value.nodeCounter === 'number' ? value.nodeCounter : deriveNodeCounter(value.nodes),
    executionMode: isExecutionMode(value.executionMode) ? value.executionMode : fallbackExecutionMode,
  }
}

export function buildSkillWorkflowSnapshot(skill: Skill, fallbackExecutionMode: ExecutionMode): WorkflowSnapshotData {
  return {
    nodes: skill.workflow.nodes,
    edges: skill.workflow.edges,
    workflowName: skill.workflow.name || skill.name,
    nodeCounter: typeof skill.workflow.nodeCounter === 'number'
      ? skill.workflow.nodeCounter
      : deriveNodeCounter(skill.workflow.nodes),
    executionMode: isExecutionMode(skill.workflow.executionMode)
      ? skill.workflow.executionMode
      : isExecutionMode(skill.executionMode)
        ? skill.executionMode
        : fallbackExecutionMode,
  }
}
