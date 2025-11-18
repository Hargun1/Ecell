const AgentRun = require('../models/AgentRun');
const providerRegistry = require('./ProviderRegistry');
const tokenOptimizer = require('./TokenOptimizer');
const contextManager = require('./ContextManager');
const terminalTranslator = require('./TerminalTranslator');

/**
 * Agent Orchestrator Service
 * 
 * Orchestrates agent execution across different types:
 * - Dev Agent: Code analysis, generation, refactoring
 * - Docs Agent: Documentation, research, summaries
 * - Debug Agent: Error analysis, troubleshooting
 * - Prompt Engineer Agent: Prompt optimization
 * - Terminal Agent: Natural language to commands
 */
class AgentOrchestrator {
  constructor() {
    this.activeRuns = new Map();
  }
  
  /**
   * Execute an agent
   */
  async execute(params) {
    const {
      workspace,
      user,
      agentType,
      prompt,
      files = [],
      context = {},
      provider = 'mock',
      optimize = true
    } = params;
    
    // Create agent run record
    const agentRun = new AgentRun({
      workspace: workspace._id,
      user: user._id,
      agentType,
      input: {
        prompt,
        files,
        context
      },
      provider: {
        name: provider,
        model: context.model || 'default'
      }
    });
    
    await agentRun.save();
    this.activeRuns.set(agentRun._id.toString(), agentRun);
    
    try {
      // Start execution
      agentRun.start();
      await agentRun.save();
      
      // Execute based on agent type
      let result;
      switch (agentType) {
        case 'dev':
          result = await this.executeDevAgent(agentRun, workspace, prompt, context, provider, optimize);
          break;
        case 'docs':
          result = await this.executeDocsAgent(agentRun, workspace, prompt, context, provider, optimize);
          break;
        case 'debug':
          result = await this.executeDebugAgent(agentRun, workspace, prompt, context, provider, optimize);
          break;
        case 'prompt-engineer':
          result = await this.executePromptEngineerAgent(agentRun, prompt, context);
          break;
        case 'terminal':
          result = await this.executeTerminalAgent(agentRun, prompt, context);
          break;
        default:
          throw new Error(`Unknown agent type: ${agentType}`);
      }
      
      // Complete run
      agentRun.complete(result.response);
      agentRun.tokens = result.tokens;
      await agentRun.save();
      
      // Update workspace stats
      workspace.stats.totalAgentRuns += 1;
      workspace.stats.totalTokensUsed += result.tokens.total;
      workspace.stats.totalTokensSaved += result.tokens.saved || 0;
      await workspace.save();
      
      // Update user token usage
      await user.useTokens(result.tokens.total);
      if (result.tokens.saved) {
        await user.recordTokensSaved(result.tokens.saved);
      }
      
      this.activeRuns.delete(agentRun._id.toString());
      
      return {
        success: true,
        agentRun: agentRun.toObject(),
        result: result.response,
        tokens: result.tokens
      };
      
    } catch (error) {
      agentRun.fail(error);
      await agentRun.save();
      
      this.activeRuns.delete(agentRun._id.toString());
      
      throw error;
    }
  }
  
  /**
   * Dev Agent - code assistance
   */
  async executeDevAgent(agentRun, workspace, prompt, context, provider, optimize) {
    agentRun.addStep('analyze', 'Analyzing development request');
    
    // Get workspace context
    const workspaceContext = await contextManager.getContext(workspace, {
      strategy: 'smart',
      mode: 'dev',
      files: context.files
    });
    
    agentRun.addStep('context', `Loaded context: ${workspaceContext.strategy}, ${workspaceContext.tokensEstimate} tokens`);
    
    // Build messages
    let systemMessage = `You are a senior developer assistant. Help with code tasks efficiently.
Workspace: ${workspace.name}
${workspaceContext.summary || ''}`;
    
    let userMessage = prompt;
    
    // Optimize if requested
    let originalPrompt = prompt;
    let tokensSaved = 0;
    
    if (optimize) {
      agentRun.addStep('optimize', 'Optimizing prompt for token efficiency');
      
      const optimized = await tokenOptimizer.optimize(prompt, {
        code: context.code,
        agentType: 'dev'
      });
      
      userMessage = optimized.optimized;
      tokensSaved = optimized.tokens.saved;
      
      agentRun.input.wasOptimized = true;
      agentRun.input.originalPrompt = originalPrompt;
    }
    
    const messages = [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ];
    
    agentRun.addStep('execute', `Calling ${provider} provider`);
    
    // Call provider
    const result = await providerRegistry.execute(provider, messages, {
      agentType: 'dev',
      model: context.model
    });
    
    return {
      response: result.response,
      tokens: {
        input: result.tokensUsed.input,
        output: result.tokensUsed.output,
        total: result.tokensUsed.total,
        saved: tokensSaved
      }
    };
  }
  
