export type NodeType = 'input' | 'process' | 'decision' | 'output' | 'note'

export interface InputProperties {
  role: string
  context: string
  constraints: string
}

export interface ProcessProperties {
  action: string
  details: string
  examples: string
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
  | InputProperties
  | ProcessProperties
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
    case 'input':
      return { role: '', context: '', constraints: '' }
    case 'process':
      return { action: '', details: '', examples: '' }
    case 'decision':
      return { condition: '', trueBranch: '', falseBranch: '' }
    case 'output':
      return { format: '', tone: '', length: '' }
    case 'note':
      return { content: '' }
  }
}
