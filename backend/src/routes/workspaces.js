const express = require('express');
const { body, validationResult } = require('express-validator');
const Workspace = require('../models/Workspace');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const Analytics = require('../models/Analytics');
const contextManager = require('../services/ContextManager');

const router = express.Router();

/**
 * @route   GET /api/workspaces
 * @desc    Get all workspaces for current user
 * @access  Private
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { archived = false } = req.query;
  
  const workspaces = await Workspace.find({
    owner: req.userId,
    isArchived: archived === 'true'
  })
  .sort({ updatedAt: -1 })
  .select('-files.content'); // Don't include file contents in list
  
  res.json({
    success: true,
    count: workspaces.length,
    workspaces
  });
}));

/**
 * @route   POST /api/workspaces
 * @desc    Create a new workspace
 * @access  Private
 */
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Workspace name is required'),
  body('description').optional().trim()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { name, description, tags } = req.body;
  
  const workspace = new Workspace({
    name,
    description,
    owner: req.userId,
    tags: tags || []
  });
  
  await workspace.save();
  
  // Update user stats
  req.user.stats.workspacesCreated += 1;
  await req.user.save();
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'workspace_created',
    workspace: workspace._id,
    metadata: { name, tags }
  });
  
  res.status(201).json({
    success: true,
    message: 'Workspace created successfully',
    workspace
  });
}));

/**
 * @route   GET /api/workspaces/:id
 * @desc    Get workspace by ID
 * @access  Private
 */
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  res.json({
    success: true,
    workspace
  });
}));

/**
 * @route   PUT /api/workspaces/:id
 * @desc    Update workspace
 * @access  Private
 */
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  const { name, description, tags, settings } = req.body;
  
  if (name) workspace.name = name;
  if (description !== undefined) workspace.description = description;
  if (tags) workspace.tags = tags;
  if (settings) {
    Object.assign(workspace.settings, settings);
  }
  
  await workspace.save();
  
  res.json({
    success: true,
    message: 'Workspace updated successfully',
    workspace
  });
}));

/**
 * @route   DELETE /api/workspaces/:id
 * @desc    Delete workspace
 * @access  Private
 */
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  await workspace.deleteOne();
  
  // Clear context cache
  contextManager.clearCache(workspace._id);
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'workspace_deleted',
    workspace: workspace._id
  });
  
  res.json({
    success: true,
    message: 'Workspace deleted successfully'
  });
}));

/**
 * @route   POST /api/workspaces/:id/files
 * @desc    Add or update file in workspace
 * @access  Private
 */
router.post('/:id/files', authenticate, [
  body('path').notEmpty().withMessage('File path is required'),
  body('content').isString()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  const { path, content } = req.body;
  
  const existingFile = workspace.getFile(path);
  const isNew = !existingFile;
  
  workspace.addOrUpdateFile(path, content);
  await workspace.save();
  
  // Update context summaries if needed
  if (workspace.settings.autoOptimize) {
    await contextManager.updateWorkspaceSummaries(workspace);
  }
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: isNew ? 'file_added' : 'file_modified',
    workspace: workspace._id,
    metadata: { path, size: Buffer.byteLength(content) }
  });
  
  res.json({
    success: true,
    message: `File ${isNew ? 'added' : 'updated'} successfully`,
    file: workspace.getFile(path)
  });
}));

/**
 * @route   DELETE /api/workspaces/:id/files
 * @desc    Remove file from workspace
 * @access  Private
 */
router.delete('/:id/files', authenticate, [
  body('path').notEmpty().withMessage('File path is required')
], asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  const { path } = req.body;
  
  workspace.removeFile(path);
  await workspace.save();
  
  // Track analytics
  await Analytics.track({
    user: req.userId,
    eventType: 'file_deleted',
    workspace: workspace._id,
    metadata: { path }
  });
  
  res.json({
    success: true,
    message: 'File deleted successfully'
  });
}));

/**
 * @route   GET /api/workspaces/:id/context
 * @desc    Get optimized context for workspace
 * @access  Private
 */
router.get('/:id/context', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  const { strategy, files } = req.query;
  
  const context = await contextManager.getContext(workspace, {
    strategy: strategy || workspace.settings.contextStrategy,
    files: files ? files.split(',') : undefined
  });
  
  res.json({
    success: true,
    context
  });
}));

/**
 * @route   POST /api/workspaces/:id/update-summaries
 * @desc    Update workspace and file summaries
 * @access  Private
 */
router.post('/:id/update-summaries', authenticate, asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  
  if (!workspace) {
    return res.status(404).json({
      success: false,
      error: 'Workspace not found'
    });
  }
  
  await contextManager.updateWorkspaceSummaries(workspace);
  
  res.json({
    success: true,
    message: 'Summaries updated successfully',
    summary: workspace.contextCache.workspaceSummary
  });
}));

module.exports = router;
