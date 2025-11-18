require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const databaseManager = require('./config/database');
const { logger, appLogger } = require('./middleware/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const workspaceRoutes = require('./routes/workspaces');
const agentRoutes = require('./routes/agents');
const terminalRoutes = require('./routes/terminal');
const optimizerRoutes = require('./routes/optimizer');
const adRoutes = require('./routes/ads');

// Initialize express app
const app = express();

// Trust proxy (for correct IP addresses behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(logger());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: databaseManager.checkConnection() ? 'connected' : 'disconnected'
  });
});

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'Vandal AI API',
    version: '1.0.0',
    description: 'Agentic AI Hub for Developers',
    endpoints: {
      auth: '/api/auth',
      workspaces: '/api/workspaces',
      agents: '/api/agents',
      terminal: '/api/terminal',
      optimizer: '/api/optimizer',
      ads: '/api/ads'
    },
    documentation: 'https://github.com/agentforge/docs'
  });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/terminal', terminalRoutes);
app.use('/api/optimizer', optimizerRoutes);
app.use('/api/ads', adRoutes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Connect to database
    await databaseManager.connect();
    
    // Start listening
    app.listen(PORT, () => {
      console.log('');
      console.log('🚀 ════════════════════════════════════════════════════════');
      console.log(`   Vandal AI API Server`);
      console.log('   ════════════════════════════════════════════════════════');
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   Server:      http://localhost:${PORT}`);
      console.log(`   Health:      http://localhost:${PORT}/health`);
      console.log(`   API Info:    http://localhost:${PORT}/api`);
      console.log('   ════════════════════════════════════════════════════════');
      console.log('');
      
      appLogger.info('Server started successfully', {
        port: PORT,
        env: process.env.NODE_ENV
      });
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    appLogger.error('Server startup failed', { error: error.message });
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  appLogger.error('Unhandled rejection', { error: err.message, stack: err.stack });
  
  // Close server and exit
  databaseManager.disconnect().then(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  appLogger.error('Uncaught exception', { error: err.message, stack: err.stack });
  
  // Close server and exit
  databaseManager.disconnect().then(() => {
    process.exit(1);
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('⚠️  SIGTERM received, shutting down gracefully...');
  await databaseManager.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('⚠️  SIGINT received, shutting down gracefully...');
  await databaseManager.disconnect();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;