  /**
   * Docs Agent - documentation assistance
   */
  async executeDocsAgent(agentRun, workspace, prompt, context, provider, optimize) {
    agentRun.addStep('analyze', 'Analyzing documentation request');
    
    const workspaceContext = await contextManager.getContext(workspace, {
      strategy: 'minimal',
      mode: 'docs'
    });
    
    agentRun.addStep('context', 'Loaded workspace summary');
    
    const systemMessage = `You are a documentation specialist. Help create clear, comprehensive documentation.
Workspace: ${workspace.name}
${workspaceContext.summary || ''}`;
    
    const messages = [
      { role: 'system', content: systemMessage },
      { role: 'user', content: prompt }
    ];
    
    agentRun.addStep('execute', `Calling ${provider} provider`);
    
    const result = await providerRegistry.execute(provider, messages, {
      agentType: 'docs'
    });
    
    return {
      response: result.response,
      tokens: result.tokensUsed
    };
  }
  
  /**
   * Debug Agent - error analysis
   */
  async executeDebugAgent(agentRun, workspace, prompt, context, provider, optimize) {
    agentRun.addStep('analyze', 'Analyzing error/bug');
    
    const systemMessage = `You are a debugging expert. Analyze errors and suggest fixes.
Context: ${context.error || 'Error analysis requested'}`;
    
    let userMessage = prompt;
    if (context.stackTrace) {
      userMessage += `\n\nStack trace:\n${context.stackTrace}`;
    }
    if (context.code) {
      userMessage += `\n\nRelevant code:\n${context.code}`;
    }
    
    agentRun.addStep('context', 'Loaded error context');
    
    const messages = [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ];
    
    agentRun.addStep('execute', `Calling ${provider} provider`);
    
    const result = await providerRegistry.execute(provider, messages, {
      agentType: 'debug'
    });
    
    return {
      response: result.response,
      tokens: result.tokensUsed
    };
  }
  
  /**
   * Prompt Engineer Agent - optimize prompts
   */
  async executePromptEngineerAgent(agentRun, prompt, context) {
    agentRun.addStep('analyze', 'Analyzing prompt for optimization');
    
    const optimization = await tokenOptimizer.optimize(prompt, context);
    
    agentRun.addStep('optimize', `Optimized using ${optimization.technique}`);
    agentRun.addStep('complete', `Saved ${optimization.tokens.saved} tokens (${((optimization.tokens.saved / optimization.tokens.original) * 100).toFixed(1)}%)`);
    
    const response = JSON.stringify({
      original: optimization.original,
      optimized: optimization.optimized,
      tokens: optimization.tokens,
      technique: optimization.technique,
      recommendations: [
        'Remove filler words',
        'Use concise language',
        'Leverage templates for common tasks',
        'Split large prompts into smaller chunks'
      ]
    }, null, 2);
    
    return {
      response,
      tokens: {
        input: optimization.tokens.original,
        output: optimization.tokens.optimized,
        total: optimization.tokens.optimized,
        saved: optimization.tokens.saved
      }
    };
  }
  
