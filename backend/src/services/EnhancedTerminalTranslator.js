const ProviderRegistry = require('./ProviderRegistry');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

/**
 * Enhanced Terminal Translator with Safety Assessment and Sandbox Mode
 */
class EnhancedTerminalTranslator {
  constructor() {
    this.providerRegistry = new ProviderRegistry();
    this.dangerousPatterns = [
      /rm\s+-rf/i,
      /sudo\s+rm/i,
      /chmod\s+777/i,
      />\s*\/dev\//i,
      /dd\s+if=/i,
      /mkfs/i,
      /fdisk/i,
      /format\s+[a-z]:/i,
      /del\s+\/[qsf]/i,
      /rmdir\s+\/s/i
    ];
    this.moderateRiskPatterns = [
      /sudo/i,
      /chmod/i,
      /chown/i,
      /npm\s+install\s+-g/i,
      /pip\s+install/i,
      /curl.*\|\s*bash/i,
      /wget.*\|\s*sh/i
    ];
  }

  /**
   * Enhanced translation with safety assessment and preview
   */
  async translateWithSafety(naturalLanguage, context = {}) {
    const translation = await this.translate(naturalLanguage, context);
    const safetyAssessment = this.assessSafety(translation.commands);
    const preview = await this.generatePreview(translation.commands, context);
    
    return {
      ...translation,
      safety: safetyAssessment,
      preview: preview,
      canExecuteDirectly: safetyAssessment.riskLevel === 'low',
      requiresConfirmation: safetyAssessment.riskLevel !== 'low',
      sandboxAvailable: safetyAssessment.canRunInSandbox
    };
  }

  /**
   * Core translation logic (delegates to existing TerminalTranslator)
   */
  async translate(naturalLanguage, context = {}) {
    const provider = this.providerRegistry.getProvider('mock'); // Use configured provider
    
    // Enhanced prompt for better command generation
    const enhancedPrompt = this.buildTranslationPrompt(naturalLanguage, context);
    
    try {
      const response = await provider.generateCompletion(enhancedPrompt, {
        temperature: 0.1, // Low temperature for consistent commands
        maxTokens: 500
      });

      const commands = this.parseCommands(response.text);
      
      return {
        originalRequest: naturalLanguage,
        commands: commands,
        explanation: this.explainCommands(commands),
        platform: process.platform,
        confidence: this.calculateConfidence(naturalLanguage, commands)
      };
    } catch (error) {
      throw new Error(`Translation failed: ${error.message}`);
    }
  }

  /**
   * Build enhanced prompt for translation
   */
  buildTranslationPrompt(naturalLanguage, context = {}) {
    const platform = process.platform === 'win32' ? 'Windows' : 'Unix';
    const shell = process.platform === 'win32' ? 'PowerShell' : 'Bash';
    
    return `Convert this request to ${shell} commands for ${platform}:

Request: "${naturalLanguage}"

Context:
- Working directory: ${context.cwd || process.cwd()}
- Platform: ${platform}
- Shell: ${shell}

Rules:
1. Output only executable commands
2. One command per line
3. No explanations in command output
4. Use safe, reversible operations when possible
5. Handle errors gracefully

Commands:`;
  }

  /**
   * Parse commands from AI response
   */
  parseCommands(response) {
    return response
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#') && !line.startsWith('//'))
      .map(line => line.replace(/^[\$\>]\s*/, '')) // Remove shell prompts
      .filter(line => line.length > 0);
  }

  /**
   * Assess safety level of commands
   */
  assessSafety(commands) {
    let riskLevel = 'low';
    let riskFactors = [];
    let suggestions = [];

    for (const command of commands) {
      // Check for dangerous patterns
      for (const pattern of this.dangerousPatterns) {
        if (pattern.test(command)) {
          riskLevel = 'high';
          riskFactors.push(`Dangerous operation detected: ${command}`);
          suggestions.push('Consider running in sandbox mode first');
          break;
        }
      }

      // Check for moderate risk patterns
      if (riskLevel !== 'high') {
        for (const pattern of this.moderateRiskPatterns) {
          if (pattern.test(command)) {
            riskLevel = 'medium';
            riskFactors.push(`Elevated privileges required: ${command}`);
            suggestions.push('Review command carefully before execution');
            break;
          }
        }
      }

      // Additional safety checks
      if (/curl|wget|fetch|download/i.test(command)) {
        if (riskLevel === 'low') riskLevel = 'medium';
        riskFactors.push('Network operation detected');
        suggestions.push('Verify URLs and endpoints');
      }

      if (/rm|del|move|mv|copy/i.test(command) && riskLevel === 'low') {
        riskLevel = 'medium';
        riskFactors.push('File system modification');
        suggestions.push('Backup important files first');
      }
    }

    return {
      riskLevel,
      riskFactors,
      suggestions,
      requiresConfirmation: riskLevel !== 'low',
      canRunInSandbox: this.canRunInSandbox(commands)
    };
  }

