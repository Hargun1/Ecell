# Vandal AI 🤖⚡

**Build with Power of Code - Without Writing Any**

Vandal AI combines powerful AI agents, natural language terminal, and aggressive token optimization into one beautiful platform - designed to give maximum power to free users.

## 🌟 Key Features

### Core Capabilities
- **Multiple AI Agents**: Dev, Docs, Debug, and Prompt Engineer agents
- **Natural Language Terminal**: Convert plain English to shell commands
- **Token Optimizer**: Aggressive prompt compression and caching
- **Smart Context Management**: Minimal re-reading between mode changes
- **Workflow Recipes**: One-click predefined development workflows

### Unique Features
1. **Agent Timeline** - Visual history of agent decisions
2. **Token Budget Mode** - Stay within daily token limits
3. **Prompt Library** - Save and share optimized prompts
4. **Command Playground** - Test commands safely before execution
5. **Explain My Workspace** - AI-generated project summaries

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion
- **Backend**: Node.js + Express + MongoDB
- **AI Providers**: Abstracted interface for DeepSeek, Ollama, and more

### Project Structure
```
agentforge/
├── backend/          # Express API server
├── frontend/         # React application
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB 6+
- npm or yarn

### Installation

1. **Clone and install dependencies**
```bash
cd backend && npm install
cd ../frontend && npm install
```

2. **Configure backend**
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and other settings
```

3. **Start development servers**
```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

4. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 📚 Documentation

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

#### Workspaces
- `GET /api/workspaces` - List workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace
- `PUT /api/workspaces/:id` - Update workspace
- `DELETE /api/workspaces/:id` - Delete workspace

#### Agents
- `POST /api/agents/run` - Execute agent
- `GET /api/agents/runs/:id` - Get run details
- `POST /api/agents/recipes` - Execute workflow recipe

#### Terminal
- `POST /api/terminal/translate` - Convert NL to commands
- `POST /api/terminal/explain` - Explain command
- `POST /api/terminal/execute` - Execute commands

#### Optimizer
- `POST /api/optimizer/optimize` - Optimize prompt

#### Ads
- `GET /api/ads/active` - Get active model ads

## 🎯 Business Model

AgentForge is free for core features with monetization through:

1. **AI Model Sponsorships**: Featured model providers
2. **Premium Features**: Higher token limits, priority queues, private GPU access
3. **Analytics & Insights**: Advanced usage analytics

## 🧪 Development Philosophy

### Token Efficiency
- Aggressive prompt compression
- Smart caching and context reuse
- Diff-based file updates
- Template-based common operations

### Extensibility
- Provider abstraction for easy model integration
- Plugin-like agent system
- Modular workflow recipes

## 🤝 Contributing

Contributions welcome! Please read our contributing guidelines.

## 📄 License

MIT License - See LICENSE file for details

## 🔗 Links

- Documentation: [Coming Soon]
- Discord Community: [Coming Soon]
- Twitter: [Coming Soon]

---

**Built with ❤️ for developers who want powerful AI without breaking the bank.**
