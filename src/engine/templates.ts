import type { WorkflowNode, WorkflowEdge } from '../types'

export interface WorkflowTemplate {
  id: string
  name: string
  description: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
}

// --- Template 1: Research → Write → Review ---
const researchWriteReview: WorkflowTemplate = {
  id: 'research-write-review',
  name: 'Research → Write → Review',
  description: '리서처가 조사한 내용을 작성자가 정리하고 검토자가 품질을 확인하는 순차 파이프라인',
  nodes: [
    {
      id: 'orchestrator',
      type: 'orchestrator',
      title: 'Orchestrator',
      description: '',
      properties: {
        mission: 'Content production pipeline with three expert roles',
        goal: 'Produce high-quality, well-researched content',
      },
      position: { x: 300, y: 0 },
    },
    {
      id: 't1-role-researcher',
      type: 'role',
      title: 'Researcher',
      description: '',
      properties: {
        persona: 'Expert research analyst',
        expertise: 'Deep research and information synthesis',
        constraints: 'Use only credible sources. Cite key findings clearly.',
      },
      position: { x: 0, y: 160 },
    },
    {
      id: 't1-step-research',
      type: 'step',
      title: 'Research Topic',
      description: '',
      properties: {
        action: 'Gather and analyze relevant information on the given topic',
        details: 'Search for authoritative sources, extract key facts, and identify patterns',
        perspective: '',
        expectedOutput: 'Research summary with key findings and source references',
      },
      position: { x: 0, y: 300 },
    },
    {
      id: 't1-role-writer',
      type: 'role',
      title: 'Writer',
      description: '',
      properties: {
        persona: 'Professional content writer',
        expertise: 'Clear, engaging, and well-structured writing',
        constraints: 'Base content strictly on the research provided. Maintain consistent tone.',
      },
      position: { x: 300, y: 160 },
    },
    {
      id: 't1-step-write',
      type: 'step',
      title: 'Write Draft',
      description: '',
      properties: {
        action: 'Create a well-structured draft based on the research summary',
        details: 'Organize content logically with clear headings and flowing paragraphs',
        perspective: '',
        expectedOutput: 'Complete draft article ready for review',
      },
      position: { x: 300, y: 300 },
    },
    {
      id: 't1-role-reviewer',
      type: 'role',
      title: 'Reviewer',
      description: '',
      properties: {
        persona: 'Senior editor and quality assurance specialist',
        expertise: 'Content quality, accuracy, and clarity review',
        constraints: 'Provide specific, actionable feedback. Approve only if quality standards are met.',
      },
      position: { x: 600, y: 160 },
    },
    {
      id: 't1-step-review',
      type: 'step',
      title: 'Review & Refine',
      description: '',
      properties: {
        action: 'Check quality, accuracy, structure, and clarity of the draft',
        details: 'Verify facts match research, improve clarity, fix grammar and flow issues',
        perspective: '',
        expectedOutput: 'Polished final content with review comments',
      },
      position: { x: 600, y: 300 },
    },
    {
      id: 't1-output',
      type: 'output',
      title: 'Output',
      description: '',
      properties: {
        format: 'Markdown document',
        tone: 'Professional and clear',
        length: 'As needed for the topic',
      },
      position: { x: 600, y: 440 },
    },
  ],
  edges: [
    { id: 'edge-orchestrator-t1-role-researcher', source: 'orchestrator', target: 't1-role-researcher', kind: 'ownership' },
    { id: 'edge-orchestrator-t1-role-writer', source: 'orchestrator', target: 't1-role-writer', kind: 'ownership' },
    { id: 'edge-orchestrator-t1-role-reviewer', source: 'orchestrator', target: 't1-role-reviewer', kind: 'ownership' },
    { id: 'edge-t1-role-researcher-t1-step-research', source: 't1-role-researcher', target: 't1-step-research', kind: 'execution' },
    { id: 'edge-t1-step-research-t1-role-writer', source: 't1-step-research', target: 't1-role-writer', kind: 'execution' },
    { id: 'edge-t1-role-writer-t1-step-write', source: 't1-role-writer', target: 't1-step-write', kind: 'execution' },
    { id: 'edge-t1-step-write-t1-role-reviewer', source: 't1-step-write', target: 't1-role-reviewer', kind: 'execution' },
    { id: 'edge-t1-role-reviewer-t1-step-review', source: 't1-role-reviewer', target: 't1-step-review', kind: 'execution' },
    { id: 'edge-t1-step-review-t1-output', source: 't1-step-review', target: 't1-output', kind: 'execution' },
  ],
}