  /**
   * Terminal Agent - natural language to commands
   */
  async executeTerminalAgent(agentRun, prompt, context) {
    agentRun.addStep('translate', 'Translating natural language to commands');
    
    const translation = await terminalTranslator.translate(prompt, context);
    
    agentRun.addStep('commands', `Generated ${translation.commands.length} commands`);
    
    if (translation.dangerous) {
      agentRun.addStep('warning', 'Dangerous commands detected - requires confirmation');
    }
    
    const response = JSON.stringify({
      commands: translation.commands,
      explanation: translation.explanation,
      dangerous: translation.dangerous,
      warnings: translation.warnings,
      requiresConfirmation: translation.requiresConfirmation
    }, null, 2);
    
    // Estimate tokens
    const tokens = {
      input: Math.ceil(prompt.length / 4),
      output: Math.ceil(response.length / 4),
      total: Math.ceil((prompt.length + response.length) / 4),
      saved: 0
    };
    
    return { response, tokens };
  }
  
  /**
   * Execute workflow recipe
   */
  async executeRecipe(params) {
    const { workspace, user, recipeName, recipeParams = {} } = params;
    
    // Get recipe definition
    const recipe = this.getRecipe(recipeName);
    if (!recipe) {
      throw new Error(`Recipe not found: ${recipeName}`);
    }
    
    // Create agent run
    const agentRun = new AgentRun({
      workspace: workspace._id,
      user: user._id,
      agentType: 'recipe',
      recipeName,
      input: {
        prompt: `Execute recipe: ${recipeName}`,
        context: recipeParams
      }
    });
    
    await agentRun.save();
    agentRun.start();
    
    try {
      // Execute recipe steps
      for (const step of recipe.steps) {
        agentRun.addStep(step.action, step.description);
        
        // Execute step (mock for now)
        await new Promise(resolve => setTimeout(resolve, 200));
        
        agentRun.output.steps[agentRun.output.steps.length - 1].result = 'Completed';
      }
      
      const result = `Recipe "${recipeName}" completed successfully.\n\nSteps executed:\n${recipe.steps.map((s, i) => `${i + 1}. ${s.description}`).join('\n')}`;
      
      agentRun.complete(result);
      agentRun.tokens = { input: 50, output: 100, total: 150, saved: 0 };
      await agentRun.save();
      
      return {
        success: true,
        agentRun: agentRun.toObject(),
        result
      };
      
    } catch (error) {
      agentRun.fail(error);
      await agentRun.save();
      throw error;
    }
  }
  
  /**
   * Get workflow recipe definition
   */
  getRecipe(recipeName) {
    const recipes = {
      'create-crud-api': {
        name: 'Create CRUD API',
        description: 'Generate a complete CRUD API with Express',
        steps: [
          { action: 'setup', description: 'Initialize project structure' },
          { action: 'models', description: 'Create data models' },
          { action: 'routes', description: 'Generate API routes' },
          { action: 'controllers', description: 'Implement controllers' },
          { action: 'tests', description: 'Add API tests' }
        ]
      },
      'refactor-codebase': {
        name: 'Refactor Codebase',
        description: 'Analyze and refactor code for better quality',
        steps: [
          { action: 'analyze', description: 'Analyze code quality' },
          { action: 'identify', description: 'Identify improvement areas' },
          { action: 'refactor', description: 'Apply refactoring patterns' },
          { action: 'test', description: 'Verify refactored code' }
        ]
      },
      'generate-docs': {
        name: 'Generate Documentation',
        description: 'Create comprehensive project documentation',
        steps: [
          { action: 'analyze', description: 'Analyze project structure' },
          { action: 'readme', description: 'Generate README.md' },
          { action: 'api-docs', description: 'Create API documentation' },
          { action: 'examples', description: 'Add usage examples' }
        ]
      }
    };
    
    return recipes[recipeName];
  }
  
  /**
   * List available recipes
   */
  listRecipes() {
    return [
      { id: 'create-crud-api', name: 'Create CRUD API', description: 'Generate a complete CRUD API' },
      { id: 'refactor-codebase', name: 'Refactor Codebase', description: 'Improve code quality' },
      { id: 'generate-docs', name: 'Generate Documentation', description: 'Create project docs' }
    ];
  }
  
  /**
   * Get agent run status
   */
  async getRunStatus(runId) {
    const agentRun = await AgentRun.findById(runId);
    if (!agentRun) {
      throw new Error('Agent run not found');
    }
    
    return agentRun.toObject();
  }
}

// Singleton instance
const agentOrchestrator = new AgentOrchestrator();

module.exports = agentOrchestrator;