  /**
   * Check if commands can be safely run in sandbox
   */
  canRunInSandbox(commands) {
    const sandboxUnsafe = [
      /sudo/i,
      /reboot/i,
      /shutdown/i,
      /systemctl/i,
      /service/i,
      /mount/i,
      /umount/i,
      /registry/i, // Windows registry
      /sc\s+config/i // Windows services
    ];

    return !commands.some(cmd => 
      sandboxUnsafe.some(pattern => pattern.test(cmd))
    );
  }

  /**
   * Generate detailed preview of command effects
   */
  async generatePreview(commands, context = {}) {
    const previews = [];

    for (const command of commands) {
      const preview = {
        command,
        description: this.describeCommand(command),
        expectedOutcome: this.predictOutcome(command, context),
        filesAffected: this.getAffectedFiles(command),
        reversible: this.isReversible(command),
        estimatedTime: this.estimateCommandTime(command)
      };
      previews.push(preview);
    }

    return {
      commands: previews,
      overallImpact: this.assessOverallImpact(previews),
      totalEstimatedTime: this.estimateTotalTime(commands),
      diskSpaceChange: this.estimateDiskSpaceChange(commands)
    };
  }

  /**
   * Describe what a command does in plain English
   */
  describeCommand(command) {
    const descriptions = {
      'npm install': 'Install Node.js package dependencies',
      'npm init': 'Initialize a new Node.js project',
      'git clone': 'Download a Git repository',
      'git init': 'Initialize a new Git repository',
      'git add': 'Stage files for commit',
      'git commit': 'Save changes to repository',
      'git push': 'Upload changes to remote repository',
      'mkdir': 'Create new directories',
      'touch': 'Create empty files or update timestamps',
      'rm': 'Remove files or directories',
      'cp': 'Copy files or directories',
      'mv': 'Move or rename files/directories',
      'ls': 'List directory contents',
      'cd': 'Change current directory',
      'pwd': 'Show current directory path',
      'cat': 'Display file contents',
      'grep': 'Search text patterns in files',
      'find': 'Search for files and directories',
      'curl': 'Transfer data from servers',
      'wget': 'Download files from web'
    };

    for (const [pattern, description] of Object.entries(descriptions)) {
      if (command.toLowerCase().includes(pattern)) {
        return description;
      }
    }

    return 'Execute system command';
  }

  /**
   * Predict specific outcomes of commands
   */
  predictOutcome(command, context) {
    const predictions = {
      'npm install': () => {
        if (command.includes('-g')) return 'Package will be installed globally';
        return 'Dependencies installed in node_modules/, package-lock.json updated';
      },
      'git clone': () => {
        const urlMatch = command.match(/git clone\s+([^\s]+)/);
        if (urlMatch) {
          const repoName = urlMatch[1].split('/').pop().replace('.git', '');
          return `Repository cloned to ./${repoName}/`;
        }
        return 'Repository will be cloned to current directory';
      },
      'mkdir': () => {
        const dirMatch = command.match(/mkdir\s+(.+)/);
        return dirMatch ? `Directory '${dirMatch[1].trim()}' created` : 'Directory created';
      },
      'touch': () => {
        const fileMatch = command.match(/touch\s+(.+)/);
        return fileMatch ? `File '${fileMatch[1].trim()}' created/updated` : 'File created/updated';
      },
      'rm': () => {
        if (command.includes('-rf')) return 'Directory and contents permanently deleted';
        if (command.includes('-r')) return 'Directory and contents deleted';
        return 'File(s) deleted';
      }
    };

    for (const [pattern, predictor] of Object.entries(predictions)) {
      if (command.toLowerCase().includes(pattern)) {
        return predictor();
      }
    }

    return 'Command executed with system-dependent outcome';
  }