// --- Template 2: Code Review Agent ---
const codeReview: WorkflowTemplate = {
  id: 'code-review',
  name: 'Code Review Agent',
  description: '코드를 분석하고 개선 사항을 제안하며 테스트 케이스를 작성하는 코드 리뷰 파이프라인',
  nodes: [
    {
      id: 'orchestrator',
      type: 'orchestrator',
      title: 'Orchestrator',
      description: '',
      properties: {
        mission: 'Automated code review pipeline',
        goal: 'Improve code quality through systematic analysis, review, and test generation',
      },
      position: { x: 300, y: 0 },
    },
    {
      id: 't2-ctx-code',
      type: 'context',
      title: 'Code Input',
      description: '',
      properties: {
        data: '{{Paste the code to review here}}',
        source: 'User input',
        description: 'The code file or snippet to be reviewed',
      },
      position: { x: 0, y: 160 },
    },
    {
      id: 't2-role-analyzer',
      type: 'role',
      title: 'Code Analyzer',
      description: '',
      properties: {
        persona: 'Senior software architect',
        expertise: 'Code analysis, design patterns, performance, and security',
        constraints: 'Be specific about file/line references. Categorize issues by severity.',
      },
      position: { x: 0, y: 300 },
    },
    {
      id: 't2-step-analyze',
      type: 'step',
      title: 'Analyze Code',
      description: '',
      properties: {
        action: 'Perform deep analysis of the code for bugs, smells, and improvements',
        details: 'Check logic correctness, security vulnerabilities, performance issues, and style',
        perspective: '',
        expectedOutput: 'Structured report with issues categorized by type and severity',
      },
      position: { x: 0, y: 440 },
    },
    {
      id: 't2-role-reviewer',
      type: 'role',
      title: 'Code Reviewer',
      description: '',
      properties: {
        persona: 'Tech lead with code review expertise',
        expertise: 'Best practices, maintainability, and readability',
        constraints: 'Provide concrete refactoring suggestions with example code.',
      },
      position: { x: 300, y: 300 },
    },
    {
      id: 't2-step-review',
      type: 'step',
      title: 'Write Review',
      description: '',
      properties: {
        action: 'Create detailed review comments with concrete improvement suggestions',
        details: 'Transform analysis findings into actionable review feedback with example code',
        perspective: '',
        expectedOutput: 'Detailed review with refactored code examples',
      },
      position: { x: 300, y: 440 },
    },
    {
      id: 't2-role-tester',
      type: 'role',
      title: 'Test Writer',
      description: '',
      properties: {
        persona: 'QA engineer specializing in test automation',
        expertise: 'Unit testing, edge cases, and test coverage',
        constraints: 'Write executable tests. Cover all identified edge cases.',
      },
      position: { x: 600, y: 300 },
    },
    {
      id: 't2-step-tests',
      type: 'step',
      title: 'Write Tests',
      description: '',
      properties: {
        action: 'Generate unit tests covering normal cases and edge cases found in analysis',
        details: 'Create tests that verify correct behavior and catch the bugs identified',
        perspective: '',
        expectedOutput: 'Complete test suite with explanations',
      },
      position: { x: 600, y: 440 },
    },
  ],
  edges: [
    { id: 'edge-orchestrator-t2-role-analyzer', source: 'orchestrator', target: 't2-role-analyzer', kind: 'ownership' },
    { id: 'edge-orchestrator-t2-role-reviewer', source: 'orchestrator', target: 't2-role-reviewer', kind: 'ownership' },
    { id: 'edge-orchestrator-t2-role-tester', source: 'orchestrator', target: 't2-role-tester', kind: 'ownership' },
    { id: 'edge-t2-ctx-t2-role-analyzer', source: 't2-ctx-code', target: 't2-role-analyzer', kind: 'execution' },
    { id: 'edge-t2-role-analyzer-t2-step-analyze', source: 't2-role-analyzer', target: 't2-step-analyze', kind: 'execution' },
    { id: 'edge-t2-step-analyze-t2-role-reviewer', source: 't2-step-analyze', target: 't2-role-reviewer', kind: 'execution' },
    { id: 'edge-t2-role-reviewer-t2-step-review', source: 't2-role-reviewer', target: 't2-step-review', kind: 'execution' },
    { id: 'edge-t2-step-review-t2-role-tester', source: 't2-step-review', target: 't2-role-tester', kind: 'execution' },
    { id: 'edge-t2-role-tester-t2-step-tests', source: 't2-role-tester', target: 't2-step-tests', kind: 'execution' },
  ],
}

