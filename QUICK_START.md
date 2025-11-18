# 🚀 AgentForge - Quick Start Guide

Get up and running in 5 minutes!

---

## Prerequisites Checklist

Before starting, ensure you have:

- ✅ Node.js 18+ installed (`node --version`)
- ✅ MongoDB 6+ installed and running
- ✅ npm or yarn installed
- ✅ Git (for cloning)
- ✅ A code editor (VS Code recommended)

---

## 🎯 5-Minute Setup

### Step 1: Install Dependencies (2 minutes)

```bash
# Navigate to backend
cd backend
npm install

# Navigate to frontend
cd ../frontend
npm install
```

### Step 2: Configure Backend (1 minute)

```bash
# In backend directory
cd backend
cp .env.example .env

# Edit .env file with your settings:
# - MONGODB_URI=mongodb://localhost:27017/agentforge
# - JWT_SECRET=your-super-secret-key-here
# - PORT=5000
```

**Quick MongoDB Check:**
```bash
# Test MongoDB connection
mongosh
# If it connects, you're good! Type 'exit' to quit
```

### Step 3: Seed Database (1 minute)

```bash
# Still in backend directory
node scripts/seedDatabase.js
```

You'll see:
```
🌱 Starting database seeding...
✅ Connected to MongoDB
👤 Creating user...
📁 Creating workspaces...
📢 Creating ad campaigns...
🎉 Database seeding completed successfully!

📝 Login Credentials:
   Email: hargun@vandalai.dev
   Password: password123
```

### Step 4: Start Servers (1 minute)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

You'll see:
```
🚀 ════════════════════════════════════════════
   AgentForge API Server
   ════════════════════════════════════════════
   Environment: development
   Server:      http://localhost:5000
   Health:      http://localhost:5000/health
   API Info:    http://localhost:5000/api
   ════════════════════════════════════════════
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

You'll see:
```
  VITE v5.0.11  ready in 523 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Step 5: Open Browser

Navigate to: **http://localhost:5173**

---

## 🎮 First-Time User Journey

### 1. Login

```
Email: hargun@vandalai.dev
Password: password123
```

### 2. Explore Dashboard

You'll see:
- 📊 **Stats**: Workspaces, agent runs, tokens saved
- 📈 **Token Budget**: Visual progress bar
- 📁 **Workspaces**: 3 sample projects
- 📢 **Sponsored Ads**: Rotating AI providers

### 3. Open a Workspace

Click on **"E-Commerce API"** workspace to see:
- 📂 **File Explorer**: server.js, package.json
- 💻 **Code Editor**: Edit files
- 🤖 **Agent Panel**: Chat with AI
- ⚡ **Terminal Panel**: Natural language commands

### 4. Try the Dev Agent

In the Agent Panel:
1. Select **"Dev"** agent
2. Type: `"Review the server.js file and suggest improvements"`
3. Click Send
4. Watch the agent analyze and respond!

### 5. Try Natural Language Terminal

In the Terminal Panel:
1. Type: `"Create a new Node.js project called my-app"`
2. See the translated commands
3. Review safety warnings
4. Click **"Execute Commands"**
5. See the mock output!

### 6. Check Token Savings

Look at the dashboard to see:
- Total tokens used
- Tokens saved through optimization
- Efficiency percentage

---

## 🎨 Feature Showcase

### Create Your Own Workspace

1. Click **"New Workspace"** button
2. Enter name: "My Awesome Project"
3. Add description and tags
4. Click **"Create Workspace"**
5. Start adding files!

### Add Files

1. In workspace, click **"+"** in file explorer
2. Enter filename: `app.js`
3. Click **"Create"**
4. Start coding in the editor
5. Click **"Save"**

### Run Workflow Recipes

1. Go to Dashboard
2. Find **"Workflow Recipes"** section
3. Click **"Create CRUD API"**
4. Watch step-by-step execution
5. See the agent timeline!

### Optimize Prompts

1. Go to Settings
2. Enable **"Auto-optimize prompts"**
3. Go back to workspace
4. Ask agent a verbose question
5. Watch tokens get saved automatically!

