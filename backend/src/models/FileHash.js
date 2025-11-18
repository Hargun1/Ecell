const mongoose = require('mongoose');
const crypto = require('crypto');

const fileHashSchema = new mongoose.Schema({
  hash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  filePath: {
    type: String,
    required: true
  },
  
  originalContent: {
    type: String,
    required: true
  },
  
  optimizedContent: {
    type: String,
    required: true
  },
  
  originalTokens: {
    type: Number,
    required: true
  },
  
  optimizedTokens: {
    type: Number,
    required: true
  },
  
  tokensSaved: {
    type: Number,
    required: true
  },
  
  compressionRatio: {
    type: Number,
    required: true
  },
  
  hitCount: {
    type: Number,
    default: 1
  },
  
  lastUsed: {
    type: Date,
    default: Date.now
  },
  
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  
  tags: [String],
  
  metadata: {
    fileSize: Number,
    language: String,
    complexity: Number
  }
  
}, {
  timestamps: true
});

// Compound indexes for better query performance
fileHashSchema.index({ userId: 1, hash: 1 });
fileHashSchema.index({ userId: 1, workspaceId: 1 });
fileHashSchema.index({ lastUsed: -1 });
fileHashSchema.index({ hitCount: -1 });

// Static method to generate file hash
fileHashSchema.statics.generateHash = function(content, filePath = '') {
  return crypto
    .createHash('sha256')
    .update(content + filePath)
    .digest('hex');
};

// Instance method to increment hit count
fileHashSchema.methods.incrementHit = async function() {
  this.hitCount += 1;
  this.lastUsed = new Date();
  await this.save();
  return this;
};

// Static method to cleanup old entries
fileHashSchema.statics.cleanup = async function(daysOld = 30, maxEntries = 10000) {
  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  
  // Remove old, rarely used entries
  const deleted = await this.deleteMany({
    lastUsed: { $lt: cutoffDate },
    hitCount: { $lt: 5 }
  });
  
  // If still too many entries, remove oldest
  const totalCount = await this.countDocuments();
  if (totalCount > maxEntries) {
    const excessCount = totalCount - maxEntries;
    const oldestEntries = await this.find()
      .sort({ lastUsed: 1 })
      .limit(excessCount)
      .select('_id');
    
    await this.deleteMany({
      _id: { $in: oldestEntries.map(e => e._id) }
    });
  }
  
  return deleted;
};

const FileHash = mongoose.model('FileHash', fileHashSchema);

module.exports = FileHash;