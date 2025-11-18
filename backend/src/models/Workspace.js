const mongoose = require('mongoose');
const crypto = require('crypto');

const fileSchema = new mongoose.Schema({
  path: {
    type: String,
    required: true
  },
  content: {
    type: String,
    default: ''
  },
  hash: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    default: 0
  },
  language: {
    type: String,
    default: 'text'
  },
  summary: {
    type: String,
    default: ''  // AI-generated summary for context optimization
  },
  lastModified: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const workspaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Workspace name is required'],
    trim: true,
    maxlength: [100, 'Workspace name cannot exceed 100 characters']
  },
  
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  files: [fileSchema],
  
  // Context cache for token optimization
  contextCache: {
    // Overall workspace summary
    workspaceSummary: {
      type: String,
      default: ''
    },
    
    // File summaries for quick context loading
    fileSummaries: {
      type: Map,
      of: String,
      default: new Map()
    },
    
    // Embeddings placeholder (would integrate with vector DB later)
    embeddings: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: new Map()
    },
    
    // Hash of the entire workspace state
    stateHash: {
      type: String,
      default: ''
    },
    
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  settings: {
    defaultAgent: {
      type: String,
      enum: ['dev', 'docs', 'debug', 'prompt-engineer'],
      default: 'dev'
    },
    
    autoOptimize: {
      type: Boolean,
      default: true
    },
    
    contextStrategy: {
      type: String,
      enum: ['full', 'smart', 'minimal'],
      default: 'smart'  // Smart context = summaries + changed files only
    },
    
    maxFilesInContext: {
      type: Number,
      default: 10
    }
  },
  
  stats: {
    totalAgentRuns: {
      type: Number,
      default: 0
    },
    totalTokensUsed: {
      type: Number,
      default: 0
    },
    totalTokensSaved: {
      type: Number,
      default: 0
    },
    filesCreated: {
      type: Number,
      default: 0
    },
    filesModified: {
      type: Number,
      default: 0
    }
  },
  
  // Collaborative features (foundation for future)
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['viewer', 'editor', 'admin'],
      default: 'viewer'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  isArchived: {
    type: Boolean,
    default: false
  },
  
  tags: [{
    type: String,
    trim: true
  }]
  
}, {
  timestamps: true
});

// Indexes
workspaceSchema.index({ owner: 1, createdAt: -1 });
workspaceSchema.index({ owner: 1, isArchived: 1 });
workspaceSchema.index({ tags: 1 });

/**
 * Calculate hash for file content
 */
function calculateHash(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Add or update a file in the workspace
 */
workspaceSchema.methods.addOrUpdateFile = function(filePath, content) {
  const hash = calculateHash(content);
  const size = Buffer.byteLength(content, 'utf8');
  
  const existingFileIndex = this.files.findIndex(f => f.path === filePath);
  
  const fileData = {
    path: filePath,
    content,
    hash,
    size,
    language: detectLanguage(filePath),
    lastModified: new Date()
  };
  
  if (existingFileIndex !== -1) {
    // Update existing file
    this.files[existingFileIndex] = fileData;
    this.stats.filesModified += 1;
  } else {
    // Add new file
    this.files.push(fileData);
    this.stats.filesCreated += 1;
  }
  
  // Invalidate context cache
  this.contextCache.lastUpdated = new Date();
  this.contextCache.stateHash = '';
};

/**
 * Remove a file from workspace
 */
workspaceSchema.methods.removeFile = function(filePath) {
  this.files = this.files.filter(f => f.path !== filePath);
  
  // Remove from cache
  if (this.contextCache.fileSummaries.has(filePath)) {
    this.contextCache.fileSummaries.delete(filePath);
  }
  
  this.contextCache.lastUpdated = new Date();
  this.contextCache.stateHash = '';
};

/**
 * Get file by path
 */
workspaceSchema.methods.getFile = function(filePath) {
  return this.files.find(f => f.path === filePath);
};

/**
 * Calculate workspace state hash
 */
workspaceSchema.methods.calculateStateHash = function() {
  const fileHashes = this.files.map(f => f.hash).sort().join('');
  return calculateHash(fileHashes);
};

/**
 * Check if workspace context needs update
 */
workspaceSchema.methods.needsContextUpdate = function() {
  const currentHash = this.calculateStateHash();
  return currentHash !== this.contextCache.stateHash;
};

/**
 * Detect programming language from file extension
 */
function detectLanguage(filePath) {
  const ext = filePath.split('.').pop().toLowerCase();
  const languageMap = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    go: 'go',
    rs: 'rust',
    php: 'php',
    rb: 'ruby',
    swift: 'swift',
    kt: 'kotlin',
    html: 'html',
    css: 'css',
    scss: 'scss',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    md: 'markdown',
    sh: 'bash',
    sql: 'sql'
  };
  
  return languageMap[ext] || 'text';
}

const Workspace = mongoose.model('Workspace', workspaceSchema);

module.exports = Workspace;