---

## 🧪 Testing Checklist

Use this to verify everything works:

### Authentication
- [ ] Register new account works
- [ ] Login with demo account works
- [ ] Logout works
- [ ] Protected routes redirect to login

### Workspaces
- [ ] Can view workspace list
- [ ] Can create new workspace
- [ ] Can open workspace
- [ ] Can edit workspace details
- [ ] Can delete workspace

### Files
- [ ] Can add new file
- [ ] Can edit file content
- [ ] Can save file
- [ ] Can delete file
- [ ] File explorer updates

### Agents
- [ ] Dev agent responds
- [ ] Docs agent works
- [ ] Debug agent analyzes
- [ ] Terminal agent translates
- [ ] Agent timeline displays

### Terminal
- [ ] Natural language translates to commands
- [ ] Safety warnings show for dangerous commands
- [ ] Command explanation works
- [ ] Execution runs (mock)
- [ ] History displays correctly

### Token System
- [ ] Token budget displays
- [ ] Usage updates on agent run
- [ ] Savings tracked
- [ ] Warning at high usage
- [ ] Settings can toggle optimization

### UI/UX
- [ ] Animations work smoothly
- [ ] Dark theme looks good
- [ ] Buttons have hover effects
- [ ] Modals open/close
- [ ] Toast notifications appear
- [ ] Loading states show

---

## 🔧 Common Issues & Solutions

### Issue: MongoDB Connection Failed

**Error**: `MongoServerError: connect ECONNREFUSED`

**Solution**:
```bash
# Start MongoDB
# macOS:
brew services start mongodb-community

# Linux:
sudo systemctl start mongod

# Windows:
net start MongoDB
```

### Issue: Port Already in Use

**Error**: `EADDRINUSE: address already in use :::5000`

**Solution**:
```bash
# Find and kill process on port 5000
# macOS/Linux:
lsof -ti:5000 | xargs kill -9

# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or change port in backend/.env
PORT=5001
```

### Issue: Frontend Not Loading

**Error**: Blank page or build errors

**Solution**:
```bash
# Clear cache and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Issue: JWT Token Invalid

**Error**: `Invalid token` on API calls

**Solution**:
```bash
# Generate new JWT secret
# In backend/.env
JWT_SECRET=your-new-super-secret-random-string-here

# Then restart backend server
```

### Issue: Seed Script Fails

**Error**: Database seeding errors

**Solution**:
```bash
# Drop database and try again
mongosh
use agentforge
db.dropDatabase()
exit