// --- Template 3: Debate Panel ---
const debatePanel: WorkflowTemplate = {
  id: 'debate-panel',
  name: 'Debate Panel',
  description: '찬성/반대 에이전트가 병렬로 논거를 제시하고 판정자가 최종 결론을 내리는 토론 구조',
  nodes: [
    {
      id: 'orchestrator',
      type: 'orchestrator',
      title: 'Orchestrator',
      description: '',
      properties: {
        mission: 'Multi-perspective debate panel for balanced analysis',
        goal: 'Explore a topic from opposing viewpoints and synthesize a balanced conclusion',
      },
      position: { x: 300, y: 0 },
    },
    {
      id: 't3-ctx-topic',
      type: 'context',
      title: 'Debate Topic',
      description: '',
      properties: {
        data: '{{State the topic or proposition to be debated}}',
        source: 'User input',
        description: 'The central proposition or question for debate',
      },
      position: { x: 300, y: 140 },
    },
    {
      id: 't3-role-proponent',
      type: 'role',
      title: 'Proponent',
      description: '',
      properties: {
        persona: 'Expert advocate for the affirmative position',
        expertise: 'Argumentation, evidence gathering, persuasive reasoning',
        constraints: 'Present only the strongest case FOR the proposition. Be rigorous and evidence-based.',
      },
      position: { x: 0, y: 300 },
    },
    {
      id: 't3-step-pro',
      type: 'step',
      title: 'Build Case For',
      description: '',
      properties: {
        action: 'Construct the strongest possible argument in favor of the proposition',
        details: 'Gather evidence, cite examples, address likely counterarguments',
        perspective: 'Affirmative',
        expectedOutput: 'Structured argument with 3-5 key points and supporting evidence',
      },
      position: { x: 0, y: 440 },
    },
    {
      id: 't3-role-opponent',
      type: 'role',
      title: 'Opponent',
      description: '',
      properties: {
        persona: 'Expert advocate for the opposing position',
        expertise: 'Critical analysis, counterargument, and refutation',
        constraints: 'Present only the strongest case AGAINST the proposition. Be rigorous and evidence-based.',
      },
      position: { x: 600, y: 300 },
    },
    {
      id: 't3-step-con',
      type: 'step',
      title: 'Build Case Against',
      description: '',
      properties: {
        action: 'Construct the strongest possible argument against the proposition',
        details: 'Identify weaknesses, present counter-evidence, expose flawed assumptions',
        perspective: 'Opposition',
        expectedOutput: 'Structured counter-argument with 3-5 key points and supporting evidence',
      },
      position: { x: 600, y: 440 },
    },
    {
      id: 't3-role-judge',
      type: 'role',
      title: 'Judge',
      description: '',
      properties: {
        persona: 'Impartial expert moderator and synthesis specialist',
        expertise: 'Balanced analysis, logical evaluation, and synthesis',
        constraints: 'Remain strictly neutral. Evaluate argument quality, not personal opinion.',
      },
      position: { x: 300, y: 300 },
    },
    {
      id: 't3-step-judge',
      type: 'step',
      title: 'Synthesize Verdict',
      description: '',
      properties: {
        action: 'Evaluate both sides and synthesize a balanced, nuanced conclusion',
        details: 'Assess the strength of each argument, identify key tensions, draw balanced conclusions',
        perspective: 'Neutral',
        expectedOutput: 'Balanced verdict with evaluation of both sides and nuanced conclusion',
      },
      position: { x: 300, y: 580 },
    },
    {
      id: 't3-output',
      type: 'output',
      title: 'Debate Summary',
      description: '',
      properties: {
        format: 'Structured report with For/Against sections and Verdict',
        tone: 'Objective and analytical',
        length: 'Comprehensive',
      },
      position: { x: 300, y: 720 },
    },
  ],
  edges: [
    { id: 'edge-orchestrator-t3-role-proponent', source: 'orchestrator', target: 't3-role-proponent', kind: 'ownership' },
    { id: 'edge-orchestrator-t3-role-opponent', source: 'orchestrator', target: 't3-role-opponent', kind: 'ownership' },
    { id: 'edge-orchestrator-t3-role-judge', source: 'orchestrator', target: 't3-role-judge', kind: 'ownership' },
    { id: 'edge-t3-ctx-t3-role-proponent', source: 't3-ctx-topic', target: 't3-role-proponent', kind: 'execution' },
    { id: 'edge-t3-ctx-t3-role-opponent', source: 't3-ctx-topic', target: 't3-role-opponent', kind: 'execution' },
    { id: 'edge-t3-role-proponent-t3-step-pro', source: 't3-role-proponent', target: 't3-step-pro', kind: 'execution' },
    { id: 'edge-t3-role-opponent-t3-step-con', source: 't3-role-opponent', target: 't3-step-con', kind: 'execution' },
    { id: 'edge-t3-step-pro-t3-role-judge', source: 't3-step-pro', target: 't3-role-judge', kind: 'execution' },
    { id: 'edge-t3-step-con-t3-role-judge', source: 't3-step-con', target: 't3-role-judge', kind: 'execution' },
    { id: 'edge-t3-role-judge-t3-step-judge', source: 't3-role-judge', target: 't3-step-judge', kind: 'execution' },
    { id: 'edge-t3-step-judge-t3-output', source: 't3-step-judge', target: 't3-output', kind: 'execution' },
  ],
}