  /**
   * Extract files that will be affected
   */
  getAffectedFiles(command) {
    const affected = [];
    
    // Specific command patterns
    if (command.includes('npm install')) {
      affected.push('package-lock.json', 'node_modules/');
    }
    
    if (command.includes('git init')) {
      affected.push('.git/');
    }
    
    // Extract file/directory arguments
    const fileMatches = command.match(/[./\w-]+\.[a-zA-Z0-9]+|[./\w-]+\/|\w+/g);
    if (fileMatches) {
      const likelyFiles = fileMatches.filter(match => 
        match.includes('.') || match.includes('/') || 
        !['npm', 'git', 'mkdir', 'touch', 'rm', 'cp', 'mv', 'ls', 'cd', 'cat', 'grep', 'find'].includes(match)
      );
      affected.push(...likelyFiles);
    }

    return [...new Set(affected)]; // Remove duplicates
  }

  /**
   * Check if command effects are reversible
   */
  isReversible(command) {
    const irreversible = [
      /rm\s+-rf/,
      /rm\s+.*\*/,
      /del\s+\/[qs]/,
      /format/,
      /mkfs/,
      /fdisk/,
      /git push --force/
    ];

    return !irreversible.some(pattern => pattern.test(command));
  }

  /**
   * Estimate execution time for individual command
   */
  estimateCommandTime(command) {
    if (command.includes('npm install')) return '10-60 seconds';
    if (command.includes('git clone')) return '5-30 seconds';
    if (command.includes('curl') || command.includes('wget')) return '1-10 seconds';
    if (command.includes('find')) return '1-5 seconds';
    if (command.includes('grep')) return '1-3 seconds';
    return '< 1 second';
  }

  /**
   * Assess overall impact of command sequence
   */
  assessOverallImpact(previews) {
    const hasDestructive = previews.some(p => !p.reversible);
    const hasAdditive = previews.some(p => 
      p.command.includes('install') || 
      p.command.includes('clone') || 
      p.command.includes('mkdir') ||
      p.command.includes('touch')
    );
    const hasModification = previews.some(p => 
      p.command.includes('mv') || 
      p.command.includes('cp') ||
      p.command.includes('edit')
    );

    if (hasDestructive) return 'destructive';
    if (hasAdditive) return 'additive';
    if (hasModification) return 'modification';
    return 'read-only';
  }

  /**
   * Estimate total execution time
   */
  estimateTotalTime(commands) {
    let totalSeconds = 0;
    
    for (const command of commands) {
      if (command.includes('npm install')) totalSeconds += 30;
      else if (command.includes('git clone')) totalSeconds += 15;
      else if (command.includes('download') || command.includes('curl')) totalSeconds += 5;
      else totalSeconds += 1;
    }

    if (totalSeconds < 60) return `${totalSeconds} seconds`;
    return `${Math.round(totalSeconds / 60)} minutes`;
  }

  /**
   * Estimate disk space change
   */
  estimateDiskSpaceChange(commands) {
    let spaceChange = 0; // in MB
    
    for (const command of commands) {
      if (command.includes('npm install')) spaceChange += 50;
      else if (command.includes('git clone')) spaceChange += 20;
      else if (command.includes('mkdir') || command.includes('touch')) spaceChange += 0.1;
    }

    if (spaceChange === 0) return 'No significant change';
    if (spaceChange < 1) return '< 1 MB';
    if (spaceChange < 1024) return `~${Math.round(spaceChange)} MB`;
    return `~${Math.round(spaceChange / 1024 * 10) / 10} GB`;
  }

