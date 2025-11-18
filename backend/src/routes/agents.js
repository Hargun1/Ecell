const express = require('express');
const { body, validationResult } = require('express-validator');
const Workspace = require('../models/Workspace');
const AgentRun = require('../models/AgentRun');
const { authenticate, checkTokenBudget } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const agentOrchestrator = require('../services/AgentOrchestrator');
const Analytics = require('../models/Analytics');

const router = express.Router();

/**
 * @route   POST /api/agents/run
 * @desc    Execute an agent
 * @access  Private
 */
router.post('/run', authenticate, checkTokenBudget, [
  body('workspaceId').notEmpty().withMessage('Workspace ID is required'),
  body('agentType').isIn(['dev', 'docs', 'debug', 'prompt-engineer', 'terminal']).withMessage('Invalid agent type'),
  body('prompt').notEmpty().withMessage('Prompt is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { workspaceId, agentType, prompt, files, context, provider, optimize } = req.body;
  
  // Get workspace
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  // Execute agent
  const result = await agentOrchestrator.execute({
    workspace,
    user: req.user,
    agentType,
    prompt,
    files: files || [],
    context: context || {},
    provider: provider || req.user.preferences.defaultProvider || 'mock',
    optimize: optimize !== false && req.user.preferences.autoOptimize
  });
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'agent_run',
    workspace: workspace._id,
    agentRun: result.agentRun._id,
    metadata: { agentType, provider: result.agentRun.provider.name },
    tokensUsed: result.tokens.total,
    tokensSaved: result.tokens.saved || 0,
    duration: result.agentRun.performance.totalDuration
  });
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   POST /api/agents/recipes
 * @desc    Execute a workflow recipe
 * @access  Private
 */
router.post('/recipes', authenticate, checkTokenBudget, [
  body('workspaceId').notEmpty().withMessage('Workspace ID is required'),
  body('recipeName').notEmpty().withMessage('Recipe name is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { workspaceId, recipeName, recipeParams } = req.body;
  
  // Get workspace
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  // Execute recipe
  const result = await agentOrchestrator.executeRecipe({
    workspace,
    user: req.user,
    recipeName,
    recipeParams: recipeParams || {}
  });
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'recipe_executed',
    workspace: workspace._id,
    agentRun: result.agentRun._id,
    metadata: { recipeName }
  });
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   GET /api/agents/recipes
 * @desc    List available workflow recipes
 * @access  Private
 */
router.get('/recipes', authenticate, asyncHandler(async (req, res) => {
  const recipes = agentOrchestrator.listRecipes();
  
  res.json({
    success: true,
    count: recipes.length,
    recipes
  });
}));

/**
 * @route   GET /api/agents/runs/:id
 * @desc    Get agent run details
 * @access  Private
 */
router.get('/runs/:id', authenticate, asyncHandler(async (req, res) => {
  const agentRun = await AgentRun.findById(req.params.id)
    .populate('workspace', 'name')
    .populate('user', 'name email');
  
  if (!agentRun) {
    return res.status(404).json({
      success: false,
      error: 'Agent run not found'
    });
  }
  
  // Check ownership
  if (agentRun.user._id.toString() !== req.userId.toString()) {
    return res.status(403).json({
      success: false,
      error: 'Access denied'
    });
  }
  
  res.json({
    success: true,
    agentRun
  });
}));

/**
 * @route   GET /api/agents/runs
 * @desc    List agent runs for workspace or user
 * @access  Private
 */
router.get('/runs', authenticate, asyncHandler(async (req, res) => {
  const { workspaceId, agentType, status, limit = 20, skip = 0 } = req.query;
  
  const query = { user: req.userId };
  
  if (workspaceId) {
    // Verify workspace ownership
    const workspace = await Workspace.findOne({
      _id: workspaceId,
      owner: req.userId
    });
    
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }
    
    query.workspace = workspaceId;
  }
  
  if (agentType) query.agentType = agentType;
  if (status) query.status = status;
  
  const runs = await AgentRun.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip))
    .populate('workspace', 'name')
    .select('-output.steps'); // Exclude detailed steps for list view
  
  const total = await AgentRun.countDocuments(query);
  
  res.json({
    success: true,
    count: runs.length,
    total,
    runs
  });
}));

/**
 * @route   GET /api/agents/timeline/:workspaceId
 * @desc    Get agent timeline for workspace (unique feature)
 * @access  Private
 */
router.get('/timeline/:workspaceId', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.workspaceId,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  const runs = await AgentRun.find({
    workspace: workspace._id
  })
  .sort({ createdAt: 1 })
  .select('agentType input.prompt output.steps status tokens createdAt performance');
  
  // Format timeline
  const timeline = runs.map(run => ({
    id: run._id,
    type: run.agentType,
    prompt: run.input.prompt.substring(0, 100) + (run.input.prompt.length > 100 ? '...' : ''),
    steps: run.output.steps.map(s => ({
      action: s.action,
      reasoning: s.reasoning,
      timestamp: s.timestamp
    })),
    status: run.status,
    tokens: run.tokens,
    timestamp: run.createdAt,
    duration: run.performance.totalDuration
  }));
  
  res.json({
    success: true,
    workspace: {
      id: workspace._id,
      name: workspace.name
    },
    timeline
  });
}));

module.exports = router;
