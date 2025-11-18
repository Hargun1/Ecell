const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { generateToken, authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Analytics = require('../models/Analytics');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').trim().notEmpty().withMessage('Name is required')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, password, name } = req.body;
  
  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({
      success: false,
      error: 'User already exists with this email'
    });
  }
  
  // Create user
  const user = new User({
    email,
    passwordHash: password,
    name
  });
  
  await user.save();
  
  // Generate token
  const token = generateToken(user._id);
  
  // Track analytics
  await Analytics.track({
    user: user._id,
    eventType: 'signup',
    metadata: { method: 'email' },
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip
  });
  
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: user.toSafeObject()
  });
}));

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, password } = req.body;
  
  // Find user
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials'
    });
  }
  
  // Check password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials'
    });
  }
  
  // Check if active
  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      error: 'Account is inactive'
    });
  }
  
  // Generate token
  const token = generateToken(user._id);
  
  // Track analytics
  await Analytics.track({
    user: user._id,
    eventType: 'login',
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip
  });
  
  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: user.toSafeObject()
  });
}));

/**
 * @route   GET /api/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeObject()
  });
}));

/**
 * @route   PUT /api/auth/preferences
 * @desc    Update user preferences
 * @access  Private
 */
router.put('/preferences', authenticate, asyncHandler(async (req, res) => {
  const { theme, defaultModel, defaultProvider, autoOptimize, terminalSafeMode } = req.body;
  
  if (theme) req.user.preferences.theme = theme;
  if (defaultModel) req.user.preferences.defaultModel = defaultModel;
  if (defaultProvider) req.user.preferences.defaultProvider = defaultProvider;
  if (autoOptimize !== undefined) req.user.preferences.autoOptimize = autoOptimize;
  if (terminalSafeMode !== undefined) req.user.preferences.terminalSafeMode = terminalSafeMode;
  
  await req.user.save();
  
  res.json({
    success: true,
    message: 'Preferences updated',
    user: req.user.toSafeObject()
  });
}));

/**
 * @route   GET /api/auth/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get('/stats', authenticate, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    stats: {
      ...req.user.stats,
      tokenBudget: req.user.tokenBudget
    }
  });
}));

module.exports = router;
