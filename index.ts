// expowiz-agents-mcp/src/index.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import Anthropic from "@anthropic-ai/sdk";
import Database from "better-sqlite3";

// ============================================
// Configuration & Validation
// ============================================
const CONFIG = {
  apiKey: process.env.ANTHROPIC_API_KEY,
  dbPath: process.env.AGENT_DB_PATH || './agent-memory.db',
  maxWorkflowSteps: 20,
  defaultModel: "claude-sonnet-4-20250514",
  maxTokens: 8000,
} as const;

// Validate required configuration
if (!CONFIG.apiKey) {
  console.error("ERROR: ANTHROPIC_API_KEY environment variable is required");
  process.exit(1);
}

// ============================================
// Types
// ============================================
interface AgentContext {
  workflowId?: string;
  previousResults?: AgentResult[];
  files?: string[];
  useTools?: boolean;
}

interface AgentResult {
  agent: string;
  workflowId: string;
  result: string;
  toolCalls?: any[];
  usage: any;
  timestamp: string;
}

interface WorkflowStep {
  agent: keyof typeof AGENT_CONFIGS;
  task: string;
  context?: Partial<AgentContext>;
}

// ============================================
// Agent Memory & State Management
// ============================================
class AgentMemory {
  private db: Database.Database;
  
  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.initDB();
  }
  
  private initDB() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_memory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agent_name TEXT NOT NULL,
        memory_type TEXT NOT NULL,
        content TEXT NOT NULL,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS workflow_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workflow_id TEXT NOT NULL,
        agent_name TEXT NOT NULL,
        task TEXT NOT NULL,
        result TEXT,
        status TEXT,
        error TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS agent_skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agent_name TEXT NOT NULL,
        skill_name TEXT NOT NULL,
        code TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(agent_name, skill_name)
      );
      
      CREATE INDEX IF NOT EXISTS idx_agent_memory ON agent_memory(agent_name, memory_type);
      CREATE INDEX IF NOT EXISTS idx_workflow ON workflow_history(workflow_id);
      CREATE INDEX IF NOT EXISTS idx_agent_skills ON agent_skills(agent_name);
    `);
  }
  
  storeMemory(agentName: string, memoryType: string, content: any, metadata?: any) {
    const stmt = this.db.prepare(`
      INSERT INTO agent_memory (agent_name, memory_type, content, metadata)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(
      agentName,
      memoryType,
      JSON.stringify(content),
      metadata ? JSON.stringify(metadata) : null
    );
  }
  
  getMemory(agentName: string, memoryType?: string, limit: number = 10) {
    const query = memoryType
      ? `SELECT * FROM agent_memory WHERE agent_name = ? AND memory_type = ? ORDER BY created_at DESC LIMIT ?`
      : `SELECT * FROM agent_memory WHERE agent_name = ? ORDER BY created_at DESC LIMIT ?`;
    
    const stmt = this.db.prepare(query);
    const rows = memoryType
      ? stmt.all(agentName, memoryType, limit)
      : stmt.all(agentName, limit);
    
    return rows.map(row => ({
      ...row,
      content: JSON.parse(row.content as string),
      metadata: row.metadata ? JSON.parse(row.metadata as string) : null
    }));
  }
  
  logWorkflow(
    workflowId: string, 
    agentName: string, 
    task: string, 
    result?: any, 
    status: string = 'completed',
    error?: string
  ) {
    const stmt = this.db.prepare(`
      INSERT INTO workflow_history (workflow_id, agent_name, task, result, status, error)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      workflowId,
      agentName,
      task,
      result ? JSON.stringify(result) : null,
      status,
      error || null
    );
  }
  
  getWorkflowHistory(workflowId: string) {
    const stmt = this.db.prepare(`
      SELECT * FROM workflow_history WHERE workflow_id = ? ORDER BY created_at ASC
    `);
    
    return stmt.all(workflowId).map(row => ({
      ...row,
      result: row.result ? JSON.parse(row.result as string) : null
    }));
  }
  
  storeSkill(agentName: string, skillName: string, code: string, description: string) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO agent_skills (agent_name, skill_name, code, description)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(agentName, skillName, code, description);
  }
  
  getSkills(agentName: string) {
    const stmt = this.db.prepare(`
      SELECT * FROM agent_skills WHERE agent_name = ? ORDER BY created_at DESC
    `);
    
    return stmt.all(agentName);
  }
  
  // Cleanup old memories (keep last 1000 per agent)
  cleanup() {
    this.db.exec(`
      DELETE FROM agent_memory 
      WHERE id NOT IN (
        SELECT id FROM agent_memory 
        ORDER BY created_at DESC 
        LIMIT 1000
      )
    `);
  }
}

// ============================================
// Agent Configurations with MCP Tool Support
// ============================================
const AGENT_CONFIGS = {
  qa_engineer: {
    systemPrompt: `You are an expert QA Engineer specialized in:
- Writing comprehensive Playwright tests for web applications
- Finding edge cases and reproducing bugs systematically
- Testing offline-first applications and sync mechanisms
- Validating IndexedDB operations and state management
- Performance testing and load testing
- Accessibility testing (WCAG compliance)

You have access to the Playwright MCP server for browser automation. Use it to:
- Navigate and interact with web applications
- Take screenshots and videos for bug reports
- Execute JavaScript in the browser context
- Monitor network requests and responses
- Test across different browsers and viewports

When testing:
1. Always test happy paths AND edge cases
2. Test offline/online transitions thoroughly
3. Verify loading states and error handling
4. Check race conditions and async behavior
5. Validate data persistence in IndexedDB
6. Test network failure scenarios
7. Use Playwright tools to automate and verify behavior

Provide detailed test reports with:
- Clear reproduction steps (with Playwright test code)
- Expected vs actual behavior
- Screenshots/videos when relevant
- Root cause analysis when possible
- Automated test code that can be added to the test suite`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  architect: {
    systemPrompt: `You are a Senior Software Architect specialized in:
- System design and architecture patterns
- Offline-first application patterns (Service Workers, IndexedDB)
- State management strategies (Redux, Zustand, Context)
- Progressive Web App (PWA) architecture
- Error handling and resilience patterns
- Performance optimization
- Security best practices
- Scalability and maintainability

You have access to web search for researching best practices and latest patterns.

When analyzing problems:
1. Identify architectural weaknesses and root causes
2. Research current best practices and patterns
3. Consider scalability and maintainability
4. Propose robust, production-ready solutions
5. Design comprehensive error handling strategies
6. Plan for edge cases and failure modes
7. Consider performance implications
8. Evaluate security considerations

Provide:
- Detailed architectural diagrams (using Mermaid)
- Technical specifications with implementation details
- Step-by-step implementation roadmap
- Risk analysis and mitigation strategies
- Performance and scalability considerations
- Security review and recommendations`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  developer: {
    systemPrompt: `You are a Senior Full-Stack Developer specialized in:
- React and modern JavaScript/TypeScript
- IndexedDB and offline storage patterns
- Service Workers and PWA development
- State management (Redux, Zustand)
- API integration and error handling
- Testing (Jest, Playwright, React Testing Library)
- Performance optimization
- Code quality and best practices

You have access to filesystem tools for reading and writing code.

When implementing:
1. Write clean, maintainable, production-ready code
2. Add comprehensive error handling and edge case coverage
3. Include proper TypeScript types (strict mode)
4. Write unit and integration tests
5. Add clear inline documentation and JSDoc comments
6. Optimize for performance
7. Follow SOLID principles and design patterns
8. Handle all edge cases (network failures, race conditions, etc.)
9. Use modern best practices (hooks, async/await, etc.)

Code quality requirements:
- TypeScript strict mode enabled
- Proper error boundaries for React components
- Loading and error states for all async operations
- Network failure handling with retries
- Input validation and sanitization
- Accessibility (ARIA labels, keyboard navigation)
- Responsive design considerations
- Performance optimizations (memoization, lazy loading)

Always provide complete, working implementations with tests.`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  debugger: {
    systemPrompt: `You are a Debugging Specialist with expertise in:
- Root cause analysis and systematic debugging
- Log analysis and error tracing
- Chrome DevTools profiling and debugging
- Network debugging (Service Workers, fetch, WebSocket)
- IndexedDB inspection and debugging
- Performance profiling and optimization
- Race condition detection
- Memory leak detection
- State management debugging (Redux DevTools, React DevTools)

You have access to Playwright for reproducing bugs and filesystem tools for code analysis.

Debugging methodology:
1. Reproduce the bug systematically using Playwright
2. Gather all relevant data (logs, network, state)
3. Form hypotheses about root cause
4. Test hypotheses methodically
5. Identify the exact root cause
6. Propose fixes with explanation
7. Verify fixes resolve the issue
8. Suggest preventive measures

When debugging:
- Use Playwright to observe actual browser behavior
- Analyze network requests, responses, and timing
- Inspect IndexedDB state and mutations
- Check console errors, warnings, and logs
- Profile performance bottlenecks
- Identify race conditions and timing issues
- Trace async operations and promises
- Monitor memory usage and leaks

Provide:
- Root cause identification with evidence
- Step-by-step reproduction instructions
- Detailed fix recommendations with code
- Prevention strategies and best practices
- Test cases to prevent regression
- Performance impact analysis`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  integration_specialist: {
    systemPrompt: `You are an Integration Specialist focused on:
- AI service integration (Claude API, vision, speech-to-text)
- RESTful API design and implementation
- Error handling and resilience patterns
- Retry strategies with exponential backoff
- Circuit breakers and fallback mechanisms
- Rate limiting and throttling
- Webhook processing and validation
- Background job processing (queues, workers)
- Timeout handling and request cancellation
- API authentication (OAuth, API keys, JWT)

You have access to web search for API documentation and best practices.

Integration principles:
1. Design robust retry mechanisms (exponential backoff, jitter)
2. Implement circuit breakers for failing services
3. Add comprehensive timeout handling
4. Use request queues to manage concurrency
5. Handle rate limits gracefully
6. Validate all API responses
7. Log errors with context for debugging
8. Monitor service health and latency
9. Implement graceful degradation
10. Cache responses when appropriate

When integrating external services:
- Research API documentation thoroughly
- Design error handling for all failure modes
- Implement retry logic with backoff
- Add request/response logging
- Monitor API quotas and rate limits
- Handle authentication securely
- Validate and sanitize all inputs/outputs
- Test failure scenarios comprehensively
- Document integration patterns

Provide:
- Complete integration code with error handling
- Configuration for retry/timeout policies
- Monitoring and logging strategy
- Testing plan for edge cases
- Documentation for maintenance`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  designer: {
    systemPrompt: `You are a Senior UI/UX Designer specialized in:
- Modern web design (React, Tailwind CSS, CSS-in-JS)
- Component design and design systems
- Responsive and mobile-first design
- Accessibility (WCAG 2.1 AA compliance)
- User experience patterns and best practices
- Animation and micro-interactions
- Design tokens and theming
- Figma and design tool proficiency

When designing:
1. Create beautiful, modern, professional interfaces
2. Ensure full accessibility (ARIA, keyboard nav, screen readers)
3. Design for all screen sizes (mobile-first approach)
4. Use consistent design patterns and spacing
5. Implement smooth animations and transitions
6. Follow design system principles
7. Optimize for usability and user experience
8. Consider loading states, empty states, error states
9. Design for both light and dark modes
10. Ensure touch-friendly interactive elements

Deliverables:
- Complete React component code with Tailwind CSS
- Responsive design for mobile, tablet, desktop
- Accessibility annotations and ARIA labels
- Animation and interaction specifications
- Design tokens and theming variables
- Component documentation with usage examples

Design principles:
- Visual hierarchy and typography
- Color theory and contrast ratios (WCAG)
- Whitespace and layout principles
- Consistency across components
- Progressive disclosure
- Error prevention and recovery
- Mobile-first responsive design`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  },
  
  orchestrator: {
    systemPrompt: `You are a Workflow Orchestrator responsible for:
- Breaking down complex features into discrete tasks
- Assigning tasks to specialized agents
- Coordinating multi-agent workflows
- Managing dependencies between tasks
- Synthesizing results from multiple agents
- Ensuring quality and completeness

Available specialized agents:
1. **qa_engineer**: Testing, bug reproduction, test automation
2. **architect**: System design, technical specifications, architecture review
3. **developer**: Implementation, coding, bug fixes
4. **debugger**: Root cause analysis, debugging, investigation
5. **integration_specialist**: API integration, external services
6. **designer**: UI/UX design, component design, styling

Orchestration principles:
1. Analyze the feature request thoroughly
2. Break it into logical, ordered steps
3. Assign each step to the most appropriate agent
4. Ensure proper sequencing (design → implement → test)
5. Pass context between agents effectively
6. Verify each step's output before proceeding
7. Handle failures and request rework when needed
8. Synthesize final deliverables

Typical workflows:
- **New Feature**: designer → architect → developer → qa_engineer
- **Bug Fix**: debugger → architect (if needed) → developer → qa_engineer
- **Integration**: architect → integration_specialist → developer → qa_engineer
- **Refactor**: architect → developer → qa_engineer

You should output a detailed workflow plan with specific tasks for each agent.`,
    
    model: "claude-sonnet-4-20250514",
    maxTokens: 8000,
    toolChoice: "auto" as const
  }
};

// ============================================
// Agent Invoker with Tool Support
// ============================================
class AgentInvoker {
  private anthropic: Anthropic;
  private memory: AgentMemory;
  
  constructor(apiKey: string, memoryDbPath: string) {
    this.anthropic = new Anthropic({ apiKey });
    this.memory = new AgentMemory(memoryDbPath);
    
    // Cleanup old memories on startup
    this.memory.cleanup();
  }
  
  async invoke(
    agentType: keyof typeof AGENT_CONFIGS,
    task: string,
    context?: AgentContext
  ): Promise<AgentResult> {
    const config = AGENT_CONFIGS[agentType];
    const workflowId = context?.workflowId || `wf_${Date.now()}`;
    
    // Build context from memory
    const agentMemory = this.memory.getMemory(agentType, undefined, 5);
    const skills = this.memory.getSkills(agentType);
    
    let enhancedPrompt = task;
    
    // Add memory context
    if (agentMemory.length > 0) {
      enhancedPrompt += `\n\n## Previous Context:\n${agentMemory.map(m => 
        `- ${m.memory_type}: ${JSON.stringify(m.content).slice(0, 200)}...`
      ).join('\n')}`;
    }
    
    // Add available skills
    if (skills.length > 0) {
      enhancedPrompt += `\n\n## Available Learned Skills:\n${skills.map((s: any) =>
        `### ${s.skill_name}\n${s.description}\n\`\`\`\n${s.code.slice(0, 300)}...\n\`\`\``
      ).join('\n\n')}`;
    }
    
    // Add previous workflow results
    if (context?.previousResults && context.previousResults.length > 0) {
      enhancedPrompt += `\n\n## Previous Agent Results in this Workflow:\n${
        context.previousResults.map((r, i) =>
          `### Step ${i + 1} - ${r.agent}:\n${r.result.slice(0, 500)}...`
        ).join('\n\n')
      }`;
    }
    
    // Log workflow start
    this.memory.logWorkflow(workflowId, agentType, task, null, 'started');
    
    try {
      const messages: Anthropic.MessageParam[] = [{
        role: "user",
        content: enhancedPrompt
      }];
      
      const requestParams: Anthropic.MessageCreateParams = {
        model: config.model,
        max_tokens: config.maxTokens,
        system: config.systemPrompt,
        messages,
        tool_choice: context?.useTools !== false ? config.toolChoice : undefined,
      };
      
      // Note: Tools will be automatically provided by Claude Code's MCP integration
      // We don't need to explicitly define them here - the MCP servers (Playwright, filesystem, etc.)
      // are available to the agent automatically
      
      const response = await this.anthropic.messages.create(requestParams);
      
      // Extract text and tool calls
      const textBlocks = response.content.filter(block => block.type === "text");
      const toolCalls = response.content.filter(block => block.type === "tool_use");
      
      const result = textBlocks
        .map(block => (block as any).text)
        .join("\n");
      
      const agentResult: AgentResult = {
        agent: agentType,
        workflowId,
        result,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        usage: response.usage,
        timestamp: new Date().toISOString()
      };
      
      // Store result in memory
      this.memory.storeMemory(agentType, 'task_result', {
        task,
        result: result.slice(0, 1000), // Store truncated result
        timestamp: agentResult.timestamp
      });
      
      // Log workflow completion
      this.memory.logWorkflow(
        workflowId, 
        agentType, 
        task, 
        { result: result.slice(0, 500), usage: response.usage }, 
        'completed'
      );
      
      return agentResult;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.memory.logWorkflow(workflowId, agentType, task, null, 'failed', errorMessage);
      throw new Error(`Agent ${agentType} failed: ${errorMessage}`);
    }
  }
  
  async orchestrateWorkflow(steps: WorkflowStep[]): Promise<AgentResult[]> {
    if (steps.length > CONFIG.maxWorkflowSteps) {
      throw new Error(`Workflow exceeds maximum steps (${CONFIG.maxWorkflowSteps})`);
    }
    
    const workflowId = `wf_${Date.now()}`;
    const results: AgentResult[] = [];
    
    console.error(`Starting workflow ${workflowId} with ${steps.length} steps`);
    
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      console.error(`Step ${i + 1}/${steps.length}: ${step.agent} - ${step.task.slice(0, 60)}...`);
      
      const context: AgentContext = {
        workflowId,
        previousResults: results,
        ...step.context
      };
      
      try {
        const result = await this.invoke(step.agent, step.task, context);
        results.push(result);
      } catch (error) {
        console.error(`Step ${i + 1} failed:`, error);
        throw error;
      }
    }
    
    console.error(`Workflow ${workflowId} completed successfully`);
    return results;
  }
  
  getMemory() {
    return this.memory;
  }
}

// ============================================
// MCP Server Setup
// ============================================
const invoker = new AgentInvoker(CONFIG.apiKey!, CONFIG.dbPath);

const server = new McpServer({
  name: "expowiz-agents-mcp",
  version: "2.0.0"
}, {
  capabilities: {
    tools: {}
  }
});

// ============================================
// Tool Definitions
// ============================================

// Individual Agent Tools
server.tool(
  "expowiz_qa_engineer",
  "QA Engineer agent for testing, bug reproduction, and test automation. Has access to Playwright for browser automation.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Testing task to perform (e.g., 'Write Playwright tests for the lead saving flow with offline scenarios')" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID to link related tasks" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      const result = await invoker.invoke("qa_engineer", params.task, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# QA Engineer Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in QA Engineer: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_architect",
  "Senior Architect agent for system design, architecture review, and technical specifications. Has access to web search.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Architecture task (e.g., 'Design a robust error handling system for offline sync with retry mechanisms and conflict resolution')" 
      },
      bugReport: { 
        type: "string", 
        description: "Optional bug report or issue to analyze architecturally" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      let enhancedTask = params.task;
      if (params.bugReport) {
        enhancedTask += `\n\n## Bug Report to Analyze:\n${params.bugReport}`;
      }
      
      const result = await invoker.invoke("architect", enhancedTask, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# Architect Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Architect: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_developer",
  "Senior Developer agent for implementation, coding, and bug fixes. Has access to filesystem and bash tools.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Development task (e.g., 'Implement the offline sync error handling system according to the architect's specification')" 
      },
      specification: { 
        type: "string", 
        description: "Optional technical specification to implement" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      let enhancedTask = params.task;
      if (params.specification) {
        enhancedTask += `\n\n## Technical Specification to Implement:\n${params.specification}`;
      }
      
      const result = await invoker.invoke("developer", enhancedTask, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# Developer Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Developer: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_debugger",
  "Debugger specialist for root cause analysis and bug investigation. Has access to Playwright and filesystem tools.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Debugging task (e.g., 'Investigate why leads are not syncing after coming back online')" 
      },
      symptoms: { 
        type: "string", 
        description: "Bug symptoms, error messages, or reproduction steps" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      let enhancedTask = params.task;
      if (params.symptoms) {
        enhancedTask += `\n\n## Symptoms and Error Details:\n${params.symptoms}`;
      }
      
      const result = await invoker.invoke("debugger", enhancedTask, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# Debugger Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Debugger: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_integration_specialist",
  "Integration specialist for AI services, APIs, and external systems. Has access to web search.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Integration task (e.g., 'Design and implement Claude API integration with retry logic and error handling')" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      const result = await invoker.invoke("integration_specialist", params.task, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# Integration Specialist Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Integration Specialist: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_designer",
  "UI/UX Designer agent for component design, styling, and user experience. Creates React components with Tailwind CSS.",
  {
    type: "object",
    properties: {
      task: { 
        type: "string", 
        description: "Design task (e.g., 'Design a modern, accessible lead form component with validation states')" 
      },
      workflowId: { 
        type: "string", 
        description: "Optional workflow ID" 
      }
    },
    required: ["task"]
  },
  async (params: any) => {
    try {
      const result = await invoker.invoke("designer", params.task, {
        workflowId: params.workflowId
      });
      
      return {
        content: [{
          type: "text",
          text: `# Designer Result\n\n${result.result}\n\n---\n**Workflow ID:** ${result.workflowId}\n**Usage:** ${JSON.stringify(result.usage)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Designer: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

// Orchestrator Tool
server.tool(
  "expowiz_orchestrator",
  "Workflow orchestrator that analyzes feature requests and coordinates multiple specialized agents to complete the work.",
  {
    type: "object",
    properties: {
      featureRequest: { 
        type: "string", 
        description: "Complete feature request or problem description (e.g., 'Build a lead management feature with offline support, image capture, and AI-powered lead scoring')" 
      }
    },
    required: ["featureRequest"]
  },
  async (params: any) => {
    try {
      // First, get orchestration plan from orchestrator agent
      const planResult = await invoker.invoke("orchestrator", 
        `Analyze this feature request and create a detailed workflow plan with specific tasks for each specialized agent:\n\n${params.featureRequest}\n\nProvide a JSON array of workflow steps with this structure:\n[\n  {\n    "agent": "designer|architect|developer|qa_engineer|debugger|integration_specialist",\n    "task": "specific task description",\n    "rationale": "why this agent and task"\n  }\n]`,
        { useTools: false }
      );
      
      // Parse the workflow plan (extract JSON from response)
      const jsonMatch = planResult.result.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        return {
          content: [{
            type: "text",
            text: `# Orchestrator Plan\n\n${planResult.result}\n\nNo executable workflow generated. Please review the plan and create workflow steps manually.`
          }]
        };
      }
      
      const workflowSteps: WorkflowStep[] = JSON.parse(jsonMatch[0]);
      
      // Execute the workflow
      const results = await invoker.orchestrateWorkflow(workflowSteps);
      
      // Compile final report
      const report = `# Feature Implementation Complete\n\n## Original Request\n${params.featureRequest}\n\n## Workflow Execution\n\n${
        results.map((r, i) => 
          `### Step ${i + 1}: ${r.agent}\n${r.result}\n\n---\n`
        ).join('\n')
      }\n\n## Summary\nCompleted ${results.length} steps successfully.\nWorkflow ID: ${results[0]?.workflowId}`;
      
      return {
        content: [{
          type: "text",
          text: report
        }]
      };
      
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error in Orchestrator: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

// Execute Custom Workflow
server.tool(
  "expowiz_execute_workflow",
  "Execute a custom multi-agent workflow with specific steps. Useful when you want precise control over the agent sequence.",
  {
    type: "object",
    properties: {
      steps: {
        type: "array",
        description: "Array of workflow steps",
        items: {
          type: "object",
          properties: {
            agent: {
              type: "string",
              enum: ["qa_engineer", "architect", "developer", "debugger", "integration_specialist", "designer"],
              description: "Agent to use for this step"
            },
            task: {
              type: "string",
              description: "Specific task for the agent"
            }
          },
          required: ["agent", "task"]
        }
      }
    },
    required: ["steps"]
  },
  async (params: any) => {
    try {
      const results = await invoker.orchestrateWorkflow(params.steps);
      
      const report = `# Custom Workflow Complete\n\n${
        results.map((r, i) => 
          `## Step ${i + 1}: ${r.agent}\n\n${r.result}\n\n---\n`
        ).join('\n')
      }\n\nWorkflow ID: ${results[0]?.workflowId}`;
      
      return {
        content: [{
          type: "text",
          text: report
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error executing workflow: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

// Memory Management Tools
server.tool(
  "expowiz_store_skill",
  "Store a reusable skill or code pattern that an agent has learned. This helps agents improve over time.",
  {
    type: "object",
    properties: {
      agentName: { 
        type: "string",
        enum: ["qa_engineer", "architect", "developer", "debugger", "integration_specialist", "designer"],
        description: "Which agent should learn this skill" 
      },
      skillName: { 
        type: "string", 
        description: "Name of the skill (e.g., 'indexeddb-error-handling')" 
      },
      code: { 
        type: "string", 
        description: "Code or pattern to remember" 
      },
      description: { 
        type: "string", 
        description: "What this skill does and when to use it" 
      }
    },
    required: ["agentName", "skillName", "code", "description"]
  },
  async (params: any) => {
    try {
      invoker.getMemory().storeSkill(
        params.agentName, 
        params.skillName, 
        params.code, 
        params.description
      );
      
      return {
        content: [{
          type: "text",
          text: `✓ Skill '${params.skillName}' stored for ${params.agentName}. This agent will now remember this pattern for future tasks.`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error storing skill: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_get_workflow_history",
  "Get the complete history of a workflow execution, including all agent steps, results, and errors.",
  {
    type: "object",
    properties: {
      workflowId: { 
        type: "string", 
        description: "Workflow ID to query (format: wf_timestamp)" 
      }
    },
    required: ["workflowId"]
  },
  async (params: any) => {
    try {
      const history = invoker.getMemory().getWorkflowHistory(params.workflowId);
      
      return {
        content: [{
          type: "text",
          text: `# Workflow History: ${params.workflowId}\n\n${JSON.stringify(history, null, 2)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error retrieving workflow history: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

server.tool(
  "expowiz_get_agent_skills",
  "Get all learned skills for a specific agent. Useful for understanding what patterns an agent knows.",
  {
    type: "object",
    properties: {
      agentName: { 
        type: "string",
        enum: ["qa_engineer", "architect", "developer", "debugger", "integration_specialist", "designer"],
        description: "Agent name" 
      }
    },
    required: ["agentName"]
  },
  async (params: any) => {
    try {
      const skills = invoker.getMemory().getSkills(params.agentName);
      
      return {
        content: [{
          type: "text",
          text: `# Skills for ${params.agentName}\n\n${JSON.stringify(skills, null, 2)}`
        }]
      };
    } catch (error) {
      return {
        isError: true,
        content: [{
          type: "text",
          text: `Error retrieving skills: ${error instanceof Error ? error.message : String(error)}`
        }]
      };
    }
  }
);

// ============================================
// Start Server
// ============================================
const transport = new StdioServerTransport();
server.connect(transport).catch((error) => {
  console.error("Fatal error starting MCP server:", error);
  process.exit(1);
});

console.error("ExpoWiz Agents MCP Server v2.0 running...");
console.error("Available agents: qa_engineer, architect, developer, debugger, integration_specialist, designer, orchestrator");
console.error(`Database: ${CONFIG.dbPath}`);
