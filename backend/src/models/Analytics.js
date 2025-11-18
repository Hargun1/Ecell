const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  eventType: {
    type: String,
    required: true,
    enum: [
      'workspace_created',
      'workspace_deleted',
      'agent_run',
      'terminal_execute',
      'prompt_optimized',
      'file_added',
      'file_modified',
      'file_deleted',
      'ad_impression',
      'ad_click',
      'recipe_executed',
      'login',
      'signup'
    ],
    index: true
  },
  
  // Event-specific data
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Resource references
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  
  agentRun: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AgentRun'
  },
  
  // Performance data
  duration: {
    type: Number,  // milliseconds
    default: 0
  },
  
  // Token usage for this event
  tokensUsed: {
    type: Number,
    default: 0
  },
  
  tokensSaved: {
    type: Number,
    default: 0
  },
  
  // User context
  userAgent: {
    type: String,
    default: ''
  },
  
  ipAddress: {
    type: String,
    default: ''
  },
  
  // Session tracking
  sessionId: {
    type: String,
    index: true
  }
  
}, {
  timestamps: true
});

// Indexes for analytics queries
analyticsSchema.index({ user: 1, createdAt: -1 });
analyticsSchema.index({ eventType: 1, createdAt: -1 });
analyticsSchema.index({ workspace: 1, createdAt: -1 });
analyticsSchema.index({ createdAt: -1 });

/**
 * Static method: Track event
 */
analyticsSchema.statics.track = async function(data) {
  return await this.create({
    user: data.user,
    eventType: data.eventType,
    metadata: data.metadata || {},
    workspace: data.workspace,
    agentRun: data.agentRun,
    duration: data.duration || 0,
    tokensUsed: data.tokensUsed || 0,
    tokensSaved: data.tokensSaved || 0,
    userAgent: data.userAgent || '',
    ipAddress: data.ipAddress || '',
    sessionId: data.sessionId
  });
};

/**
 * Static method: Get user analytics summary
 */
analyticsSchema.statics.getUserSummary = async function(userId, startDate, endDate) {
  const match = {
    user: mongoose.Types.ObjectId(userId)
  };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }
  
  const summary = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$eventType',
        count: { $sum: 1 },
        totalTokensUsed: { $sum: '$tokensUsed' },
        totalTokensSaved: { $sum: '$tokensSaved' },
        avgDuration: { $avg: '$duration' }
      }
    }
  ]);
  
  return summary;
};

/**
 * Static method: Get workspace analytics
 */
analyticsSchema.statics.getWorkspaceStats = async function(workspaceId, startDate, endDate) {
  const match = {
    workspace: mongoose.Types.ObjectId(workspaceId)
  };
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }
  
  const stats = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        totalTokensUsed: { $sum: '$tokensUsed' },
        totalTokensSaved: { $sum: '$tokensSaved' },
        avgDuration: { $avg: '$duration' }
      }
    }
  ]);
  
  return stats[0] || {
    totalEvents: 0,
    totalTokensUsed: 0,
    totalTokensSaved: 0,
    avgDuration: 0
  };
};

/**
 * Static method: Get platform-wide statistics
 */
analyticsSchema.statics.getPlatformStats = async function(startDate, endDate) {
  const match = {};
  
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }
  
  const stats = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$eventType',
        count: { $sum: 1 },
        totalTokensUsed: { $sum: '$tokensUsed' },
        totalTokensSaved: { $sum: '$tokensSaved' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
  
  return stats;
};

const Analytics = mongoose.model('Analytics', analyticsSchema);

module.exports = Analytics;
