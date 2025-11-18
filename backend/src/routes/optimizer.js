const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const TokenOptimizer = require('../services/TokenOptimizer');
const PromptCache = require('../models/PromptCache');
const Analytics = require('../models/Analytics');

const router = express.Router();

/**
 * @route   POST /api/optimizer/optimize
 * @desc    Optimize a prompt
 * @access  Private
 */
router.post('/optimize', authenticate, [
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
  
  const tokenOptimizerInstance = new TokenOptimizer();
  const result = await tokenOptimizerInstance.optimize(prompt, context || {});
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'prompt_optimized',
    metadata: {
      technique: result.technique,
      cached: result.cached
    },
    tokensUsed: result.tokens.original,
    tokensSaved: result.tokens.saved
  });
  
  // Update user stats
  if (result.tokens.saved > 0) {
    await req.user.recordTokensSaved(result.tokens.saved);
  }
  
  res.json({
    success: true,
    ...result
  });
}));

/**
 * @route   GET /api/optimizer/stats
 * @desc    Get optimization statistics
 * @access  Private
 */
// Get available Quick Actions
router.get('/quick-actions', authenticate, asyncHandler(async (req, res) => {
  const tokenOptimizerInstance = new TokenOptimizer();
  const actions = tokenOptimizerInstance.getQuickActions();
  
  res.json({
    success: true,
    actions
  });
}));

// Apply Quick Action optimization
router.post('/quick-action', authenticate, [
  body('actionName').notEmpty().withMessage('Action name is required'),
  body('prompt').notEmpty().withMessage('Prompt is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { actionName, prompt, context } = req.body;
  const tokenOptimizerInstance = new TokenOptimizer();
  
  const result = await tokenOptimizerInstance.applyQuickAction(actionName, prompt, context);
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'quick_action_applied',
    metadata: {
      actionName,
      reductionPercent: result.stats.reductionPercent
    },
    tokensUsed: result.stats.originalTokens,
    tokensSaved: result.stats.originalTokens - result.stats.reducedTokens
  });
  
  // Update user stats
  if (result.stats.reductionPercent > 0) {
    const tokensSaved = result.stats.originalTokens - result.stats.reducedTokens;
    await req.user.recordTokensSaved(tokensSaved);
  }
  
  res.json({
    success: true,
    ...result
  });
}));

// PromptMin compression endpoint
router.post('/compress', authenticate, [
  body('text').notEmpty().withMessage('Text is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { text, maxTokens, mustKeep, reductionRatio } = req.body;
  const tokenOptimizerInstance = new TokenOptimizer();
  
  const result = tokenOptimizerInstance.compressPromptMin(text, {
    maxTokens,
    mustKeep: mustKeep || [],
    reductionRatio: reductionRatio || 0.6
  });
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'prompt_compressed',
    metadata: {
      method: 'promptmin',
      reductionPercent: result.stats.reductionPercent
    },
    tokensUsed: result.stats.originalTokens,
    tokensSaved: result.stats.originalTokens - result.stats.reducedTokens
  });
  
  res.json({
    success: true,
    ...result
  });
}));

router.get('/stats', authenticate, asyncHandler(async (req, res) => {
  const tokenOptimizerInstance = new TokenOptimizer();
  const globalStats = await tokenOptimizerInstance.getStats();
  
  const userStats = {
    totalTokensSaved: req.user.stats.totalTokensSaved,
    totalTokensUsed: req.user.stats.totalTokensUsed,
    savingsPercentage: req.user.stats.totalTokensUsed > 0
      ? ((req.user.stats.totalTokensSaved / req.user.stats.totalTokensUsed) * 100).toFixed(2)
      : 0
  };
  
  res.json({
    success: true,
    userStats,
    globalStats
  });
}));

/**
 * @route   GET /api/optimizer/library
 * @desc    Get prompt library (saved prompts)
 * @access  Private
 */
router.get('/library', authenticate, asyncHandler(async (req, res) => {
  const { limit = 20, sortBy = 'usageCount' } = req.query;
  
  const prompts = await PromptCache.find()
    .sort({ [sortBy]: -1 })
    .limit(parseInt(limit))
    .select('-original'); // Don't include original for privacy
  
  res.json({
    success: true,
    count: prompts.length,
    prompts: prompts.map(p => ({
      id: p._id,
      optimized: p.optimized,
      tokens: p.tokens,
      optimization: p.optimization,
      usageCount: p.usageCount,
      qualityScore: p.qualityScore,
      context: p.context
    }))
  });
}));

/**
 * @route   POST /api/optimizer/library/:id/rate
 * @desc    Rate a prompt optimization
 * @access  Private
 */
router.post('/library/:id/rate', authenticate, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { rating } = req.body;
  
  const prompt = await PromptCache.findById(req.params.id);
  
  if (!prompt) {
    return res.status(404).json({
      success: false,
      error: 'Prompt not found'
    });
  }
  
  await prompt.updateQuality(rating * 20); // Convert 1-5 to 0-100
  
  res.json({
    success: true,
    message: 'Rating recorded',
    qualityScore: prompt.qualityScore
  });
}));

/**
 * @route   GET /api/optimizer/templates
 * @desc    Get optimization templates
 * @access  Private
 */
router.get('/templates', authenticate, asyncHandler(async (req, res) => {
  const templates = [
    {
      name: 'Code Review',
      description: 'Optimized template for code review requests',
      template: 'Review code:\n{code}\nFocus: {focus}',
      estimatedTokens: 10,
      category: 'development'
    },
    {
      name: 'Bug Fix',
      description: 'Optimized template for bug fixing',
      template: 'Fix bug:\nError: {error}\nCode: {code}',
      estimatedTokens: 8,
      category: 'development'
    },
    {
      name: 'Refactor',
      description: 'Optimized template for code refactoring',
      template: 'Refactor:\n{code}\nGoal: {goal}',
      estimatedTokens: 7,
      category: 'development'
    },
    {
      name: 'Documentation',
      description: 'Optimized template for documentation generation',
      template: 'Document:\n{code}',
      estimatedTokens: 4,
      category: 'documentation'
    },
    {
      name: 'Explain',
      description: 'Optimized template for explanations',
      template: 'Explain:\n{content}',
      estimatedTokens: 3,
      category: 'general'
    }
  ];
  
  res.json({
    success: true,
    count: templates.length,
    templates
  });
}));

module.exports = router;
