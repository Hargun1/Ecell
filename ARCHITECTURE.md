# AgentForge Architecture

Comprehensive architecture documentation for the AgentForge platform.

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Principles](#architecture-principles)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Data Flow](#data-flow)
6. [Core Services](#core-services)
7. [Token Optimization Strategy](#token-optimization-strategy)
8. [Extensibility](#extensibility)
9. [Security](#security)
10. [Scaling Considerations](#scaling-considerations)

---

## System Overview

AgentForge is a full-stack MERN application designed to provide powerful AI agent capabilities to developers with aggressive token optimization. The platform enables users to interact with multiple AI agents, use natural language for terminal commands, and manage development workspaces efficiently.

### Key Goals

1. **Maximum Power for Free Users**: 50K+ tokens/day with aggressive optimization
2. **Token Efficiency**: Save 30-50% tokens through compression, caching, and smart context
3. **Developer Experience**: Beautiful, intuitive UI with instant feedback
4. **Extensibility**: Easy to add new agents, providers, and features
5. **Monetization Ready**: Built-in ad system and upgrade hooks

---

## Architecture Principles

### 1. **Provider Abstraction**
All AI model providers (DeepSeek, Ollama, OpenAI) are abstracted behind a unified interface, making it trivial to add new providers or switch between them.

### 2. **Service-Oriented Backend**
Business logic is separated into services:
- `AgentOrchestrator`: Manages agent execution
- `ProviderRegistry`: Handles AI provider communication
- `TokenOptimizer`: Implements token-saving strategies
- `TerminalTranslator`: Natural language ↔ commands
- `ContextManager`: Manages workspace context and caching

### 3. **State Management**
Frontend uses Zustand for predictable state management:
- `authStore`: Authentication and user state
- `workspaceStore`: Workspace management
- `agentStore`: Agent runs and recipes

### 4. **Token Optimization First**
Every component considers token usage:
- Prompt compression
- Smart context selection
- Caching and reuse
- Diff-based updates

### 5. **Real-time Feedback**
UI provides instant feedback with loading states, progress indicators, and optimistic updates.

---

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB (with Mongoose ODM)
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: express-validator
- **Security**: helmet, cors, bcryptjs

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State**: Zustand (with persist middleware)
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

### Database Schema
- **Users**: Authentication, preferences, token budget
- **Workspaces**: Projects with files, context cache, settings
- **AgentRuns**: Execution history with steps and token usage
- **PromptCache**: Optimized prompts with savings metrics
- **AdCampaigns**: Model provider advertisements
- **Analytics**: Event tracking for insights

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                         │
├─────────────────────────────────────────────────────────────────┤
│  React Application (Port 5173)                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Landing    │  │   Dashboard  │  │   Workspace  │         │
│  │     Page     │  │              │  │              │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│                                                                  │
│  Components:                                                     │
│  • AgentPanel    • TerminalPanel   • FileExplorer              │
│  • CodeEditor    • AdCard          • Settings                  │
│                                                                  │
│  State Management (Zustand):                                    │
│  • authStore     • workspaceStore  • agentStore                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTP/REST API
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    API SERVER (Express)                          │
│                       (Port 5000)                                │
├─────────────────────────────────────────────────────────────────┤
│  Routes:                                                         │
│  • /api/auth         - Authentication                           │
│  • /api/workspaces   - Workspace CRUD                           │
│  • /api/agents       - Agent execution                          │
│  • /api/terminal     - NL → commands                            │
│  • /api/optimizer    - Prompt optimization                      │
│  • /api/ads          - Ad campaigns                             │
│                                                                  │
│  Middleware:                                                     │
│  • authenticate      - JWT verification                         │
│  • checkTokenBudget  - Token limit enforcement                  │
│  • errorHandler      - Global error handling                    │
│  • logger            - Request logging                          │
├─────────────────────────────────────────────────────────────────┤
│  Core Services:                                                  │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │ AgentOrchestrator│  │ ProviderRegistry │                   │
│  │ - Execute agents │  │ - AI provider    │                   │
│  │ - Manage runs    │  │   abstraction    │                   │
│  │ - Track tokens   │  │ - Mock/Real APIs │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │  TokenOptimizer  │  │ ContextManager   │                   │
│  │ - Compress       │  │ - Smart caching  │                   │
│  │ - Cache          │  │ - Summaries      │                   │
│  │ - Templates      │  │ - Diff updates   │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                  │
│  ┌──────────────────┐                                          │
│  │TerminalTranslator│                                          │
│  │ - NL → commands  │                                          │
│  │ - Safety checks  │                                          │
│  │ - Explanations   │                                          │
│  └──────────────────┘                                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ Mongoose ODM
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                      MONGODB DATABASE                            │
├─────────────────────────────────────────────────────────────────┤
│  Collections:                                                    │
│  • users           - User accounts & preferences                │
│  • workspaces      - Projects with files & context             │
│  • agentruns       - Execution history                         │
│  • promptcaches    - Optimized prompts                         │
│  • adcampaigns     - Model provider ads                        │
│  • analytics       - Event tracking                            │
└─────────────────────────────────────────────────────────────────┘

External Integrations (Future):
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  DeepSeek V3 │  │    Ollama    │  │  OpenAI GPT  │
│     API      │  │  (Local AI)  │  │     API      │
└──────────────┘  └──────────────┘  └──────────────┘
```

---

## Data Flow

### 1. Agent Execution Flow

```
User Input (Prompt)
    ↓
Frontend: agentStore.executeAgent()
    ↓
API: POST /api/agents/run
    ↓
Middleware: authenticate + checkTokenBudget
    ↓
AgentOrchestrator.execute()
    ↓
    ├─→ ContextManager.getContext() (Smart context loading)
    ├─→ TokenOptimizer.optimize() (Compress prompt)
    ├─→ ProviderRegistry.execute() (Call AI provider)
    └─→ Save AgentRun + Update Stats
    ↓
Response: { success, agentRun, result, tokens }
    ↓
Frontend: Update UI + Show Results
```

### 2. Terminal Translation Flow

```
Natural Language Input
    ↓
Frontend: TerminalPanel input
    ↓
API: POST /api/terminal/translate
    ↓
TerminalTranslator.translate()
    ↓
    ├─→ Pattern Matching
    ├─→ Parameter Extraction
    ├─→ Safety Checks
    └─→ Generate Commands
    ↓
Response: { commands, explanation, warnings }
    ↓
Frontend: Display Commands + Confirmation
    ↓
User Confirms
    ↓
API: POST /api/terminal/execute
    ↓
Mock Execution (or Real Sandbox)
    ↓
Response: { results }
    ↓
Frontend: Display Output
```

### 3. Context Management Flow

```
Mode Switch (e.g., Chat → Dev)
    ↓
ContextManager.getContext(workspace, { strategy: 'smart' })
    ↓
Check Cache
    ├─→ Cache Hit: Return cached bundle
    └─→ Cache Miss:
        ↓
        ├─→ Check workspace.needsContextUpdate()
        ├─→ Generate workspace summary
        ├─→ Select relevant files (by recency/relevance)
        ├─→ Use file summaries for large files
        ├─→ Create context bundle
        └─→ Cache bundle
    ↓
Return optimized context (tokens saved!)
```

---

## Core Services

### AgentOrchestrator

**Purpose**: Orchestrates agent execution across different agent types.

**Key Methods**:
- `execute(params)`: Main execution method
- `executeDevAgent()`: Code assistance
- `executeDocsAgent()`: Documentation
- `executeDebugAgent()`: Error analysis
- `executeTerminalAgent()`: Command translation
- `executeRecipe()`: Workflow recipes

**Flow**:
1. Create AgentRun record
2. Load workspace context (optimized)
3. Optimize prompt if enabled
4. Call AI provider
5. Parse and store results
6. Update token usage stats

### ProviderRegistry

**Purpose**: Abstracts AI model providers behind unified interface.

**Key Methods**:
- `execute(provider, messages, options)`: Execute with provider
- `createProviderClient(provider)`: Factory for clients
- `listProviders()`: Get available providers

**Providers**:
- `mock`: Development/testing (default)
- `deepseek`: DeepSeek V3 API
- `ollama`: Local Ollama models
- `openai`: OpenAI GPT models

**Extension Point**: Add new provider by:
1. Define in `config/providers.js`
2. Implement client in `createProviderClient()`
3. Ready to use!

### TokenOptimizer

**Purpose**: Aggressive token optimization through multiple strategies.

**Key Methods**:
- `optimize(prompt, context)`: Main optimization
- `compressPrompt()`: Remove filler words
- `applyTemplate()`: Use task templates
- `optimizeCodeContext()`: Extract relevant code
- `checkCache()`: Reuse previous optimizations

**Strategies**:
1. **Template Matching**: Common tasks → concise templates
2. **Compression**: Remove unnecessary words
3. **Code Extraction**: Only send relevant code parts
4. **Caching**: Reuse optimized prompts

**Results**: Typically 30-50% token savings

### TerminalTranslator

**Purpose**: Convert natural language to shell commands and vice versa.

**Key Methods**:
- `translate(naturalLanguage)`: NL → commands
- `explain(command)`: Command → NL
- `executeCommands()`: Run commands (mocked)
- `checkSafety()`: Detect dangerous commands

**Pattern Matching**:
- Pre-defined patterns for common tasks
- Parameter extraction from NL
- Safety warnings for destructive commands

**Safety Features**:
- Dangerous command detection
- Confirmation required for risky operations
- Explanation before execution

### ContextManager

**Purpose**: Minimize token usage when switching modes or loading context.

**Key Methods**:
- `getContext(workspace, options)`: Get optimized context
- `getSmartContext()`: Summaries + changed files only
- `updateWorkspaceSummaries()`: Generate summaries
- `clearCache()`: Invalidate cache

**Context Strategies**:
1. **Full**: All files (expensive)
2. **Smart**: Summaries + recent files (recommended)
3. **Minimal**: Workspace summary only

**Optimization**:
- File hashing to detect changes
- In-memory cache (15min TTL)
- Summary generation for large files
- Diff-based updates

---

## Token Optimization Strategy

### Multi-Layer Approach

```
Layer 1: Input Optimization
├─ Remove filler words
├─ Apply templates
└─ Compress verbose instructions

Layer 2: Context Optimization
├─ Smart file selection
├─ Use summaries for large files
├─ Send diffs instead of full content
└─ Cache context bundles

Layer 3: Caching
├─ Prompt cache (30 days)
├─ Context cache (15 min)
└─ Workspace summaries

Layer 4: Provider Selection
├─ Choose most efficient model
├─ Use local models when possible
└─ Batch similar requests
```

### Token Budget System

**Per-User Budget**:
- Free: 50K tokens/day
- Premium: 500K tokens/day
- Resets daily at midnight

**Enforcement**:
- Middleware checks before execution
- Real-time budget tracking
- Warning at 80% usage
- Blocks at 100% usage

**Savings Tracking**:
- Log tokens saved per operation
- Show cumulative savings
- Gamify efficiency (future)

---

## Extensibility

### Adding New Agent Types

1. **Define Agent**:
```javascript
// In AgentOrchestrator
executeNewAgent(agentRun, workspace, prompt, context, provider) {
  // Your logic here
}
```

2. **Add Route Handler**:
```javascript
// In routes/agents.js
// No changes needed - already supports any agentType
```

3. **Update Frontend**:
```javascript
// In AgentPanel.jsx
const agentTypes = [
  ...existing,
  { value: 'new', label: 'New Agent', icon: '🔥' }
]
```

### Adding New AI Providers

1. **Define Provider**:
```javascript
// In config/providers.js
newProvider: {
  name: 'New Provider',
  type: 'api',
  baseUrl: 'https://api.newprovider.com',
  models: ['model-name'],
  // ... config
}
```

2. **Implement Client**:
```javascript
// In ProviderRegistry.js
createAPIClient(provider) {
  if (provider.id === 'newProvider') {
    return {
      async chat(messages, options) {
        // API integration
      }
    }
  }
}
```

3. **Add API Key**:
```bash
# In .env
NEWPROVIDER_API_KEY=your-key
```

### Adding Workflow Recipes

```javascript
// In AgentOrchestrator
getRecipe(recipeName) {
  const recipes = {
    'new-recipe': {
      name: 'New Recipe',
      description: 'Description',
      steps: [
        { action: 'step1', description: 'Do thing 1' },
        { action: 'step2', description: 'Do thing 2' }
      ]
    }
  }
}
```

---

## Security

### Authentication
- JWT tokens with 7-day expiry
- Bcrypt password hashing (10 rounds)
- Token stored in localStorage (with Zustand persist)

### Authorization
- Workspace ownership checks
- User-scoped queries
- Role-based access (user/premium/admin)

### Input Validation
- express-validator on all inputs
- Mongoose schema validation
- XSS protection via helmet

### Rate Limiting
- Token budget per user
- Can add request rate limiting (future)

### Command Execution Safety
- Dangerous command detection
- Confirmation required
- Sandboxed execution (future)

---

## Scaling Considerations

### Current Architecture (Single Server)
✅ Good for: 100-1K users
✅ Simple deployment
✅ Easy development

### Scaling Path

**Phase 1: Database Optimization**
- Add indexes on frequently queried fields
- Implement connection pooling
- Use MongoDB replica sets

**Phase 2: Caching Layer**
- Add Redis for:
  - Context cache (replace in-memory)
  - Prompt cache
  - Session management
  - Rate limiting

**Phase 3: Service Separation**
```
Frontend → Load Balancer
              ↓
         [API Server] × N
              ↓
         Message Queue (RabbitMQ)
              ↓
         [Agent Workers] × N
              ↓
         [MongoDB] + [Redis]
```

**Phase 4: Microservices**
- Auth Service
- Workspace Service
- Agent Service
- Terminal Service
- Optimizer Service

**Phase 5: Additional Infrastructure**
- CDN for static assets
- S3 for file storage
- Vector DB (Pinecone) for embeddings
- Real-time collaboration (WebSockets)

### Performance Targets

**Current (MVP)**:
- Response time: < 2s (agent execution)
- Concurrent users: 100
- Database queries: < 100ms

**Production**:
- Response time: < 500ms (API), < 5s (agent)
- Concurrent users: 10K+
- 99.9% uptime

---

## Future Enhancements

### Technical
1. **Real AI Integration**: Replace mocks with actual APIs
2. **Vector Database**: Embeddings for better context
3. **Sandboxed Terminal**: Docker containers for safe execution
4. **WebSocket Support**: Real-time collaboration
5. **File Upload**: Support larger files and binaries
6. **Git Integration**: Clone repos, commit changes
7. **Testing**: Unit, integration, E2E tests

### Features
1. **Collaborative Sessions**: Multiple users, one workspace
2. **Agent Memory**: Persistent conversation history
3. **Custom Agents**: User-defined agent behaviors
4. **Plugin System**: Third-party extensions
5. **Mobile App**: React Native mobile client
6. **IDE Extensions**: VS Code integration

### Business
1. **Payment Integration**: Stripe for premium
2. **Usage Analytics**: Detailed dashboards
3. **Team Workspaces**: Organization accounts
4. **API Access**: Public API for developers
5. **Marketplace**: Share recipes, prompts, agents

---

## Conclusion

AgentForge is architected for:
- **Token Efficiency**: Every decision optimizes for minimal token usage
- **Extensibility**: Easy to add providers, agents, features
- **Developer Experience**: Beautiful UI with instant feedback
- **Scalability**: Clear path from MVP to production scale
- **Monetization**: Built-in ad system and upgrade hooks

The modular service architecture and provider abstraction make it trivial to integrate real AI providers and scale the platform as it grows.

---

**Next Steps**: Follow [SETUP.md](./SETUP.md) to get started!
