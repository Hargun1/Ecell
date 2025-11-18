const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  
  tokenBudget: {
    daily: {
      type: Number,
      default: 50000  // 50K tokens per day for free users
    },
    used: {
      type: Number,
      default: 0
    },
    resetAt: {
      type: Date,
      default: () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        return tomorrow;
      }
    }
  },
  
  preferences: {
    theme: {
      type: String,
      enum: ['dark', 'light', 'system'],
      default: 'dark'
    },
    defaultModel: {
      type: String,
      default: 'mock'  // Start with mock provider
    },
    defaultProvider: {
      type: String,
      default: 'mock'
    },
    autoOptimize: {
      type: Boolean,
      default: true  // Auto-optimize prompts by default
    },
    terminalSafeMode: {
      type: Boolean,
      default: true  // Require confirmation before executing commands
    }
  },
  
  stats: {
    totalTokensUsed: {
      type: Number,
      default: 0
    },
    totalTokensSaved: {
      type: Number,
      default: 0
    },
    workspacesCreated: {
      type: Number,
      default: 0
    },
    agentRunsCompleted: {
      type: Number,
      default: 0
    }
  },
  
  role: {
    type: String,
    enum: ['user', 'premium', 'admin'],
    default: 'user'
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
  
}, {
  timestamps: true  // Adds createdAt and updatedAt
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });

/**
 * Hash password before saving
 */
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Compare password for authentication
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

/**
 * Check if user has available tokens
 */
userSchema.methods.hasTokensAvailable = function(requiredTokens) {
  // Reset budget if needed
  if (new Date() >= this.tokenBudget.resetAt) {
    this.tokenBudget.used = 0;
    this.tokenBudget.resetAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
  
  return (this.tokenBudget.daily - this.tokenBudget.used) >= requiredTokens;
};

/**
 * Deduct tokens from budget
 */
userSchema.methods.useTokens = async function(tokens) {
  // Reset budget if needed
  if (new Date() >= this.tokenBudget.resetAt) {
    this.tokenBudget.used = 0;
    this.tokenBudget.resetAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
  
  this.tokenBudget.used += tokens;
  this.stats.totalTokensUsed += tokens;
  await this.save();
};

/**
 * Add saved tokens to stats
 */
userSchema.methods.recordTokensSaved = async function(tokens) {
  this.stats.totalTokensSaved += tokens;
  await this.save();
};

/**
 * Get safe user object (without sensitive data)
 */
userSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
