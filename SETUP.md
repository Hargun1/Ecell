# AgentForge Setup Guide

Complete setup instructions for the AgentForge platform.

## Prerequisites

- Node.js 18+ installed
- MongoDB 6+ installed and running
- npm or yarn package manager

## Quick Start

### 1. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Backend configuration
cd backend
cp .env.example .env

# Edit .env with your settings:
# - MONGODB_URI (default: mongodb://localhost:27017/agentforge)
# - JWT_SECRET (generate a secure random string)
# - PORT (default: 5000)
```

### 3. Start MongoDB

Ensure MongoDB is running on your system:

```bash
# macOS (with Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
net start MongoDB
```

### 4. Seed Database (Optional but Recommended)

```bash
cd backend
node scripts/seedDatabase.js
```

This creates:
- User account (email: hargun@vandalai.dev, password: password123)
- 3 starter workspaces with files
- Ad campaigns

### 5. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

Backend will run on http://localhost:5000

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Frontend will run on http://localhost:5173

### 6. Access the Application

Open your browser and navigate to:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Health Check: http://localhost:5000/health

## Login Credentials

After running the seed script:
- **Email:** hargun@vandalai.dev
- **Password:** password123

Or create a new account through the registration page.

## Project Structure

```
agentforge/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Express middleware
│   │   └── server.js        # Entry point
│   └── scripts/             # Utility scripts
└── frontend/
    ├── src/
    │   ├── components/      # React components
    │   ├── pages/           # Page components
    │   ├── store/           # Zustand state management
    │   ├── utils/           # Utility functions
    │   └── App.jsx          # Main app component
    └── public/              # Static assets
```

## Key Features to Test

### 1. Workspace Management
- Create a new workspace
- Add files to workspace
- Edit file content
- View workspace stats

### 2. AI Agents
- **Dev Agent**: Ask coding questions
- **Docs Agent**: Request documentation
- **Debug Agent**: Analyze errors
- **Terminal Agent**: Natural language commands

### 3. Natural Language Terminal
- Type: "Create a new Node.js project with Express"
- See translated commands
- Execute with confirmation

### 4. Token Optimization
- Navigate to Settings
- Enable auto-optimization
- Watch token savings accumulate

### 5. Workflow Recipes
- View available recipes
- Execute a recipe
- See step-by-step progress

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Workspaces
- `GET /api/workspaces` - List workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace
- `POST /api/workspaces/:id/files` - Add/update file

### Agents
- `POST /api/agents/run` - Execute agent
- `GET /api/agents/runs` - List agent runs
- `POST /api/agents/recipes` - Execute workflow recipe

### Terminal
- `POST /api/terminal/translate` - Natural language → commands
- `POST /api/terminal/explain` - Explain command
- `POST /api/terminal/execute` - Execute commands

### Optimizer
- `POST /api/optimizer/optimize` - Optimize prompt
- `GET /api/optimizer/stats` - Get optimization stats

### Ads
- `GET /api/ads/active` - Get active campaigns

## Integrating Real AI Providers

Currently, the platform uses mock implementations. To integrate real providers:

### DeepSeek Integration

1. Get API key from https://deepseek.com
2. Add to `.env`:
```
DEEPSEEK_API_KEY=your-key-here
```
3. Update `backend/src/services/ProviderRegistry.js` - `createAPIClient()` method
4. Implement actual API calls to DeepSeek endpoint

### Ollama Integration

1. Install Ollama: https://ollama.ai
2. Pull a model: `ollama pull codellama`
3. Update `OLLAMA_BASE_URL` in `.env` if needed
4. Update `backend/src/services/ProviderRegistry.js` - `createLocalClient()` method
5. Implement calls to Ollama API

### OpenAI Integration

1. Get API key from https://openai.com
2. Add to `.env`:
```
OPENAI_API_KEY=your-key-here
```
3. Install OpenAI SDK: `npm install openai`
4. Update provider registry

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongosh` should connect
- Check MONGODB_URI in .env
- Try: `mongodb://127.0.0.1:27017/agentforge` instead of localhost

### Port Already in Use
- Backend: Change PORT in backend/.env
- Frontend: Change port in frontend/vite.config.js

### CORS Issues
- Ensure FRONTEND_URL in backend/.env matches your frontend URL
- Default: http://localhost:5173

### Token Budget Not Updating
- Token budget resets daily at midnight
- Check user.tokenBudget.resetAt in MongoDB
- Manually reset: Update user document

## Development Tips

### Hot Reload
- Backend: Uses nodemon for auto-restart
- Frontend: Vite provides instant HMR

### Debugging
- Backend logs to console
- Frontend: Use React DevTools
- MongoDB: Use MongoDB Compass or mongosh

### Code Style
- Backend: Follow Node.js best practices
- Frontend: Follow React conventions
- Use meaningful variable names
- Comment complex logic

## Production Deployment

### Backend
```bash
cd backend
npm start
```

### Frontend
```bash
cd frontend
npm run build
# Serve dist/ folder with nginx or similar
```

### Environment Variables
- Set NODE_ENV=production
- Use strong JWT_SECRET
- Configure production MongoDB URI
- Set proper CORS origins

## Next Steps

1. **Add Real AI Integration**: Replace mock providers with actual APIs
2. **Implement Sandboxed Terminal**: Use Docker or VM for safe command execution
3. **Add Vector Database**: Integrate Pinecone/Weaviate for embeddings
4. **Enhance UI**: Add more animations and polish
5. **Add Tests**: Write unit and integration tests
6. **Payment Integration**: Add Stripe for premium features

## Support

For issues or questions:
- Check GitHub Issues
- Read documentation
- Join Discord community (coming soon)

---

**Built with ❤️ for developers who want powerful AI without breaking the bank.**