  /**
   * Execute commands in sandbox environment
   */
  async executeSandbox(commands, context = {}) {
    const sandboxId = `sandbox_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const sandboxPath = process.platform === 'win32' 
      ? `%TEMP%\\${sandboxId}`
      : `/tmp/${sandboxId}`;
    
    try {
      // Create sandbox directory
      const createCmd = process.platform === 'win32' 
        ? `New-Item -ItemType Directory -Path "${sandboxPath}" -Force`
        : `mkdir -p ${sandboxPath}`;
      
      await this.execCommand(createCmd);
      
      const results = [];
      
      for (const command of commands) {
        try {
          const sandboxCommand = this.adaptForSandbox(command, sandboxPath);
          const result = await this.execCommand(sandboxCommand, { cwd: sandboxPath });
          
          results.push({
            originalCommand: command,
            sandboxCommand: sandboxCommand,
            success: true,
            output: result.stdout,
            error: result.stderr || null,
            duration: result.duration
          });
        } catch (error) {
          results.push({
            originalCommand: command,
            sandboxCommand: null,
            success: false,
            output: null,
            error: error.message,
            duration: 0
          });
        }
      }

      return {
        sandboxId,
        sandboxPath,
        results,
        success: results.every(r => r.success),
        summary: {
          totalCommands: commands.length,
          successful: results.filter(r => r.success).length,
          failed: results.filter(r => !r.success).length,
          totalDuration: results.reduce((sum, r) => sum + r.duration, 0)
        },
        cleanup: () => this.cleanupSandbox(sandboxPath)
      };
    } catch (error) {
      await this.cleanupSandbox(sandboxPath);
      throw new Error(`Sandbox execution failed: ${error.message}`);
    }
  }

  /**
   * Adapt command for sandbox execution
   */
  adaptForSandbox(command, sandboxPath) {
    let adapted = command;
    
    // Handle npm commands
    if (adapted.includes('npm install')) {
      const prefix = process.platform === 'win32' ? `cd "${sandboxPath}" &&` : `cd ${sandboxPath} &&`;
      adapted = `${prefix} ${adapted}`;
    }
    
    // Handle git operations
    if (adapted.includes('git clone') || adapted.includes('git init')) {
      const prefix = process.platform === 'win32' ? `cd "${sandboxPath}" &&` : `cd ${sandboxPath} &&`;
      adapted = `${prefix} ${adapted}`;
    }
    
    // Replace relative paths
    if (process.platform === 'win32') {
      adapted = adapted.replace(/\.\\/g, `"${sandboxPath}\\"`);
    } else {
      adapted = adapted.replace(/\.\//g, `${sandboxPath}/`);
    }
    
    return adapted;
  }

  /**
   * Execute command with timeout and error handling
   */
  async execCommand(command, options = {}) {
    const startTime = Date.now();
    
    try {
      const result = await execAsync(command, {
        timeout: 60000, // 1 minute timeout
        maxBuffer: 1024 * 1024, // 1MB buffer
        ...options
      });
      
      return {
        stdout: result.stdout,
        stderr: result.stderr,
        duration: Date.now() - startTime
      };
    } catch (error) {
      throw new Error(`Command execution failed: ${error.message}`);
    }
  }

  /**
   * Cleanup sandbox directory
   */
  async cleanupSandbox(sandboxPath) {
    try {
      const cleanupCmd = process.platform === 'win32'
        ? `Remove-Item -Recurse -Force "${sandboxPath}"`
        : `rm -rf ${sandboxPath}`;
      
      await this.execCommand(cleanupCmd);
    } catch (error) {
      console.error('Failed to cleanup sandbox:', error);
    }
  }

  /**
   * Calculate confidence score for translation
   */
  calculateConfidence(naturalLanguage, commands) {
    let confidence = 0.5; // Base confidence
    
    // Higher confidence for specific, clear requests
    const specificTerms = ['install', 'create', 'delete', 'copy', 'move', 'list'];
    const hasSpecificTerms = specificTerms.some(term => 
      naturalLanguage.toLowerCase().includes(term)
    );
    
    if (hasSpecificTerms) confidence += 0.2;
    
    // Higher confidence if commands match request intent
    if (commands.length > 0 && commands.length <= 5) confidence += 0.2;
    
    // Lower confidence for very long or very short commands
    if (commands.some(cmd => cmd.length > 100)) confidence -= 0.1;
    if (commands.some(cmd => cmd.length < 3)) confidence -= 0.1;
    
    return Math.min(Math.max(confidence, 0), 1);
  }

  /**
   * Explain what the commands will do
   */
  explainCommands(commands) {
    if (commands.length === 0) {
      return 'No commands generated.';
    }
    
    if (commands.length === 1) {
      return `This will ${this.describeCommand(commands[0]).toLowerCase()}.`;
    }
    
    const descriptions = commands.map(cmd => this.describeCommand(cmd).toLowerCase());
    const last = descriptions.pop();
    return `This will ${descriptions.join(', ')} and ${last}.`;
  }
}

module.exports = EnhancedTerminalTranslator;