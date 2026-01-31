# ExpoWiz Agents MCP Server - Complete Guide

## Overview

This MCP server provides a team of specialized AI agents that can work together to build complete features in your application. Each agent is an expert in their domain and has access to the appropriate tools to perform their work.

## Architecture

### Agent Team

1. **QA Engineer** - Testing and quality assurance
   - Tools: Playwright MCP (browser automation)
   - Specialties: Test writing, bug reproduction, automated testing

2. **Architect** - System design and technical planning
   - Tools: Web search (research)
   - Specialties: Architecture patterns, technical specifications, system design

3. **Developer** - Code implementation
   - Tools: Filesystem, bash
   - Specialties: React, TypeScript, offline-first apps, state management

4. **Debugger** - Problem investigation and root cause analysis
   - Tools: Playwright MCP, filesystem
   - Specialties: Bug hunting, performance analysis, debugging

5. **Integration Specialist** - External service integration
   - Tools: Web search
   - Specialties: API integration, error handling, retry mechanisms

6. **Designer** - UI/UX design
   - Tools: None (creates code directly)
   - Specialties: React components, Tailwind CSS, accessibility

7. **Orchestrator** - Workflow coordination
   - Coordinates all other agents to complete complex features
   - Creates execution plans and manages multi-step workflows

### Memory System

Each agent has:
- **Task Memory**: Remembers recent tasks and results
- **Skills Library**: Learns and stores reusable code patterns
- **Workflow History**: Tracks execution of multi-step workflows

## Installation

### 1. Install Dependencies

```bash
npm install @modelcontextprotocol/sdk @anthropic-ai/sdk better-sqlite3
npm install -D @types/better-sqlite3
```

### 2. Set Environment Variables

```bash
# Required
export ANTHROPIC_API_KEY="your-api-key-here"

# Optional
export AGENT_DB_PATH="./agent-memory.db"  # Default: ./agent-memory.db
```

### 3. Build the Server

```bash
# If using TypeScript
npx tsc expowiz-agents-mcp-improved.ts --outDir dist
# Or compile with your build tool
```

### 4. Configure Claude Code

Add to your Claude Code MCP configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "expowiz-agents": {
      "command": "node",
      "args": ["/path/to/your/dist/expowiz-agents-mcp-improved.js"],
      "env": {
        "ANTHROPIC_API_KEY": "your-api-key-here"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp-server"]
    }
  }
}
```

**Note**: Make sure to also install the Playwright MCP server for browser automation capabilities.

## Usage Examples

### Example 1: Simple Agent Task

```
Use the expowiz_developer tool to implement a React component for displaying lead cards
```

### Example 2: Orchestrated Feature Development

```
Use the expowiz_orchestrator tool to build a complete offline-first lead management feature with:
- Lead form with image capture
- Offline storage using IndexedDB
- Automatic sync when online
- Error handling and retry logic
```

The orchestrator will:
1. Analyze the request
2. Create a workflow plan (e.g., designer → architect → developer → qa_engineer)
3. Execute each step sequentially
4. Pass results between agents
5. Return a complete implementation

### Example 3: Bug Investigation and Fix

```
Use the expowiz_debugger tool to investigate why leads aren't syncing after coming back online.

Symptoms: 
- Leads saved offline appear in IndexedDB
- Network requests return 200 OK
- Leads remain in pending_sync queue
- No errors in console
```

Then follow up with:
```
Use the expowiz_developer tool to implement the fix recommended by the debugger
```

### Example 4: Custom Workflow

```
Use the expowiz_execute_workflow tool with these steps:
[
  {
    "agent": "designer",
    "task": "Design a modern lead form component with validation states"
  },
  {
    "agent": "architect", 
    "task": "Design the state management and validation logic for the lead form"
  },
  {
    "agent": "developer",
    "task": "Implement the lead form with the designer's UI and architect's validation logic"
  },
  {
    "agent": "qa_engineer",
    "task": "Write comprehensive Playwright tests for the lead form including edge cases"
  }
]
```

### Example 5: Teaching an Agent a New Pattern

```
Use the expowiz_store_skill tool to teach the developer agent a new pattern:

agentName: "developer"
skillName: "indexeddb-transaction-wrapper"
code: "... your reusable code here ..."
description: "Safe IndexedDB transaction wrapper with automatic retry on failure and quota handling"
```

## Available MCP Tools

### Individual Agent Tools

- `expowiz_qa_engineer` - For testing tasks
- `expowiz_architect` - For architecture and design decisions
- `expowiz_developer` - For implementation
- `expowiz_debugger` - For debugging
- `expowiz_integration_specialist` - For API integrations
- `expowiz_designer` - For UI/UX design

### Workflow Tools

- `expowiz_orchestrator` - Automatically plan and execute multi-agent workflows
- `expowiz_execute_workflow` - Execute custom workflow with specific steps

### Memory Tools

- `expowiz_store_skill` - Store learned patterns for agents
- `expowiz_get_workflow_history` - View execution history
- `expowiz_get_agent_skills` - View agent's learned skills

## Best Practices

### 1. Use the Orchestrator for Complex Features

Instead of manually coordinating agents, use the orchestrator:

```
❌ Manual coordination (don't do this):
1. Call designer
2. Call architect with designer results
3. Call developer with both results
4. Call qa_engineer

✅ Use orchestrator (do this):
Use expowiz_orchestrator to build [complete feature description]
```

### 2. Provide Complete Context

The more context you provide, the better the results:

```
✅ Good:
"Implement offline sync for leads. Requirements:
- Queue operations when offline
- Auto-sync when connection restored
- Handle conflicts (last-write-wins)
- Show sync status in UI
- Retry failed operations with exponential backoff"

❌ Too vague:
"Make it work offline"
```

### 3. Let Agents Use Their Tools

The agents are configured to use tools automatically. Don't disable this unless you have a specific reason.

### 4. Build Up Skills Over Time

When an agent creates a particularly good pattern, store it as a skill:

```
After developer creates excellent error handling:
Use expowiz_store_skill to save this error handling pattern for future use
```

### 5. Review Workflow History

For complex workflows, review the history to understand what happened:

```
Use expowiz_get_workflow_history with workflowId: wf_1234567890
```

## Typical Workflows

### New Feature Development

```
designer → architect → developer → qa_engineer
```

1. Designer creates UI/UX
2. Architect designs the system
3. Developer implements
4. QA Engineer tests

### Bug Fix

```
debugger → [architect (if needed)] → developer → qa_engineer
```

1. Debugger identifies root cause
2. Architect redesigns if architectural issue
3. Developer implements fix
4. QA Engineer verifies fix

### External Integration

```
architect → integration_specialist → developer → qa_engineer
```

1. Architect designs integration approach
2. Integration specialist designs error handling, retries
3. Developer implements
4. QA Engineer tests all failure modes

### Refactoring

```
architect → developer → qa_engineer
```

1. Architect designs new structure
2. Developer refactors
3. QA Engineer ensures no regressions

## Advanced Features

### Agent Memory

Each agent remembers:
- Last 10 task results
- All learned skills
- Workflow context when working in multi-step workflows

This allows agents to:
- Learn from past tasks
- Reference previous solutions
- Build on past work
- Improve over time

### Workflow Context Passing

When agents work in a workflow, results automatically flow forward:

```
Step 1 (Designer): Creates component design
Step 2 (Developer): Receives design automatically
Step 3 (QA Engineer): Receives both design and implementation
```

### Automatic Tool Access

Agents automatically have access to appropriate MCP tools:
- Playwright (qa_engineer, debugger)
- Filesystem (developer, debugger)
- Web search (architect, integration_specialist)

No manual configuration needed!

## Troubleshooting

### Issue: Agent doesn't have access to tools

**Solution**: Make sure the required MCP servers are configured in Claude Code:
- Playwright MCP for browser automation
- Ensure they're listed in your MCP configuration

### Issue: Database locked

**Solution**: Only one instance of the MCP server can run at a time. Restart Claude Code.

### Issue: Agent responses are incomplete

**Solution**: Some tasks may be too large. Break them into smaller subtasks:
```
Instead of: "Build entire application"
Use: "Build user authentication feature"
```

### Issue: Workflow fails midway

**Solution**: Check the workflow history to see where it failed:
```
Use expowiz_get_workflow_history with the workflowId
```

Then fix the issue and resume from that step using `expowiz_execute_workflow`.

## Performance Considerations

### Token Usage

Each agent call uses tokens based on:
- System prompt (~1000 tokens)
- Task description
- Memory context (~500 tokens)
- Previous results (in workflows)
- Response (~2000-8000 tokens)

Average: ~4000-10000 tokens per agent call

### Workflow Limits

- Maximum 20 steps per workflow (configurable via `maxWorkflowSteps`)
- Each step is sequential (not parallel)
- Total time depends on task complexity

### Memory Cleanup

- Database auto-cleans on startup
- Keeps last 1000 memories per agent
- Workflow history is never auto-deleted (manual cleanup if needed)

## Security Notes

1. **API Key**: Never commit your API key. Always use environment variables.
2. **File Access**: Developer agent can access filesystem. Be cautious with file paths.
3. **Code Execution**: Developer can execute bash commands. Review generated code.
4. **Browser Automation**: QA Engineer uses Playwright. Ensure test sites are safe.

## Contributing Improvements

To improve an agent:

1. Update the `systemPrompt` in `AGENT_CONFIGS`
2. Test with various tasks
3. Store successful patterns as skills
4. Monitor and iterate

To add a new agent:

1. Add to `AGENT_CONFIGS`
2. Create a tool definition
3. Update orchestrator's available agents list
4. Document typical use cases

## License

[Your License Here]

## Support

For issues or questions:
- Check workflow history: `expowiz_get_workflow_history`
- Review agent skills: `expowiz_get_agent_skills`
- File issues on your repository