# Run seed again
node scripts/seedDatabase.js
```

---

## 🎓 Next Steps

### Learn the Platform

1. **Read Documentation**:
   - [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical deep dive
   - [FEATURES.md](./FEATURES.md) - Feature explanations
   - [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) - Complete overview

2. **Explore Code**:
   - Backend services in `backend/src/services/`
   - Frontend components in `frontend/src/components/`
   - Data models in `backend/src/models/`

3. **Try Advanced Features**:
   - Agent timeline view
   - Workflow recipes
   - Prompt optimization
   - Token budget tracking

### Customize the Platform

1. **Change Branding**:
   - Update logo and colors in `frontend/tailwind.config.js`
   - Edit landing page copy in `frontend/src/pages/Landing.jsx`

2. **Add Your Own Recipes**:
   - Edit `backend/src/services/AgentOrchestrator.js`
   - Add to `getRecipe()` method

3. **Modify Token Budget**:
   - Change default in `backend/.env`
   - Update `DEFAULT_DAILY_TOKEN_BUDGET`

### Integrate Real AI

1. **Get API Keys**:
   - DeepSeek: https://deepseek.com
   - OpenAI: https://openai.com
   - Ollama: https://ollama.ai (local, free)

2. **Add to Environment**:
   ```bash
   # In backend/.env
   DEEPSEEK_API_KEY=your-key-here
   OPENAI_API_KEY=your-key-here
   ```

3. **Update Provider Code**:
   - Edit `backend/src/services/ProviderRegistry.js`
   - Replace mock implementations with real API calls

---

## 📊 Understanding the Dashboard

### Stats Cards

**Workspaces**: Total number of projects you've created

**Agent Runs**: How many times you've used AI agents

**Tokens Saved**: Total tokens saved through optimization (your efficiency!)

**Efficiency**: Percentage of tokens saved vs. used

### Token Budget Bar

- **Green**: Safe usage (0-60%)
- **Yellow**: High usage (60-80%)
- **Red**: Critical usage (80-100%)
- Resets daily at midnight

### Recent Activity

Shows your latest agent runs with:
- Agent type icon
- Timestamp
- Status badge (completed/failed/running)

### Workflow Recipes

Quick-access buttons for:
- Create CRUD API
- Refactor Codebase
- Generate Documentation

---

## 🎯 Pro Tips

### Maximize Token Savings

1. **Enable Auto-Optimization**: Go to Settings → Enable "Auto-optimize prompts"
2. **Use Smart Context**: Default strategy already optimized
3. **Select Specific Files**: When running agents, only include relevant files
4. **Use Recipes**: Pre-optimized workflows save tokens
5. **Check Prompt Library**: Reuse proven efficient prompts

### Improve Agent Responses

1. **Be Specific**: "Review error handling in auth.js" beats "review code"
2. **Provide Context**: Include error messages, logs, or goals
3. **Use Right Agent**: Debug for errors, Dev for code, Docs for documentation
4. **Follow Timeline**: Learn from agent's reasoning steps

### Organize Workspaces

1. **Use Tags**: Tag by technology (react, nodejs, python)
2. **Add Descriptions**: Future you will thank you
3. **Keep Files Small**: Easier for agents to process
4. **Regular Cleanup**: Delete unused workspaces

### Master the Terminal

1. **Start Simple**: "list files" or "show current directory"
2. **Review Commands**: Always check before executing
3. **Use Explanations**: Learn what commands do
4. **Try Playground**: Safe experimentation without risk

---

## 🚀 Deployment (Future)

### Development (Current)
```bash
npm run dev
```

### Production Build

**Backend:**
```bash
cd backend
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
# Serves dist/ folder with nginx or Vercel
```

### Environment Variables

Production `.env` must include:
```bash
NODE_ENV=production
MONGODB_URI=your-production-mongodb-uri
JWT_SECRET=strong-random-secret
FRONTEND_URL=https://your-domain.com
```

---

## 💬 Support & Help

### Documentation
- 📖 [README.md](./README.md) - Overview
- ⚙️ [SETUP.md](./SETUP.md) - Detailed setup
- 🏗️ [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical details
- ✨ [FEATURES.md](./FEATURES.md) - Feature docs
- 📊 [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) - Complete summary

### Troubleshooting
1. Check error messages carefully
2. Verify MongoDB is running
3. Check console logs (browser + terminal)
4. Review `.env` configuration
5. Try clearing cache and reinstalling

### Getting Help
- Read documentation thoroughly
- Check existing issues
- Review code comments
- Test with seed data first

---

## 🎉 You're Ready!

You now have:
✅ Platform running locally
✅ Demo account to explore
✅ Sample data loaded
✅ All features working
✅ Understanding of core concepts

**Time to build something amazing!** 🚀

---

## 📝 Quick Command Reference

```bash
# Start everything
cd backend && npm run dev        # Terminal 1
cd frontend && npm run dev       # Terminal 2

# Reset database
mongosh
use agentforge
db.dropDatabase()
exit
node backend/scripts/seedDatabase.js

# Fresh install
rm -rf node_modules package-lock.json
npm install

# Check MongoDB
mongosh
show dbs
use agentforge
show collections

# View logs
# Backend: Check terminal running backend
# Frontend: Browser console (F12)

# Stop servers
# Ctrl+C in each terminal
```

---

**Happy Building! 🎊**

Need help? Check the documentation or explore the code. Everything is commented and organized for easy understanding.

**Remember**: Use your credentials (hargun@vandalai.dev / password123) to access all features!