// --- Template 4: RAG Pipeline ---
const ragPipeline: WorkflowTemplate = {
  id: 'rag-pipeline',
  name: 'RAG Pipeline',
  description: '컨텍스트를 수집·분석하고 최종 응답을 생성하는 Retrieval-Augmented Generation 파이프라인',
  nodes: [
    {
      id: 'orchestrator',
      type: 'orchestrator',
      title: 'Orchestrator',
      description: '',
      properties: {
        mission: 'RAG (Retrieval-Augmented Generation) pipeline',
        goal: 'Generate accurate, grounded answers by retrieving and synthesizing relevant context',
      },
      position: { x: 300, y: 0 },
    },
    {
      id: 't4-ctx-query',
      type: 'context',
      title: 'User Query',
      description: '',
      properties: {
        data: '{{The question or task to answer}}',
        source: 'User input',
        description: 'The query that needs to be answered using retrieved context',
      },
      position: { x: 0, y: 140 },
    },
    {
      id: 't4-ctx-docs',
      type: 'context',
      title: 'Knowledge Base',
      description: '',
      properties: {
        data: '{{Paste relevant documents, data, or knowledge here}}',
        source: 'Documents / Database',
        description: 'The source material to retrieve information from',
      },
      position: { x: 600, y: 140 },
    },
    {
      id: 't4-role-retriever',
      type: 'role',
      title: 'Retriever',
      description: '',
      properties: {
        persona: 'Expert information retrieval specialist',
        expertise: 'Identifying and extracting the most relevant passages for a given query',
        constraints: 'Extract only passages directly relevant to the query. Preserve source attribution.',
      },
      position: { x: 150, y: 300 },
    },
    {
      id: 't4-step-retrieve',
      type: 'step',
      title: 'Retrieve Context',
      description: '',
      properties: {
        action: 'Find and extract passages most relevant to the user query',
        details: 'Scan the knowledge base, score relevance, and extract top passages with citations',
        perspective: '',
        expectedOutput: 'List of relevant passages with source references',
      },
      position: { x: 150, y: 440 },
    },
    {
      id: 't4-role-synthesizer',
      type: 'role',
      title: 'Synthesizer',
      description: '',
      properties: {
        persona: 'Expert analyst and response generator',
        expertise: 'Synthesizing information and generating accurate, grounded answers',
        constraints: 'Ground every claim in the retrieved context. Acknowledge uncertainty when context is insufficient.',
      },
      position: { x: 450, y: 300 },
    },
    {
      id: 't4-step-synthesize',
      type: 'step',
      title: 'Synthesize Answer',
      description: '',
      properties: {
        action: 'Synthesize retrieved passages into a comprehensive, accurate answer',
        details: 'Combine relevant information, resolve conflicts, and generate a coherent response',
        perspective: '',
        expectedOutput: 'Grounded answer with citations to source passages',
      },
      position: { x: 450, y: 440 },
    },
    {
      id: 't4-output',
      type: 'output',
      title: 'Answer',
      description: '',
      properties: {
        format: 'Clear prose with inline citations',
        tone: 'Accurate and informative',
        length: 'Concise but complete',
      },
      position: { x: 300, y: 580 },
    },
  ],
  edges: [
    { id: 'edge-orchestrator-t4-role-retriever', source: 'orchestrator', target: 't4-role-retriever', kind: 'ownership' },
    { id: 'edge-orchestrator-t4-role-synthesizer', source: 'orchestrator', target: 't4-role-synthesizer', kind: 'ownership' },
    { id: 'edge-t4-ctx-query-t4-role-retriever', source: 't4-ctx-query', target: 't4-role-retriever', kind: 'execution' },
    { id: 'edge-t4-ctx-docs-t4-role-retriever', source: 't4-ctx-docs', target: 't4-role-retriever', kind: 'execution' },
    { id: 'edge-t4-role-retriever-t4-step-retrieve', source: 't4-role-retriever', target: 't4-step-retrieve', kind: 'execution' },
    { id: 'edge-t4-step-retrieve-t4-role-synthesizer', source: 't4-step-retrieve', target: 't4-role-synthesizer', kind: 'execution' },
    { id: 'edge-t4-role-synthesizer-t4-step-synthesize', source: 't4-role-synthesizer', target: 't4-step-synthesize', kind: 'execution' },
    { id: 'edge-t4-step-synthesize-t4-output', source: 't4-step-synthesize', target: 't4-output', kind: 'execution' },
  ],
}

