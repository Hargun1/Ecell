/**
 * Context Manager Service
 * 
 * Manages workspace context to minimize token usage when switching modes.
 * Implements smart caching, summaries, and diff-based updates.
 * 
 * Key strategies:
 * 1. File hashing to detect changes
 * 2. Summaries for large files
 * 3. Context bundles that can be reused
 * 4. Incremental updates (diffs only)
 */
class ContextManager {
  constructor() {
    this.contextBundles = new Map(); // In-memory cache of context bundles
  }
  
  /**
   * Get optimized context for workspace
   * Returns minimal context needed based on strategy
   */
  async getContext(workspace, options = {}) {
    const strategy = options.strategy || workspace.settings.contextStrategy || 'smart';
    
    switch (strategy) {
      case 'full':
        return this.getFullContext(workspace, options);
      case 'smart':
        return this.getSmartContext(workspace, options);
      case 'minimal':
        return this.getMinimalContext(workspace, options);
      default:
        return this.getSmartContext(workspace, options);
    }
  }
  
  /**
   * Full context - all files (expensive)
   */
  async getFullContext(workspace, options) {
    const files = options.files || workspace.files;
    
    return {
      strategy: 'full',
      workspaceId: workspace._id,
      workspaceName: workspace.name,
      files: files.map(f => ({
        path: f.path,
        content: f.content,
        language: f.language
      })),
      tokensEstimate: this.estimateTokens(files)
    };
  }
  
  /**
   * Smart context - summaries + changed files only
   */
  async getSmartContext(workspace, options) {
    const bundleKey = this.getBundleKey(workspace._id, options.mode || 'default');
    const cachedBundle = this.contextBundles.get(bundleKey);
    
    // Check if context is still valid
    if (cachedBundle && !workspace.needsContextUpdate()) {
      return {
        strategy: 'smart',
        cached: true,
        workspaceId: workspace._id,
        workspaceName: workspace.name,
        summary: workspace.contextCache.workspaceSummary,
        bundleKey,
        tokensEstimate: cachedBundle.tokensEstimate
      };
    }
    
    // Build new context
    const context = {
      strategy: 'smart',
      cached: false,
      workspaceId: workspace._id,
      workspaceName: workspace.name,
      summary: workspace.contextCache.workspaceSummary || this.generateSummary(workspace),
      files: []
    };
    
    // Get recently modified or relevant files
    const relevantFiles = this.selectRelevantFiles(workspace, options);
    
    relevantFiles.forEach(file => {
      if (file.size > 5000 && file.summary) {
        // Use summary for large files
        context.files.push({
          path: file.path,
          summary: file.summary,
          language: file.language,
          size: file.size,
          type: 'summary'
        });
      } else {
        // Include full content for small files
        context.files.push({
          path: file.path,
          content: file.content,
          language: file.language,
          type: 'full'
        });
      }
    });
    
    // Cache the bundle
    const tokensEstimate = this.estimateContextTokens(context);
    context.tokensEstimate = tokensEstimate;
    
    this.contextBundles.set(bundleKey, {
      context,
      tokensEstimate,
      createdAt: Date.now()
    });
    
    return context;
  }
  
  /**
   * Minimal context - workspace summary only
   */
  async getMinimalContext(workspace, options) {
    const summary = workspace.contextCache.workspaceSummary || 
                    this.generateSummary(workspace);
    
    return {
      strategy: 'minimal',
      workspaceId: workspace._id,
      workspaceName: workspace.name,
      summary,
      fileCount: workspace.files.length,
      tokensEstimate: Math.ceil(summary.length / 4)
    };
  }
  
  /**
   * Get diff-based context (only changes since last interaction)
   */
  async getDiffContext(workspace, lastStateHash) {
    const currentHash = workspace.calculateStateHash();
    
    if (currentHash === lastStateHash) {
      return {
        strategy: 'diff',
        hasChanges: false,
        message: 'No changes since last interaction'
      };
    }
    
    // Find changed files
    const changedFiles = this.findChangedFiles(workspace, lastStateHash);
    
    return {
      strategy: 'diff',
      hasChanges: true,
      changedFiles: changedFiles.map(f => ({
        path: f.path,
        changeType: f.changeType, // 'added', 'modified', 'deleted'
        content: f.changeType !== 'deleted' ? f.content : undefined,
        diff: f.diff
      })),
      tokensEstimate: this.estimateTokens(changedFiles)
    };
  }
  
