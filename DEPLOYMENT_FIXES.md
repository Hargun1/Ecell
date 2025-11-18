# 🔧 Deployment Fixes & Setup Guide

## Issues Found and Fixed

### 1. ✅ MongoDB Connection Issues
**Problem:** MongoDB deprecated warnings and connection failures
**Status:** Fixed
- Removed deprecated `useNewUrlParser` and `useUnifiedTopology` options
- Added proper error handling

### 2. ⚠️ MongoDB Not Installed
**Problem:** MongoDB is not installed on the system
**Solution Options:**

#### Option A: Install MongoDB Locally (Recommended for Production)
```bash
# Windows (using Chocolatey)
choco install mongodb

# Or download from: https://www.mongodb.com/try/download/community
# Default connection: mongodb://localhost:27017/vandalai

# Start MongoDB service
net start MongoDB
```

#### Option B: Use MongoDB Atlas (Cloud - Free Tier Available)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account and cluster
3. Get connection string
4. Update `backend/.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vandalai
```

#### Option C: Use Docker (Quick Setup)
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 3. ✅ Port Conflict Handling
**Status:** Working
- `npm run kill-all` command available
- Automatic port conflict detection in startup script

### 4. 🔍 Potential Issues to Check

#### TypeScript Compilation (Advanced Terminal Backend)
The advanced terminal backend uses TypeScript and needs compilation:
```bash
cd "advanced terminal/backend"
npm run build
```

#### Missing Environment Variables
Verify all `.env` files have required values

## 🚀 Deployment-Ready Checklist

### Pre-Deployment Steps:

1. **Install MongoDB** (Choose one option above)

2. **Verify All Dependencies**
```bash
# Root dependencies
npm install

# Backend dependencies
cd backend && npm install && cd ..

# Frontend dependencies  
cd frontend && npm install && cd ..

# Advanced Terminal Backend
cd "advanced terminal/backend" && npm install && cd ../..

# Advanced Terminal Frontend
cd "advanced terminal/frontend" && npm install && cd ../..
```

3. **Build TypeScript Projects**
```bash
cd "advanced terminal/backend"
npm run build
cd ../..
```

4. **Configure Environment Variables**
Ensure all `.env` files are properly configured (see below)

5. **Test Individual Services**
```bash
# Test main backend
cd backend && npm start

# Test main frontend (new terminal)
cd frontend && npm run dev

# Test advanced terminal backend (new terminal)
cd "advanced terminal/backend" && npm run dev

# Test advanced terminal frontend (new terminal)
cd "advanced terminal/frontend" && npm start
```

6. **Run All Services**
```bash
npm start
```

## 📋 Environment Configuration

### backend/.env
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb://localhost:27017/vandalai
JWT_SECRET=<generate-secure-secret-key>
JWT_EXPIRE=7d
DEEPSEEK_API_KEY=<your-key>
OLLAMA_BASE_URL=http://localhost:11434
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=info
```

### advanced terminal/backend/.env
```env
NODE_ENV=production
PORT=3001
FRONTEND_URL=http://localhost:3000
OLLAMA_URL=http://localhost:11434
GROQ_API_KEY=<your-groq-api-key>
SAFETY_LEVEL=moderate
```

## 🔥 Common Issues & Solutions

### Issue: "Port already in use"
**Solution:**
```bash
npm run kill-all
npm start
```

### Issue: "MongoDB connection failed"
**Solution:**
1. Check if MongoDB is running
2. Verify `MONGODB_URI` in `backend/.env`
3. For Windows: `net start MongoDB`
4. For Docker: `docker start mongodb`

### Issue: "Cannot find module" errors
**Solution:**
```bash
# Clean install all dependencies
rm -rf node_modules package-lock.json
rm -rf backend/node_modules backend/package-lock.json
rm -rf frontend/node_modules frontend/package-lock.json
rm -rf "advanced terminal/backend/node_modules"
rm -rf "advanced terminal/frontend/node_modules"

npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
cd "advanced terminal/backend" && npm install && cd ..
cd "advanced terminal/frontend" && npm install && cd ..
```

### Issue: TypeScript build errors
**Solution:**
```bash
cd "advanced terminal/backend"
npm install --save-dev typescript ts-node @types/node
npm run build
```

## 🌐 Production Deployment

### Environment Variables for Production:
1. Set `NODE_ENV=production` in all `.env` files
2. Use strong, unique `JWT_SECRET`
3. Use MongoDB Atlas or secured MongoDB instance
4. Enable HTTPS/SSL
5. Set proper CORS origins
6. Configure rate limiting
7. Set up monitoring and logging

### Build Commands:
```bash
# Build frontend
cd frontend && npm run build

# Build advanced terminal frontend
cd "advanced terminal/frontend" && npm run build

# Build advanced terminal backend
cd "advanced terminal/backend" && npm run build
```

### Recommended Production Setup:
- Use PM2 or Docker for process management
- Use Nginx as reverse proxy
- Enable HTTPS with Let's Encrypt
- Use MongoDB Atlas or MongoDB with authentication
- Set up automated backups
- Configure monitoring (e.g., PM2, DataDog)

## 📊 Health Check Endpoints

After starting, verify services are running:
- Main Backend: http://localhost:5000/health
- Main Frontend: http://localhost:5173
- Terminal Backend: http://localhost:3001/api/health
- Terminal Frontend: http://localhost:3000

## 🎯 Next Steps

1. Install MongoDB (choose your preferred method)
2. Run `npm run kill-all` to clear any existing processes
3. Run `npm start` to start all services
4. Open http://localhost:5173 in your browser
5. Monitor console for any errors

## 📞 Support

If you encounter issues:
1. Check this guide first
2. Review logs in console
3. Check individual service logs
4. Verify all environment variables
5. Ensure all dependencies are installed
