const PromptCache = require('../models/PromptCache');
const FileHash = require('../models/FileHash');
const crypto = require('crypto');

// Import PromptMin compression logic
const STOP_WORDS = new Set([
  'the','is','in','at','of','a','and','to','for','on','with','as','by','an','be','this','that','from','or','are','it','was','if','we','you','our'
]);

function splitSentences(text) {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function tokenize(sentence) {
  return sentence
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

function buildFrequencyMap(sentences) {
  const freq = new Map();
  sentences.forEach((sentence) => {
    tokenize(sentence).forEach((word) => {
      freq.set(word, (freq.get(word) || 0) + 1);
    });
  });
  return freq;
}

function scoreSentence(sentence, freqMap) {
  const words = tokenize(sentence);
  if (!words.length) return 0;
  const score = words.reduce((sum, word) => sum + (freqMap.get(word) || 0), 0);
  return score / words.length;
}

function sentenceContainsKeywords(sentence, keywords = []) {
  if (!keywords.length) return false;
  const lower = sentence.toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword.toLowerCase().trim()));
}

function dedupeSentences(sentences) {
  const seen = new Set();
  return sentences.filter((sentence) => {
    const normalized = sentence.toLowerCase();
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

/**
 * Token Optimizer Service
 * 
 * Aggressive token optimization through:
 * 1. Prompt compression
 * 2. Template usage
 * 3. Caching
 * 4. Smart context selection
 * 
 * This is the core service for keeping costs low for free users.
 */
class TokenOptimizer {
  constructor() {
    this.templates = this.loadTemplates();
  }
  
  /**
   * Load prompt templates for common tasks
   */
  loadTemplates() {
    return {
      codeReview: {
        template: 'Review code:\n{code}\nFocus: {focus}',
        tokens: 10
      },
      bugFix: {
        template: 'Fix bug:\nError: {error}\nCode: {code}',
        tokens: 8
      },
      refactor: {
        template: 'Refactor:\n{code}\nGoal: {goal}',
        tokens: 7
      },
      documentation: {
        template: 'Document:\n{code}',
        tokens: 4
      },
      explain: {
        template: 'Explain:\n{content}',
        tokens: 3
      }
    };
  }
  
  /**
   * Enhanced optimization with file hashing and diff detection
   */
  async optimizeWithFileHashing(files = [], prompt, context = {}, userId = null) {
    if (!Array.isArray(files) || files.length === 0) {
      return this.optimize(prompt, context);
    }

    const startTime = Date.now();
    let totalTokensSaved = 0;
    let optimizedFiles = [];

    // Process each file with hash-based caching
    for (const file of files) {
      const fileHash = FileHash.generateHash(file.content, file.path);
      
      // Check if we have a cached optimization for this file
      const cached = await FileHash.findOne({
        hash: fileHash,
        userId: userId
      });

      if (cached) {
        // Cache hit - use optimized version
        await cached.incrementHit();
        optimizedFiles.push({
          path: file.path,
          content: cached.optimizedContent,
          originalTokens: cached.originalTokens,
          optimizedTokens: cached.optimizedTokens,
          cached: true
        });
        totalTokensSaved += cached.tokensSaved;
      } else {
        // Cache miss - optimize and store
        const optimizedContent = this.optimizeFileContent(file.content);
        const originalTokens = this.countTokens(file.content);
        const optimizedTokens = this.countTokens(optimizedContent);
        const tokensSaved = originalTokens - optimizedTokens;

        // Store in cache
        if (userId && tokensSaved > 0) {
          await FileHash.create({
            hash: fileHash,
            filePath: file.path,
            originalContent: file.content,
            optimizedContent: optimizedContent,
            originalTokens: originalTokens,
            optimizedTokens: optimizedTokens,
            tokensSaved: tokensSaved,
            compressionRatio: optimizedTokens / originalTokens,
            userId: userId,
            workspaceId: context.workspaceId,
            metadata: {
              fileSize: file.content.length,
              language: this.detectLanguage(file.path),
              complexity: this.calculateComplexity(file.content)
            }
          });
        }

        optimizedFiles.push({
          path: file.path,
          content: optimizedContent,
          originalTokens: originalTokens,
          optimizedTokens: optimizedTokens,
          cached: false
        });
        totalTokensSaved += tokensSaved;
      }
    }

    // Optimize the main prompt with file context
    const optimizedPrompt = this.optimizePromptWithFiles(prompt, optimizedFiles, context);

    return {
      originalPrompt: prompt,
      optimizedPrompt: optimizedPrompt,
      files: optimizedFiles,
      tokensSaved: totalTokensSaved,
      cacheHits: optimizedFiles.filter(f => f.cached).length,
      cacheMisses: optimizedFiles.filter(f => !f.cached).length,
      optimizationTime: Date.now() - startTime
    };
  }

  /**
   * PromptMin-powered compression with intelligent sentence ranking
   */
  compressPromptMin(text, options = {}) {
    const { maxTokens, reductionRatio = 0.6, mustKeep = [] } = options;
    const cleanedText = text?.trim() || '';

    const originalTokens = this.countTokens(cleanedText);
    if (!cleanedText) {
      return {
        reducedText: '',
        stats: {
          originalTokens: 0,
          reducedTokens: 0,
          reductionPercent: 0,
          keywordsPreserved: [],
          keywordsMissing: mustKeep,
        },
      };
    }

    const targetTokens = maxTokens
      ? Math.min(maxTokens, originalTokens)
      : Math.ceil(originalTokens * reductionRatio);

    const sentences = dedupeSentences(splitSentences(cleanedText));
    const freqMap = buildFrequencyMap(sentences);
    const prioritized = sentences
      .map((sentence) => ({
        text: sentence,
        score: scoreSentence(sentence, freqMap),
        forceKeep: sentenceContainsKeywords(sentence, mustKeep),
      }))
      .sort((a, b) => {
        if (a.forceKeep && !b.forceKeep) return -1;
        if (!a.forceKeep && b.forceKeep) return 1;
        return b.score - a.score;
      });

    const summary = [];
    let tokenBudget = targetTokens;
    prioritized.forEach((item) => {
      if (tokenBudget <= 0) return;
      const estimated = this.countTokens(item.text);
      if (item.forceKeep || estimated <= tokenBudget) {
        summary.push(item.text);
        tokenBudget -= estimated;
      }
    });

    if (!summary.length && prioritized.length) {
      summary.push(prioritized[0].text);
    }

    const reducedText = summary.join(' ');
    const reducedTokens = this.countTokens(reducedText);

    const keywordsPreserved = mustKeep.filter((keyword) =>
      reducedText.toLowerCase().includes(keyword.toLowerCase())
    );
    const keywordsMissing = mustKeep.filter(
      (keyword) => !keywordsPreserved.includes(keyword)
    );

    return {
      reducedText,
      stats: {
        originalTokens,
        reducedTokens,
        reductionPercent: originalTokens
          ? Number(((1 - reducedTokens / originalTokens) * 100).toFixed(2))
          : 0,
        keywordsPreserved,
        keywordsMissing,
      },
    };
  }

  /**
   * Quick Actions: Pre-built optimization templates
   */
  getQuickActions() {
    return [
      {
        name: 'Code Review',
        description: 'Optimize prompts for code review tasks',
        template: 'Review this code for bugs, performance issues, and best practices:',
        mustKeep: ['bugs', 'performance', 'security', 'best practices'],
        reductionRatio: 0.7
      },
      {
        name: 'Documentation',
        description: 'Generate concise documentation prompts',
        template: 'Generate clear documentation for:',
        mustKeep: ['API', 'function', 'parameters', 'returns', 'examples'],
        reductionRatio: 0.6
      },
      {
        name: 'Debug Assistant',
        description: 'Optimize error debugging prompts',
        template: 'Help debug this error:',
        mustKeep: ['error', 'stack trace', 'expected', 'actual', 'fix'],
        reductionRatio: 0.8
      },
      {
        name: 'Feature Planning',
        description: 'Streamline feature specification prompts',
        template: 'Plan implementation for:',
        mustKeep: ['requirements', 'architecture', 'timeline', 'dependencies'],
        reductionRatio: 0.5
      },
      {
        name: 'Testing Strategy',
        description: 'Optimize test generation prompts',
        template: 'Create comprehensive tests for:',
        mustKeep: ['unit tests', 'integration', 'edge cases', 'coverage'],
        reductionRatio: 0.7
      },
      {
        name: 'Refactoring Guide',
        description: 'Efficient code refactoring prompts',
        template: 'Refactor this code to improve:',
        mustKeep: ['maintainability', 'readability', 'performance', 'patterns'],
        reductionRatio: 0.6
      }
    ];
  }

  /**
   * Apply Quick Action optimization
   */
  async applyQuickAction(actionName, userPrompt, context = {}) {
    const action = this.getQuickActions().find(a => a.name === actionName);
    if (!action) {
      throw new Error(`Quick Action "${actionName}" not found`);
    }

    // Combine template with user prompt
    const combinedPrompt = `${action.template}\n\n${userPrompt}`;
    
    // Apply PromptMin compression with action-specific settings
    const compressed = this.compressPromptMin(combinedPrompt, {
      reductionRatio: action.reductionRatio,
      mustKeep: action.mustKeep
    });

    return {
      actionName: action.name,
      description: action.description,
      originalPrompt: userPrompt,
      templateUsed: action.template,
      optimizedPrompt: compressed.reducedText,
      stats: compressed.stats,
      keywordGuards: action.mustKeep
    };
  }

  /**
   * Optimize file content with advanced techniques
   */
  optimizeFileContent(content) {
    return content
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(/^\s*[\r\n]/gm, '')
      .replace(/console\.log\([^)]*\);?\s*/g, '')
      .replace(/debugger;?\s*/g, '')
      .replace(/\s*([{}();,=])\s*/g, '$1')
      .trim();
  }

  /**
   * Optimize prompt with file context
   */
  optimizePromptWithFiles(prompt, files, context) {
    const fileRefs = files.map(file => 
      `[${file.path}:${file.optimizedTokens}t]`
    ).join(' ');

    const essentialFiles = files
      .filter(file => file.optimizedTokens < 200)
      .map(file => `// ${file.path}\n${file.content}`)
      .join('\n\n');

    return `${prompt}\n\nFiles: ${fileRefs}\n${essentialFiles}`.trim();
  }

  /**
   * Detect programming language from file path
   */
  detectLanguage(filePath) {
    const ext = filePath.split('.').pop().toLowerCase();
    const languageMap = {
      js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
      py: 'python', rb: 'ruby', go: 'go', rs: 'rust', cpp: 'cpp', c: 'c',
      java: 'java', cs: 'csharp', php: 'php', html: 'html', css: 'css'
    };
    return languageMap[ext] || 'text';
  }

  /**
   * Calculate code complexity score
   */
  calculateComplexity(content) {
    let complexity = 1;
    complexity += (content.match(/\b(if|else|for|while|switch|catch|try)\b/g) || []).length;
    complexity += (content.match(/\b(function|def|class|method)\b/g) || []).length;
    return Math.min(complexity, 100);
  }

  /**
   * Main optimization function
   */
  async optimize(prompt, context = {}) {
    const startTime = Date.now();
    
    // Check cache first
    const cached = await this.checkCache(prompt);
    if (cached) {
      return {
        original: prompt,
        optimized: cached.optimized,
        tokens: {
          original: cached.tokens.original,
          optimized: cached.tokens.optimized,
          saved: cached.tokens.saved
        },
        cached: true,
        duration: Date.now() - startTime
      };
    }
    
    // Apply optimization techniques
    let optimized = prompt;
    let technique = 'compression';
    
    // 1. Try template matching
    const templateResult = this.applyTemplate(prompt, context);
    if (templateResult) {
      optimized = templateResult.prompt;
      technique = 'template';
    } else {
      // 2. Apply compression
      optimized = this.compressPrompt(prompt);
    }
    
    // 3. Remove redundancy
    optimized = this.removeRedundancy(optimized);
    
    // 4. Optimize code blocks
    if (context.code) {
      optimized = this.optimizeCodeContext(optimized, context.code);
    }
    
    // Calculate token savings
    const originalTokens = this.estimateTokens(prompt);
    const optimizedTokens = this.estimateTokens(optimized);
    const saved = originalTokens - optimizedTokens;
    
    // Cache the result
    await PromptCache.findOrCreate(prompt, optimized, {
      original: originalTokens,
      optimized: optimizedTokens,
      saved
    });
    
    return {
      original: prompt,
      optimized,
      tokens: {
        original: originalTokens,
        optimized: optimizedTokens,
        saved
      },
      technique,
      cached: false,
      duration: Date.now() - startTime
    };
  }
  
  /**
   * Check cache for previously optimized prompt
   */
  async checkCache(prompt) {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(prompt.trim()).digest('hex');
    
    const cached = await PromptCache.findOne({ originalHash: hash });
    
    if (cached && !cached.isExpired()) {
      // Update usage count
      cached.usageCount += 1;
      cached.lastUsed = new Date();
      await cached.save();
      
      return cached;
    }
    
    return null;
  }
  
  /**
   * Apply template if matches common pattern
   */
  applyTemplate(prompt, context) {
    const lowerPrompt = prompt.toLowerCase();
    
    // Detect task type
    if (lowerPrompt.includes('review') && context.code) {
      return {
        prompt: this.templates.codeReview.template
          .replace('{code}', this.truncateCode(context.code))
          .replace('{focus}', this.extractFocus(prompt) || 'quality'),
        template: 'codeReview'
      };
    }
    
    if (lowerPrompt.includes('bug') || lowerPrompt.includes('fix')) {
      return {
        prompt: this.templates.bugFix.template
          .replace('{error}', context.error || 'Unknown error')
          .replace('{code}', this.truncateCode(context.code || '')),
        template: 'bugFix'
      };
    }
    
    if (lowerPrompt.includes('refactor')) {
      return {
        prompt: this.templates.refactor.template
          .replace('{code}', this.truncateCode(context.code || ''))
          .replace('{goal}', this.extractGoal(prompt) || 'improve code'),
        template: 'refactor'
      };
    }
    
    if (lowerPrompt.includes('document')) {
      return {
        prompt: this.templates.documentation.template
          .replace('{code}', this.truncateCode(context.code || '')),
        template: 'documentation'
      };
    }
    
    if (lowerPrompt.includes('explain')) {
      return {
        prompt: this.templates.explain.template
          .replace('{content}', this.truncateText(context.content || prompt, 500)),
        template: 'explain'
      };
    }
    
    return null;
  }
  
  /**
   * Compress prompt by removing unnecessary words
   */
  compressPrompt(prompt) {
    let compressed = prompt;
    
    // Remove excessive whitespace
    compressed = compressed.replace(/\s+/g, ' ').trim();
    
    // Remove filler words
    const fillers = [
      'please', 'could you', 'would you', 'can you',
      'I would like', 'I want to', 'I need',
      'basically', 'actually', 'really',
      'just', 'simply', 'essentially'
    ];
    
    fillers.forEach(filler => {
      const regex = new RegExp(`\\b${filler}\\b`, 'gi');
      compressed = compressed.replace(regex, '');
    });
    
    // Clean up extra spaces again
    compressed = compressed.replace(/\s+/g, ' ').trim();
    
    // Convert to more concise form
    compressed = compressed.replace(/\bI am\b/g, "I'm");
    compressed = compressed.replace(/\byou are\b/g, "you're");
    compressed = compressed.replace(/\bdo not\b/g, "don't");
    compressed = compressed.replace(/\bcannot\b/g, "can't");
    
    return compressed;
  }
  
  /**
   * Remove redundant information
   */
  removeRedundancy(text) {
    // Remove repeated phrases
    const sentences = text.split(/[.!?]+/);
    const uniqueSentences = [];
    const seen = new Set();
    
    sentences.forEach(sentence => {
      const normalized = sentence.trim().toLowerCase();
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        uniqueSentences.push(sentence.trim());
      }
    });
    
    return uniqueSentences.join('. ') + '.';
  }
  
  /**
   * Optimize code context to send only relevant parts
   */
  optimizeCodeContext(prompt, code) {
    // If code is small, keep it all
    if (code.length < 500) {
      return prompt;
    }
    
    // Extract only relevant functions/classes mentioned in prompt
    const relevantParts = this.extractRelevantCode(code, prompt);
    
    if (relevantParts.length < code.length) {
      return prompt.replace(code, relevantParts);
    }
    
    return prompt;
  }
  
  /**
   * Extract code parts relevant to the prompt
   */
  extractRelevantCode(code, prompt) {
    // Simple implementation - in production, use AST parsing
    const lines = code.split('\n');
    
    // Extract function/class names mentioned in prompt
    const words = prompt.toLowerCase().split(/\W+/);
    
    const relevantLines = [];
    let inRelevantBlock = false;
    
    lines.forEach(line => {
      const lineLower = line.toLowerCase();
      
      // Check if this line is relevant
      const isRelevant = words.some(word => 
        word.length > 3 && lineLower.includes(word)
      );
      
      if (isRelevant || 
          lineLower.includes('function') || 
          lineLower.includes('class') ||
          lineLower.includes('const') ||
          lineLower.includes('export')) {
        inRelevantBlock = true;
      }
      
      if (inRelevantBlock) {
        relevantLines.push(line);
      }
      
      // End block detection (very simplistic)
      if (line.trim() === '}' || line.trim() === '') {
        inRelevantBlock = false;
      }
    });
    
    return relevantLines.length > 0 ? relevantLines.join('\n') : code;
  }
  
  /**
   * Truncate code to fit context
   */
  truncateCode(code, maxLength = 1000) {
    if (code.length <= maxLength) {
      return code;
    }
    
    return code.substring(0, maxLength) + '\n// ... (truncated)';
  }
  
  /**
   * Truncate text
   */
  truncateText(text, maxLength) {
    if (text.length <= maxLength) {
      return text;
    }
    
    return text.substring(0, maxLength) + '...';
  }
  
  /**
   * Extract focus/goal from prompt
   */
  extractFocus(prompt) {
    const focusMatch = prompt.match(/focus on (.+?)(?:\.|$)/i);
    return focusMatch ? focusMatch[1] : null;
  }
  
  extractGoal(prompt) {
    const goalMatch = prompt.match(/(?:to |goal:|goal is) (.+?)(?:\.|$)/i);
    return goalMatch ? goalMatch[1] : null;
  }
  
  /**
   * Estimate tokens (rough approximation)
   */
  estimateTokens(text) {
    // Rough estimate: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
  
  /**
   * Optimize file context for workspace
   */
  async optimizeWorkspaceContext(workspace, relevantFiles = []) {
    const context = {
      summary: workspace.contextCache.workspaceSummary || '',
      files: []
    };
    
    // If no specific files requested, use summaries
    if (relevantFiles.length === 0) {
      // Return only workspace summary
      return {
        type: 'summary',
        content: context.summary || 'Empty workspace',
        tokensEstimate: this.estimateTokens(context.summary || 'Empty workspace')
      };
    }
    
    // Get specific files with smart truncation
    relevantFiles.forEach(filePath => {
      const file = workspace.getFile(filePath);
      if (file) {
        // Use summary if available and file is large
        if (file.summary && file.size > 5000) {
          context.files.push({
            path: file.path,
            summary: file.summary,
            type: 'summary'
          });
        } else {
          context.files.push({
            path: file.path,
            content: this.truncateCode(file.content, 2000),
            type: 'full'
          });
        }
      }
    });
    
    return context;
  }
  
  /**
   * Get optimization statistics
   */
  async getStats() {
    return await PromptCache.getStats();
  }
}

// Singleton instance
const tokenOptimizer = new TokenOptimizer();

module.exports = tokenOptimizer;