  /**
   * Select most relevant files based on context
   */
  selectRelevantFiles(workspace, options) {
    let files = [...workspace.files];
    
    // If specific files requested
    if (options.files && options.files.length > 0) {
      files = files.filter(f => options.files.includes(f.path));
    }
    
    // Sort by relevance
    files.sort((a, b) => {
      // Recently modified first
      return b.lastModified - a.lastModified;
    });
    
    // Limit number of files
    const maxFiles = options.maxFiles || workspace.settings.maxFilesInContext || 10;
    files = files.slice(0, maxFiles);
    
    return files;
  }
  
  /**
   * Generate workspace summary
   */
  generateSummary(workspace) {
    const filesByType = {};
    
    workspace.files.forEach(file => {
      const lang = file.language || 'unknown';
      if (!filesByType[lang]) {
        filesByType[lang] = [];
      }
      filesByType[lang].push(file.path);
    });
    
    const summary = [
      `Workspace: ${workspace.name}`,
      workspace.description ? `Description: ${workspace.description}` : '',
      `Files: ${workspace.files.length}`,
      '',
      'File structure:'
    ];
    
    Object.keys(filesByType).forEach(type => {
      summary.push(`  ${type}: ${filesByType[type].length} files`);
      if (filesByType[type].length <= 5) {
        filesByType[type].forEach(path => {
          summary.push(`    - ${path}`);
        });
      }
    });
    
    return summary.filter(s => s !== '').join('\n');
  }
  
  /**
   * Generate file summary
   */
  async generateFileSummary(file) {
    // Simple summary for now - in production, use AI
    const lines = file.content.split('\n');
    const summary = [];
    
    summary.push(`File: ${file.path} (${file.language})`);
    summary.push(`Size: ${file.size} bytes, ${lines.length} lines`);
    
    // Extract key elements based on language
    if (file.language === 'javascript' || file.language === 'typescript') {
      const functions = lines.filter(l => 
        l.includes('function') || l.includes('=>')
      ).length;
      const classes = lines.filter(l => l.includes('class')).length;
      summary.push(`Contains: ${functions} functions, ${classes} classes`);
    }
    
    return summary.join('\n');
  }
  
  /**
   * Update workspace summaries
   */
  async updateWorkspaceSummaries(workspace) {
    // Generate workspace-level summary
    workspace.contextCache.workspaceSummary = this.generateSummary(workspace);
    
    // Generate file summaries for large files
    for (const file of workspace.files) {
      if (file.size > 5000 && !file.summary) {
        file.summary = await this.generateFileSummary(file);
      }
    }
    
    // Update state hash
    workspace.contextCache.stateHash = workspace.calculateStateHash();
    workspace.contextCache.lastUpdated = new Date();
    
    await workspace.save();
  }
  
  /**
   * Find changed files (simplified version)
   */
  findChangedFiles(workspace, lastStateHash) {
    // In production, would compare with previous state
    // For now, return recently modified files
    return workspace.files
      .filter(f => {
        const timeSinceModified = Date.now() - f.lastModified.getTime();
        return timeSinceModified < 60 * 60 * 1000; // Last hour
      })
      .map(f => ({
        ...f,
        changeType: 'modified'
      }));
  }
  
  /**
   * Clear cached bundles for workspace
   */
  clearCache(workspaceId) {
    const keys = Array.from(this.contextBundles.keys());
    keys.forEach(key => {
      if (key.startsWith(workspaceId.toString())) {
        this.contextBundles.delete(key);
      }
    });
  }
  
  /**
   * Get bundle key for caching
   */
  getBundleKey(workspaceId, mode) {
    return `${workspaceId}-${mode}`;
  }
  
  /**
   * Estimate tokens for files
   */
  estimateTokens(files) {
    let total = 0;
    files.forEach(file => {
      total += Math.ceil(file.content.length / 4);
    });
    return total;
  }
  
  /**
   * Estimate tokens for context object
   */
  estimateContextTokens(context) {
    let total = 0;
    
    if (context.summary) {
      total += Math.ceil(context.summary.length / 4);
    }
    
    if (context.files) {
      context.files.forEach(file => {
        if (file.content) {
          total += Math.ceil(file.content.length / 4);
        }
        if (file.summary) {
          total += Math.ceil(file.summary.length / 4);
        }
      });
    }
    
    return total;
  }
  
  /**
   * Clean up old cached bundles
   */
  cleanupCache() {
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutes
    
    const keys = Array.from(this.contextBundles.keys());
    keys.forEach(key => {
      const bundle = this.contextBundles.get(key);
      if (now - bundle.createdAt > maxAge) {
        this.contextBundles.delete(key);
      }
    });
  }
}

// Singleton instance
const contextManager = new ContextManager();

// Periodic cache cleanup
setInterval(() => {
  contextManager.cleanupCache();
}, 15 * 60 * 1000); // Every 15 minutes

module.exports = contextManager;
