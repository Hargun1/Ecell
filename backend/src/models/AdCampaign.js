const mongoose = require('mongoose');

const adCampaignSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Ad title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  modelProviderName: {
    type: String,
    required: [true, 'Model provider name is required'],
    trim: true
  },
  
  link: {
    type: String,
    required: [true, 'Link is required'],
    trim: true
  },
  
  imageUrl: {
    type: String,
    default: ''
  },
  
  // Campaign status
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Priority for display ordering (higher = more prominent)
  priority: {
    type: Number,
    default: 0,
    index: true
  },
  
  // Campaign duration
  startDate: {
    type: Date,
    default: Date.now
  },
  
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  
  // Targeting (future feature)
  targeting: {
    userRoles: [{
      type: String,
      enum: ['user', 'premium', 'admin']
    }],
    regions: [{
      type: String
    }]
  },
  
  // Analytics
  impressionCount: {
    type: Number,
    default: 0
  },
  
  clickCount: {
    type: Number,
    default: 0
  },
  
  // Budget & billing (future feature)
  budget: {
    total: {
      type: Number,
      default: 0
    },
    spent: {
      type: Number,
      default: 0
    },
    costPerImpression: {
      type: Number,
      default: 0
    },
    costPerClick: {
      type: Number,
      default: 0
    }
  },
  
  // Additional metadata
  tags: [{
    type: String,
    trim: true
  }],
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
  
}, {
  timestamps: true
});

// Indexes
adCampaignSchema.index({ active: 1, priority: -1, startDate: -1 });
adCampaignSchema.index({ endDate: 1 });

/**
 * Check if campaign is currently active
 */
adCampaignSchema.methods.isCurrentlyActive = function() {
  const now = new Date();
  return this.active && 
         this.startDate <= now && 
         this.endDate >= now;
};

/**
 * Record an impression
 */
adCampaignSchema.methods.recordImpression = async function() {
  this.impressionCount += 1;
  this.budget.spent += this.budget.costPerImpression;
  await this.save();
};

/**
 * Record a click
 */
adCampaignSchema.methods.recordClick = async function() {
  this.clickCount += 1;
  this.budget.spent += this.budget.costPerClick;
  await this.save();
};

/**
 * Calculate click-through rate
 */
adCampaignSchema.methods.getCTR = function() {
  if (this.impressionCount === 0) return 0;
  return (this.clickCount / this.impressionCount) * 100;
};

/**
 * Get campaign performance summary
 */
adCampaignSchema.methods.getPerformance = function() {
  return {
    impressions: this.impressionCount,
    clicks: this.clickCount,
    ctr: this.getCTR(),
    budgetSpent: this.budget.spent,
    budgetRemaining: this.budget.total - this.budget.spent
  };
};

/**
 * Static method: Get active campaigns
 */
adCampaignSchema.statics.getActiveCampaigns = async function(limit = 10) {
  const now = new Date();
  
  return await this.find({
    active: true,
    startDate: { $lte: now },
    endDate: { $gte: now }
  })
  .sort({ priority: -1, createdAt: -1 })
  .limit(limit);
};

const AdCampaign = mongoose.model('AdCampaign', adCampaignSchema);

module.exports = AdCampaign;
