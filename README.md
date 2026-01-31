# ExpoWiz Agents MCP 🤖

> An autonomous AI agent team for building complete features in your applications

Transform Claude Code into a fully autonomous development team with specialized agents that design, code, test, and debug complete features.

## 🌟 What Is This?

A Model Context Protocol (MCP) server that provides Claude Code with a team of specialized AI agents:

- 🎨 **Designer** - Creates beautiful UI/UX with React & Tailwind
- 🏗️ **Architect** - Designs robust system architecture
- 💻 **Developer** - Implements production-ready code
- 🧪 **QA Engineer** - Tests everything with Playwright
- 🐛 **Debugger** - Hunts down bugs and analyzes root causes
- 🔌 **Integration Specialist** - Integrates APIs with retry logic
- 🎯 **Orchestrator** - Coordinates the entire team

## ⚡ Quick Start

### 1. Install
```bash
npm install
```

### 2. Configure
```bash
export ANTHROPIC_API_KEY="sk-ant-your-key"
npm run build
```

### 3. Add to Claude Code
Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "expowiz-agents": {
      "command": "node",
      "args": ["/path/to/expowiz-agents-mcp/dist/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "sk-ant-your-key"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp-server"]
    }
  }
}
```

### 4. Use It!
In Claude Code:
```
Use expowiz_orchestrator to build a todo app with offline support
```

**That's it!** The team will design, build, and test your feature autonomously.

## 🎯 What Can It Do?

### Build Complete Features
```
Use expowiz_orchestrator to build a lead management system with:
- Form with image capture
- Offline storage in IndexedDB
- Auto-sync when online
- Search and filtering
- Export to CSV
```

The orchestrator will:
1. 🎨 Designer creates the UI components
2. 🏗️ Architect designs the data flow and sync logic
3. 💻 Developer implements everything
4. 🧪 QA Engineer writes and runs tests

### Fix Bugs
```
Use expowiz_debugger to investigate:
Symptom: Form saves locally but won't sync to server
Error: "Sync failed" in console
Context: Only happens after device sleeps
```

The debugger will:
1. Reproduce the bug using Playwright
2. Analyze logs and network requests
3. Identify root cause
4. Recommend fix with code

### Design Beautiful UIs
```
Use expowiz_designer to create a dashboard with:
- Sidebar navigation
- Metrics cards
- Data table
- Charts
- Dark mode
- Fully responsive
```

### Integrate APIs
```
Use expowiz_integration_specialist to integrate Claude API with:
- Streaming responses
- Retry logic (exponential backoff)
- Rate limiting
- Timeout handling
- Error recovery
```

## 🛠️ Available Tools

### Individual Agents
- `expowiz_qa_engineer` - Testing & quality assurance
- `expowiz_architect` - System design & architecture
- `expowiz_developer` - Code implementation
- `expowiz_debugger` - Bug investigation
- `expowiz_integration_specialist` - API integration
- `expowiz_designer` - UI/UX design

### Orchestration
- `expowiz_orchestrator` - ⭐ Automatic multi-agent workflows
- `expowiz_execute_workflow` - Custom workflow execution

### Memory
- `expowiz_store_skill` - Teach agents new patterns
- `expowiz_get_workflow_history` - View execution history
- `expowiz_get_agent_skills` - See learned skills

## 🧠 How It Works

### Autonomous Agent Coordination

When you request a feature, the orchestrator:

```mermaid
graph TD
    A[User Request] --> B[Orchestrator Analyzes]
    B --> C[Creates Workflow Plan]
    C --> D[Designer: Create UI]
    D --> E[Architect: Design System]
    E --> F[Developer: Implement]
    F --> G[QA: Test Everything]
    G --> H[Return Complete Feature]
