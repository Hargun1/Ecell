const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const terminalTranslator = require('../services/TerminalTranslator');
const Analytics = require('../models/Analytics');

const router = express.Router();

/**
 * @route   POST /api/terminal/translate
 * @desc    Translate natural language to commands
 * @access  Private
 */
router.post('/translate', authenticate, [
  body('prompt').notEmpty().withMessage('Prompt is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { prompt, context } = req.body;
  
  // Add user's safe mode preference to context
  const translationContext = {
    ...context,
    safeMode: req.user.preferences.terminalSafeMode
  };
  
  const result = await terminalTranslator.translate(prompt, translationContext);
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'terminal_execute',
    metadata: {
      type: 'translate',
      commandCount: result.commands.length,
      dangerous: result.dangerous
    }
  });
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   POST /api/terminal/explain
 * @desc    Explain what a command does
 * @access  Private
 */
router.post('/explain', authenticate, [
  body('command').notEmpty().withMessage('Command is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { command } = req.body;
  
  const result = await terminalTranslator.explain(command);
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   POST /api/terminal/execute
 * @desc    Execute commands (mock implementation)
 * @access  Private
 */
router.post('/execute', authenticate, [
  body('commands').isArray().withMessage('Commands must be an array'),
  body('commands.*').notEmpty().withMessage('Each command must be non-empty')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { commands, confirmed } = req.body;
  
  // Execute commands
  const result = await terminalTranslator.executeCommands(commands, {
    confirmed: confirmed || false
  });
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'terminal_execute',
    metadata: {
      type: 'execute',
      commandCount: commands.length,
      success: result.success
    }
  });
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   GET /api/terminal/playground
 * @desc    Get command playground examples
 * @access  Private
 */
router.get('/playground', authenticate, asyncHandler(async (req, res) => {
  const examples = [
    {
      category: 'Project Setup',
      examples: [
        { nl: 'Create a new Node.js project called my-app', expectedCommands: ['mkdir my-app', 'cd my-app', 'npm init -y'] },
        { nl: 'Create a React application', expectedCommands: ['npx create-react-app my-app'] },
        { nl: 'Initialize a Git repository', expectedCommands: ['git init'] }
      ]
    },
    {
      category: 'Package Management',
      examples: [
        { nl: 'Install express', expectedCommands: ['npm install express'] },
        { nl: 'Install development dependencies', expectedCommands: ['npm install --save-dev jest eslint'] }
      ]
    },
    {
      category: 'File Operations',
      examples: [
        { nl: 'Create a file called index.js', expectedCommands: ['touch index.js'] },
        { nl: 'List all files', expectedCommands: ['ls -la'] },
        { nl: 'Show current directory', expectedCommands: ['pwd'] }
      ]
    },
    {
      category: 'Development',
      examples: [
        { nl: 'Start the development server', expectedCommands: ['npm run dev'] },
        { nl: 'Run tests', expectedCommands: ['npm test'] },
        { nl: 'Build the project', expectedCommands: ['npm run build'] }
      ]
    }
  ];
  
  res.json({
    success: true,
    examples
  });
}));

/**
 * @route   POST /api/terminal/open-advanced
 * @desc    Start the advanced terminal server
 * @access  Private
 */
router.post('/open-advanced', authenticate, asyncHandler(async (req, res) => {
  const { spawn } = require('child_process');
  const path = require('path');
  
  // Path to advanced terminal directory
  const advancedTerminalPath = path.join(__dirname, '../../../advanced terminal');
  
  try {
    // Check if server is already running
    const http = require('http');
    const checkServer = () => {
      return new Promise((resolve) => {
        const options = {
          hostname: 'localhost',
          port: 3001,
          path: '/api/health',
          method: 'GET',
          timeout: 2000
        };
        
        const req = http.request(options, (res) => {
          resolve(res.statusCode === 200);
        });
        
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
          req.destroy();
          resolve(false);
        });
        
        req.end();
      });
    };
    
    const isRunning = await checkServer();
    
    if (isRunning) {
      return res.json({
        success: true,
        message: 'Advanced terminal is already running',
        url: 'http://localhost:3000',
        alreadyRunning: true
      });
    }
    
    // Start the backend server
    const backendProcess = spawn('npm', ['run', 'dev:backend'], {
      cwd: advancedTerminalPath,
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    backendProcess.unref();
    
    // Start the frontend server
    const frontendProcess = spawn('npm', ['run', 'dev:frontend'], {
      cwd: advancedTerminalPath,
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    frontendProcess.unref();
    
    // Track analytics
    await Analytics.track({
      user: req.userId,
      eventType: 'terminal_execute',
      metadata: {
        type: 'open_advanced_terminal'
      }
    });
    
    res.json({
      success: true,
      message: 'Advanced terminal is starting...',
      url: 'http://localhost:3000',
      backendPid: backendProcess.pid,
      frontendPid: frontendProcess.pid
    });
  } catch (error) {
    console.error('Error starting advanced terminal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start advanced terminal',
      error: error.message
    });
  }
}));

/**
 * @route   POST /api/terminal/start-promptmin
 * @desc    Start the PromptMin optimizer servers
 * @access  Private
 */
router.post('/start-promptmin', authenticate, asyncHandler(async (req, res) => {
  const { spawn } = require('child_process');
  const path = require('path');
  
  // Path to promtMin directory
  const promptMinPath = path.join(__dirname, '../../../promtMin');
  
  try {
    // Check if server is already running
    const http = require('http');
    const checkServer = () => {
      return new Promise((resolve) => {
        const options = {
          hostname: 'localhost',
          port: 5000,
          path: '/api/health',
          method: 'GET',
          timeout: 2000
        };
        
        const req = http.request(options, (res) => {
          resolve(res.statusCode === 200);
        });
        
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
          req.destroy();
          resolve(false);
        });
        
        req.end();
      });
    };
    
    const isRunning = await checkServer();
    
    if (isRunning) {
      return res.json({
        success: true,
        message: 'PromptMin is already running',
        url: 'http://localhost:5174',
        alreadyRunning: true
      });
    }
    
    // Start the backend server
    const backendProcess = spawn('npm', ['run', 'dev'], {
      cwd: path.join(promptMinPath, 'server'),
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    backendProcess.unref();
    
    // Start the frontend server
    const frontendProcess = spawn('npm', ['run', 'dev'], {
      cwd: path.join(promptMinPath, 'client'),
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    frontendProcess.unref();
    
    // Track analytics
    await Analytics.track({
      user: req.userId,
      eventType: 'terminal_execute',
      metadata: {
        type: 'open_promptmin'
      }
    });
    
    res.json({
      success: true,
      message: 'PromptMin is starting...',
      url: 'http://localhost:5174',
      backendPid: backendProcess.pid,
      frontendPid: frontendProcess.pid
    });
  } catch (error) {
    console.error('Error starting PromptMin:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start PromptMin',
      error: error.message
    });
  }
}));

/**
 * @route   POST /api/terminal/start-recommendations
 * @desc    Start the AI Model Directory (Recommendations) servers
 * @access  Private
 */
router.post('/start-recommendations', authenticate, asyncHandler(async (req, res) => {
  const { spawn } = require('child_process');
  const path = require('path');
  
  // Path to terminal (3) directory
  const recommendationsPath = path.join(__dirname, '../../../terminal (3)/terminal');
  
  try {
    // Check if server is already running
    const http = require('http');
    const checkServer = () => {
      return new Promise((resolve) => {
        const options = {
          hostname: 'localhost',
          port: 5002,
          path: '/',
          method: 'GET',
          timeout: 2000
        };
        
        const req = http.request(options, (res) => {
          resolve(res.statusCode === 200);
        });
        
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
          req.destroy();
          resolve(false);
        });
        
        req.end();
      });
    };
    
    const isRunning = await checkServer();
    
    if (isRunning) {
      return res.json({
        success: true,
        message: 'AI Model Directory is already running',
        url: 'http://localhost:5175',
        alreadyRunning: true
      });
    }
    
    // Start the backend server
    const backendProcess = spawn('npm', ['run', 'dev'], {
      cwd: path.join(recommendationsPath, 'server'),
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    backendProcess.unref();
    
    // Start the frontend server
    const frontendProcess = spawn('npm', ['run', 'dev'], {
      cwd: path.join(recommendationsPath, 'client'),
      detached: true,
      stdio: 'ignore',
      shell: true
    });
    
    frontendProcess.unref();
    
    // Track analytics
    await Analytics.track({
      user: req.userId,
      eventType: 'terminal_execute',
      metadata: {
        type: 'open_recommendations'
      }
    });
    
    res.json({
      success: true,
      message: 'AI Model Directory is starting...',
      url: 'http://localhost:5175',
      backendPid: backendProcess.pid,
      frontendPid: frontendProcess.pid
    });
  } catch (error) {
    console.error('Error starting AI Model Directory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start AI Model Directory',
      error: error.message
    });
  }
}));

module.exports = router;
