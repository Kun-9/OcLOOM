export type NodeType = 'orchestrator' | 'role' | 'context' | 'step' | 'decision' | 'output' | 'note'
export type WorkflowEdgeKind = 'ownership' | 'execution' | 'feedback'
export type EdgeStyle = 'bezier' | 'smoothstep' | 'step' | 'straight'

export interface OrchestratorProperties {
  mission: string
  goal: string
}

export interface RoleProperties {
  persona: string
  expertise: string
  constraints: string
}

export interface ContextProperties {
  data: string
  source: string
  description: string
}

export interface StepProperties {
  action: string
  details: string
  perspective: string
  expectedOutput: string
}

export interface DecisionProperties {
  condition: string
  trueBranch: string
  falseBranch: string
}

export interface OutputProperties {
  format: string
  tone: string
  length: string
}

export interface NoteProperties {
  content: string
}

export type NodeProperties =
  | OrchestratorProperties
  | RoleProperties
  | ContextProperties
  | StepProperties
  | DecisionProperties
  | OutputProperties
  | NoteProperties

export interface WorkflowNode {
  id: string
  type: NodeType
  title: string
  description: string
  properties: NodeProperties
  position: { x: number; y: number }
}

export interface WorkflowEdge {
  id: string
  source: string
  target: string
  kind?: WorkflowEdgeKind
  label?: string
  maxIterations?: number  // feedback 전용, 기본값 3
}

export type ExecutionMode = 'claude-team' | 'sub-agent'

export interface WorkflowSnapshotData {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  workflowName: string
  nodeCounter: number
  executionMode: ExecutionMode
}

export interface DraftWorkflowSnapshot extends WorkflowSnapshotData {
  savedAt: string
}

export function inferWorkflowEdgeKind(
  edge: Pick<WorkflowEdge, 'source' | 'target'>,
  nodes: WorkflowNode[],
): WorkflowEdgeKind {
  const sourceNode = nodes.find((node) => node.id === edge.source)
  const targetNode = nodes.find((node) => node.id === edge.target)

  if (sourceNode?.type === 'orchestrator' && targetNode?.type === 'role') {
    return 'ownership'
  }

  return 'execution'
}

export function normalizeWorkflowEdge(edge: WorkflowEdge, nodes: WorkflowNode[]): WorkflowEdge {
  return {
    ...edge,
    kind: edge.kind ?? inferWorkflowEdgeKind(edge, nodes),
  }
}

export function normalizeWorkflowEdges(edges: WorkflowEdge[], nodes: WorkflowNode[]): WorkflowEdge[] {
  return edges.map((edge) => normalizeWorkflowEdge(edge, nodes))
}

export interface Workflow {
  id: string
  name: string
  description: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  nodeCounter?: number
  executionMode?: ExecutionMode
  createdAt: string
  updatedAt: string
}

export interface Skill {
  id: string
  name: string
  description: string
  category: string
  executionMode: ExecutionMode
  workflow: Workflow
  createdAt: string
}

export function createDefaultProperties(type: NodeType): NodeProperties {
  switch (type) {
    case 'orchestrator':
      return { mission: '', goal: '' }
    case 'role':
      return { persona: '', expertise: '', constraints: '' }
    case 'context':
      return { data: '', source: '', description: '' }
    case 'step':
      return { action: '', details: '', perspective: '', expectedOutput: '' }
    case 'decision':
      return { condition: '', trueBranch: '', falseBranch: '' }
    case 'output':
      return { format: '', tone: '', length: '' }
    case 'note':
      return { content: '' }
  }
}