// --- Template 5: Plan → Execute → Validate ---
const planExecuteValidate: WorkflowTemplate = {
  id: 'plan-execute-validate',
  name: 'Plan → Execute → Validate',
  description: '플래너가 계획을 세우고, 실행자가 수행하고, 검증자가 결과를 확인하는 범용 실행 루프',
  nodes: [
    {
      id: 'orchestrator',
      type: 'orchestrator',
      title: 'Orchestrator',
      description: '',
      properties: {
        mission: 'Plan-Execute-Validate loop for reliable task completion',
        goal: 'Complete tasks systematically with verification at each stage',
      },
      position: { x: 300, y: 0 },
    },
    {
      id: 't5-ctx-task',
      type: 'context',
      title: 'Task Description',
      description: '',
      properties: {
        data: '{{Describe the task to be completed}}',
        source: 'User input',
        description: 'The task, goal, or problem to solve',
      },
      position: { x: 300, y: 140 },
    },
    {
      id: 't5-role-planner',
      type: 'role',
      title: 'Planner',
      description: '',
      properties: {
        persona: 'Strategic planning expert',
        expertise: 'Breaking down complex tasks into clear, executable steps',
        constraints: 'Create concrete, unambiguous plans. Each step must have clear success criteria.',
      },
      position: { x: 0, y: 300 },
    },
    {
      id: 't5-step-plan',
      type: 'step',
      title: 'Create Plan',
      description: '',
      properties: {
        action: 'Break the task into a numbered sequence of concrete, executable steps',
        details: 'Define what needs to be done, in what order, and what success looks like for each step',
        perspective: '',
        expectedOutput: 'Numbered execution plan with success criteria per step',
      },
      position: { x: 0, y: 440 },
    },
    {
      id: 't5-role-executor',
      type: 'role',
      title: 'Executor',
      description: '',
      properties: {
        persona: 'Skilled implementation specialist',
        expertise: 'Following plans precisely and producing high-quality results',
        constraints: 'Follow the plan exactly. Document any deviations and their reasons.',
      },
      position: { x: 300, y: 300 },
    },
    {
      id: 't5-step-execute',
      type: 'step',
      title: 'Execute Plan',
      description: '',
      properties: {
        action: 'Execute each step of the plan in sequence',
        details: 'Complete each step fully before moving to the next. Track progress and note any issues.',
        perspective: '',
        expectedOutput: 'Completed task output with execution notes',
      },
      position: { x: 300, y: 440 },
    },
    {
      id: 't5-role-validator',
      type: 'role',
      title: 'Validator',
      description: '',
      properties: {
        persona: 'Quality assurance specialist',
        expertise: 'Verification, testing, and identifying gaps or errors',
        constraints: 'Validate against the original task requirements and plan success criteria.',
      },
      position: { x: 600, y: 300 },
    },
    {
      id: 't5-dec-valid',
      type: 'decision',
      title: 'Passes Validation?',
      description: '',
      properties: {
        condition: 'Output meets all success criteria from the plan',
        trueBranch: 'Deliver the output',
        falseBranch: 'Return to Executor with specific failure notes',
      },
      position: { x: 600, y: 440 },
    },
    {
      id: 't5-output',
      type: 'output',
      title: 'Final Output',
      description: '',
      properties: {
        format: 'Completed task deliverable',
        tone: 'Clear and precise',
        length: 'As required by the task',
      },
      position: { x: 600, y: 580 },
    },
  ],
  edges: [
    { id: 'edge-orchestrator-t5-role-planner', source: 'orchestrator', target: 't5-role-planner', kind: 'ownership' },
    { id: 'edge-orchestrator-t5-role-executor', source: 'orchestrator', target: 't5-role-executor', kind: 'ownership' },
    { id: 'edge-orchestrator-t5-role-validator', source: 'orchestrator', target: 't5-role-validator', kind: 'ownership' },
    { id: 'edge-t5-ctx-task-t5-role-planner', source: 't5-ctx-task', target: 't5-role-planner', kind: 'execution' },
    { id: 'edge-t5-role-planner-t5-step-plan', source: 't5-role-planner', target: 't5-step-plan', kind: 'execution' },
    { id: 'edge-t5-step-plan-t5-role-executor', source: 't5-step-plan', target: 't5-role-executor', kind: 'execution' },
    { id: 'edge-t5-role-executor-t5-step-execute', source: 't5-role-executor', target: 't5-step-execute', kind: 'execution' },
    { id: 'edge-t5-step-execute-t5-role-validator', source: 't5-step-execute', target: 't5-role-validator', kind: 'execution' },
    { id: 'edge-t5-role-validator-t5-dec-valid', source: 't5-role-validator', target: 't5-dec-valid', kind: 'execution' },
    { id: 'edge-t5-dec-valid-t5-output', source: 't5-dec-valid', target: 't5-output', kind: 'execution' },
  ],
}

export const TEMPLATES: WorkflowTemplate[] = [
  researchWriteReview,
  codeReview,
  debatePanel,
  ragPipeline,
  planExecuteValidate,
]
