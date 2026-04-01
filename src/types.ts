export type NodeType = 'orchestrator' | 'role' | 'context' | 'step' | 'decision' | 'output' | 'note'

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
  label?: string
}

export interface Workflow {
  id: string
  name: string
  description: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  createdAt: string
  updatedAt: string
}

export interface Skill {
  id: string
  name: string
  description: string
  category: string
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
