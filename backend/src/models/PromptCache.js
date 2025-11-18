const mongoose = require('mongoose');
const crypto = require('crypto');

const promptCacheSchema = new mongoose.Schema({
  originalHash: {
    type: String,
    required: true
  },
  
  original: {
    type: String,
    required: true
  },
  
  optimized: {
    type: String,
    required: true
  },
  
  // Optimization metadata
  optimization: {
    technique: {
      type: String,
      enum: ['compression', 'template', 'summarization', 'chunking'],
      default: 'compression'
    },
    
    compressionRatio: {
      type: Number,
      default: 0
    },
    
    strategy: {
      type: String,
      default: ''
    }
  },
  
  // Token savings
  tokens: {
    original: {
      type: Number,
      required: true
    },
    optimized: {
      type: Number,
      required: true
    },
    saved: {
      type: Number,
      required: true
    },
    savingsPercentage: {
      type: Number,
      default: 0
    }
  },
  
  // Usage tracking
  usageCount: {
    type: Number,
    default: 1
  },
  
  lastUsed: {
    type: Date,
    default: Date.now
  },
  
  // Quality metrics
  qualityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0  // Can be updated based on user feedback
  },
  
  // Context information
  context: {
    agentType: {
      type: String
    },
    taskType: {
      type: String
    },
    language: {
      type: String
    }
  },
  
  // Expiration (for cache management)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
  
}, {
  timestamps: true
});

// Indexes
promptCacheSchema.index({ originalHash: 1 });
promptCacheSchema.index({ expiresAt: 1 });
promptCacheSchema.index({ usageCount: -1 });
promptCacheSchema.index({ 'tokens.savingsPercentage': -1 });

/**
 * Calculate hash for prompt
 */
function calculatePromptHash(prompt) {
  return crypto.createHash('sha256').update(prompt.trim()).digest('hex');
}

/**
 * Static method: Find or create cached optimization
 */
promptCacheSchema.statics.findOrCreate = async function(original, optimized, tokens) {
  const hash = calculatePromptHash(original);
  
  let cached = await this.findOne({ originalHash: hash });
  
  if (cached) {
    // Update usage
    cached.usageCount += 1;
    cached.lastUsed = new Date();
    await cached.save();
    return { cached, isNew: false };
  }
  
  // Create new cache entry
  const savingsPercentage = tokens.original > 0 
    ? ((tokens.saved / tokens.original) * 100).toFixed(2)
    : 0;
  
  cached = await this.create({
    originalHash: hash,
    original,
    optimized,
    tokens: {
      ...tokens,
      savingsPercentage
    }
  });
  
  return { cached, isNew: true };
};

/**
 * Update quality score based on feedback
 */
promptCacheSchema.methods.updateQuality = async function(rating) {
  // Simple moving average
  const alpha = 0.3;  // Weight for new rating
  this.qualityScore = this.qualityScore * (1 - alpha) + rating * alpha;
  await this.save();
};

/**
 * Check if cache entry is expired
 */
promptCacheSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt;
};

/**
 * Static method: Clean expired entries
 */
promptCacheSchema.statics.cleanExpired = async function() {
  const result = await this.deleteMany({
    expiresAt: { $lt: new Date() }
  });
  return result.deletedCount;
};

/**
 * Static method: Get optimization statistics
 */
promptCacheSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalEntries: { $sum: 1 },
        totalUsage: { $sum: '$usageCount' },
        avgSavingsPercentage: { $avg: '$tokens.savingsPercentage' },
        totalTokensSaved: { $sum: '$tokens.saved' }
      }
    }
  ]);
  
  return stats[0] || {
    totalEntries: 0,
    totalUsage: 0,
    avgSavingsPercentage: 0,
    totalTokensSaved: 0
  };
};

const PromptCache = mongoose.model('PromptCache', promptCacheSchema);

module.exports = PromptCache;
