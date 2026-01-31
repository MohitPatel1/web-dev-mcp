# Quick Start Guide

## Setup (5 minutes)

### 1. Clone and Install
```bash
cd expowiz-agents-mcp
npm install
```

### 2. Set Your API Key
```bash
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

### 3. Build
```bash
npm run build
```

### 4. Configure Claude Code

**macOS/Linux:**
Edit `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows:**
Edit `%APPDATA%\Claude\claude_desktop_config.json`

Add this configuration:
```json
{
  "mcpServers": {
    "expowiz-agents": {
      "command": "node",
      "args": ["/full/path/to/expowiz-agents-mcp/dist/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "sk-ant-your-key-here"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp-server"]
    }
  }
}
```

### 5. Restart Claude Code

Quit and restart Claude Code completely.

### 6. Verify Installation

In Claude Code, type:
```
What MCP tools are available?
```

You should see all `expowiz_*` tools listed.

## Your First Feature (2 minutes)

Try this in Claude Code:

```
Use the expowiz_orchestrator tool to build a simple task list component with:
- Add task input
- Task list display  
- Mark complete/incomplete
- Delete tasks
- Persist to localStorage
```

The orchestrator will:
1. Plan the workflow (designer → developer → qa_engineer)
2. Execute each step automatically
3. Return complete implementation with tests

## Common Commands

### Build a Complete Feature
```
Use expowiz_orchestrator to build [your feature description]
```

### Get a Single Agent to Work
```
Use expowiz_developer to implement [specific task]
Use expowiz_qa_engineer to test [specific functionality]
Use expowiz_debugger to investigate [specific bug]
```

### Execute Custom Workflow
```
Use expowiz_execute_workflow with steps:
[
  {"agent": "designer", "task": "..."},
  {"agent": "developer", "task": "..."},
  {"agent": "qa_engineer", "task": "..."}
]
```

### Teach an Agent
```
Use expowiz_store_skill:
agentName: "developer"
skillName: "custom-hook-pattern"  
code: "..."
description: "..."
```

## Example Prompts

### New Feature
```
Use expowiz_orchestrator to build an offline-first note-taking app with:
- Rich text editor
- Auto-save to IndexedDB
- Sync to server when online
- Search functionality
- Tags/categories
```

### Bug Fix
```
Use expowiz_debugger to investigate:
Symptom: Form submission fails intermittently
Error: "Network request failed" but network is working
Context: Only happens after user has been idle for 5+ minutes
```

### Integration
```
Use expowiz_integration_specialist to integrate Claude API with:
- Streaming responses
- Error handling with retries
- Rate limiting (20 requests/min)
- Timeout after 30 seconds
- Fallback responses on failure
```

### UI Design
```
Use expowiz_designer to create a modern dashboard with:
- Sidebar navigation
- Metrics cards
- Data table
- Dark mode support
- Responsive (mobile, tablet, desktop)
```

## Tips

✅ **DO:**
- Provide complete requirements upfront
- Use orchestrator for complex features
- Let agents use their tools automatically
- Store good patterns as skills
- Review workflow history for debugging

❌ **DON'T:**
- Give vague requirements
- Manually coordinate multiple agents (use orchestrator)
- Disable tool usage without reason
- Delete the memory database (agents learn over time)

## Troubleshooting

### "Tool not found"
- Restart Claude Code completely
- Check MCP configuration path is correct
- Verify build completed: `ls dist/index.js`

### "API key invalid"
- Check environment variable is set correctly
- Ensure API key starts with `sk-ant-`
- Try setting in config file instead of env

### "Database locked"
- Only one instance can run at a time
- Restart Claude Code
- Check no other processes using the db: `lsof agent-memory.db`

### Agents not using tools
- This is normal - they'll use tools when needed
- Make sure required MCP servers are configured (Playwright, etc.)
- Tools are called automatically based on task

## What's Next?

1. **Try the orchestrator** on a real feature from your app
2. **Review the results** in the workflow history
3. **Store successful patterns** as skills for future use
4. **Build up your agent team's knowledge** over time

## Need Help?

See the complete guide: `EXPOWIZ_MCP_GUIDE.md`
