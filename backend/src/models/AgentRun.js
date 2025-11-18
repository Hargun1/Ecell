const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true
  },
  reasoning: {
    type: String,
    default: ''
  },
  result: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  duration: {
    type: Number,  // milliseconds
    default: 0
  }
}, { _id: false });

const agentRunSchema = new mongoose.Schema({
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  agentType: {
    type: String,
    enum: ['dev', 'docs', 'debug', 'prompt-engineer', 'terminal', 'recipe'],
    required: true
  },
  
  // For recipe-based runs
  recipeName: {
    type: String,
    default: ''
  },
  
  input: {
    prompt: {
      type: String,
      required: true
    },
    
    // Files included in context
    files: [{
      type: String
    }],
    
    // Additional context
    context: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    
    // Original vs optimized prompt
    originalPrompt: {
      type: String,
      default: ''
    },
    
    wasOptimized: {
      type: Boolean,
      default: false
    }
  },
  
  output: {
    result: {
      type: String,
      default: ''
    },
    
    // Step-by-step agent reasoning
    steps: [stepSchema],
    
    // Files that were modified
    filesModified: [{
      path: String,
      changeType: {
        type: String,
        enum: ['created', 'modified', 'deleted']
      }
    }],
    
    // Commands executed (for terminal agent)
    commandsExecuted: [{
      command: String,
      output: String,
      exitCode: Number,
      timestamp: Date
    }],
    
    // Any errors or warnings
    warnings: [{
      type: String
    }]
  },
  
  tokens: {
    input: {
      type: Number,
      default: 0
    },
    output: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    },
    saved: {
      type: Number,
      default: 0  // Tokens saved via optimization
    }
  },
  
  provider: {
    name: {
      type: String,
      default: 'mock'
    },
    model: {
      type: String,
      default: 'mock-agent'
    }
  },
  
  status: {
    type: String,
    enum: ['queued', 'running', 'completed', 'failed', 'cancelled'],
    default: 'queued',
    index: true
  },
  
  error: {
    message: {
      type: String,
      default: ''
    },
    stack: {
      type: String,
      default: ''
    }
  },
  
  // Performance metrics
  performance: {
    queuedAt: {
      type: Date,
      default: Date.now
    },
    startedAt: {
      type: Date
    },
    completedAt: {
      type: Date
    },
    totalDuration: {
      type: Number,  // milliseconds
      default: 0
    }
  },
  
  // User feedback
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: {
      type: String
    }
  }
  
}, {
  timestamps: true
});

// Indexes for common queries
agentRunSchema.index({ workspace: 1, createdAt: -1 });
agentRunSchema.index({ user: 1, createdAt: -1 });
agentRunSchema.index({ status: 1, createdAt: -1 });
agentRunSchema.index({ agentType: 1, createdAt: -1 });

/**
 * Add a step to the agent run
 */
agentRunSchema.methods.addStep = function(action, reasoning, result) {
  this.output.steps.push({
    action,
    reasoning,
    result: result || '',
    timestamp: new Date()
  });
};

/**
 * Mark run as started
 */
agentRunSchema.methods.start = function() {
  this.status = 'running';
  this.performance.startedAt = new Date();
};

/**
 * Mark run as completed
 */
agentRunSchema.methods.complete = function(result) {
  this.status = 'completed';
  this.output.result = result;
  this.performance.completedAt = new Date();
  
  if (this.performance.startedAt) {
    this.performance.totalDuration = 
      this.performance.completedAt - this.performance.startedAt;
  }
  
  this.tokens.total = this.tokens.input + this.tokens.output;
};

/**
 * Mark run as failed
 */
agentRunSchema.methods.fail = function(error) {
  this.status = 'failed';
  this.error.message = error.message;
  this.error.stack = error.stack;
  this.performance.completedAt = new Date();
  
  if (this.performance.startedAt) {
    this.performance.totalDuration = 
      this.performance.completedAt - this.performance.startedAt;
  }
};

/**
 * Calculate token efficiency (saved vs total)
 */
agentRunSchema.methods.getEfficiency = function() {
  if (this.tokens.total === 0) return 0;
  return (this.tokens.saved / this.tokens.total) * 100;
};

const AgentRun = mongoose.model('AgentRun', agentRunSchema);

module.exports = AgentRun;