```

### Tool Integration

Each agent has access to appropriate tools via MCP:

- **QA Engineer** → Playwright (browser automation)
- **Developer** → Filesystem + Bash (code & commands)
- **Architect** → Web Search (research best practices)
- **Debugger** → Playwright + Filesystem (investigate)

Agents use these tools **automatically** - no manual coordination needed!

### Memory & Learning

Agents remember:
- ✅ Past tasks and results
- ✅ Learned code patterns (skills)
- ✅ Workflow execution history

This means they **improve over time** by learning from successful solutions.

## 📚 Documentation

- [**Quick Start Guide**](QUICK_START.md) - Get running in 5 minutes
- [**Complete Guide**](EXPOWIZ_MCP_GUIDE.md) - Full documentation
- [**Improvements Summary**](IMPROVEMENTS_SUMMARY.md) - What's new

## 💡 Example Workflows

### New Feature: "Build a Notes App"
```
Use expowiz_orchestrator to build a notes app with:
- Rich text editor
- Auto-save to IndexedDB
- Sync to server when online
- Search notes
- Tag organization
```

**Result:**
- Designer creates beautiful note editor UI
- Architect designs offline-first architecture
- Developer implements everything
- QA Engineer writes comprehensive tests
- Complete, working app delivered!

### Bug Fix: "Forms Don't Submit"
```
Use expowiz_debugger to investigate:
Symptoms: Form submission button does nothing
Error: No console errors
Context: Started after adding validation
```

**Result:**
- Debugger reproduces issue
- Identifies validation blocking submission
- Recommends fix with code
- You apply the fix or delegate to developer agent

### Integration: "Add AI Image Analysis"
```
Use expowiz_integration_specialist to integrate Claude vision API to:
- Analyze uploaded images
- Extract text from receipts  
- Categorize product photos
- Handle rate limits and errors
```

**Result:**
- Integration specialist designs robust integration
- Implements retry logic, error handling
- Developer can implement with guidance
- Complete integration specification

## 🎨 Best Practices

### ✅ DO
- Use `expowiz_orchestrator` for complete features
- Provide detailed requirements
- Let agents use tools automatically
- Store successful patterns as skills
- Review workflow history

### ❌ DON'T
- Manually coordinate multiple agents (use orchestrator!)
- Give vague requirements
- Disable tool usage
- Delete the memory database

## 🔒 Security

- API keys via environment variables only
- SQL injection protection (prepared statements)
- File access limited to project directory
- Code execution sandboxed via Claude Code
- Browser automation isolated to test environments

## 🚀 Performance

- **Token Usage**: ~4,000-10,000 per agent call
- **Workflow Limits**: Max 20 steps (configurable)
- **Memory**: Auto-cleanup keeps last 1,000 memories
- **Concurrency**: Sequential execution (not parallel)

## 🤝 Contributing

Want to improve the agents?

1. Update agent system prompts in `AGENT_CONFIGS`
2. Test with real tasks
3. Store successful patterns as skills
4. Share improvements!

Want to add a new agent?

1. Add configuration to `AGENT_CONFIGS`
2. Create MCP tool definition
3. Update orchestrator's agent list
4. Document use cases

## 📝 License

MIT License - See LICENSE file

## 🆘 Support

### Troubleshooting

**"Tool not found"**
- Restart Claude Code completely
- Check config path is correct
- Verify build: `ls dist/index.js`

**"API key invalid"**
- Check environment variable
- Ensure key starts with `sk-ant-`

**"Database locked"**
- Only one instance can run at a time
- Restart Claude Code

See [Complete Guide](EXPOWIZ_MCP_GUIDE.md) for more troubleshooting.

## 🌟 Examples

Check out what the agents can build:

- ✅ Complete todo app with offline support
- ✅ Lead management system with image capture
- ✅ Note-taking app with rich text and sync
- ✅ Dashboard with charts and data tables
- ✅ Form builder with validation
- ✅ Chat interface with streaming
- ✅ Image gallery with upload and AI tagging

**Just describe what you want, and the team builds it!**

## 🙏 Acknowledgments

Built with:
- [Anthropic Claude API](https://anthropic.com)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Playwright MCP](https://github.com/microsoft/playwright)

---

**Ready to try it?** See [Quick Start Guide](QUICK_START.md)

**Questions?** See [Complete Guide](EXPOWIZ_MCP_GUIDE.md)

**Want details?** See [Improvements Summary](IMPROVEMENTS_SUMMARY.md)
