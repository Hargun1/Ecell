/**
 * Terminal Translator Service
 * 
 * The star feature: Natural Language ↔ Terminal Commands
 * 
 * Converts plain English instructions into shell commands and vice versa.
 * Includes safety checks and explanations.
 */
class TerminalTranslator {
  constructor() {
    this.commandPatterns = this.loadCommandPatterns();
    this.dangerousCommands = this.loadDangerousCommands();
  }
  
  /**
   * Load common command patterns
   */
  loadCommandPatterns() {
    return [
      {
        pattern: /create.*(?:new|a)\s+(?:node|nodejs|js)\s+project/i,
        commands: [
          'mkdir {projectName}',
          'cd {projectName}',
          'npm init -y'
        ],
        description: 'Initialize a new Node.js project'
      },
      {
        pattern: /create.*(?:react|react app)/i,
        commands: [
          'npx create-react-app {projectName}',
          'cd {projectName}'
        ],
        description: 'Create a new React application'
      },
      {
        pattern: /install\s+(.+)/i,
        commands: [
          'npm install {package}'
        ],
        description: 'Install npm package'
      },
      {
        pattern: /create.*express.*(?:server|api|app)/i,
        commands: [
          'mkdir {projectName}',
          'cd {projectName}',
          'npm init -y',
          'npm install express',
          'echo "const express = require(\'express\'); const app = express(); app.listen(3000);" > index.js'
        ],
        description: 'Create an Express server'
      },
      {
        pattern: /list.*files/i,
        commands: ['ls -la'],
        description: 'List all files in current directory'
      },
      {
        pattern: /show.*current.*directory/i,
        commands: ['pwd'],
        description: 'Show current working directory'
      },
      {
        pattern: /create.*(?:file|document)\s+(?:called|named)?\s*(.+)/i,
        commands: ['touch {fileName}'],
        description: 'Create a new file'
      },
      {
        pattern: /create.*(?:folder|directory)\s+(?:called|named)?\s*(.+)/i,
        commands: ['mkdir {dirName}'],
        description: 'Create a new directory'
      },
      {
        pattern: /delete.*(?:file|document)\s+(.+)/i,
        commands: ['rm {fileName}'],
        description: 'Delete a file',
        dangerous: true
      },
      {
        pattern: /delete.*(?:folder|directory)\s+(.+)/i,
        commands: ['rm -rf {dirName}'],
        description: 'Delete a directory',
        dangerous: true
      },
      {
        pattern: /git.*(?:init|initialize)/i,
        commands: ['git init'],
        description: 'Initialize a Git repository'
      },
      {
        pattern: /git.*commit.*"(.+)"/i,
        commands: [
          'git add .',
          'git commit -m "{message}"'
        ],
        description: 'Stage and commit changes'
      },
      {
        pattern: /start.*(?:dev|development)\s+server/i,
        commands: ['npm run dev'],
        description: 'Start development server'
      },
      {
        pattern: /run.*tests/i,
        commands: ['npm test'],
        description: 'Run tests'
      },
      {
        pattern: /build.*(?:project|app)/i,
        commands: ['npm run build'],
        description: 'Build the project'
      }
    ];
  }
  
  /**
   * Load dangerous command patterns for safety checks
   */
  loadDangerousCommands() {
    return [
      { pattern: /rm\s+-rf\s+\//i, reason: 'Attempts to delete system files' },
      { pattern: /rm\s+-rf\s+\*/i, reason: 'Deletes all files in directory' },
      { pattern: /sudo\s+rm/i, reason: 'Elevated deletion command' },
      { pattern: /dd\s+if=/i, reason: 'Can overwrite disk data' },
      { pattern: /mkfs/i, reason: 'Formats filesystem' },
      { pattern: /:\(\)\{\s*:\|:&\s*\}/i, reason: 'Fork bomb' },
      { pattern: />\s*\/dev\/sda/i, reason: 'Writes to disk device' },
      { pattern: /chmod\s+-R\s+777/i, reason: 'Unsafe permission change' }
    ];
  }
  
  /**
   * Translate natural language to commands
   */
  async translate(naturalLanguage, context = {}) {
    const startTime = Date.now();
    
    // Extract parameters from the natural language input
    const params = this.extractParameters(naturalLanguage);
    
    // Try to match pattern
    let matched = null;
    for (const pattern of this.commandPatterns) {
      const match = naturalLanguage.match(pattern.pattern);
      if (match) {
        matched = {
          pattern,
          match,
          params: { ...params, ...this.extractFromMatch(match) }
        };
        break;
      }
    }
    
    if (!matched) {
      // No pattern matched - use AI-based translation (mock for now)
      return this.aiTranslate(naturalLanguage, context);
    }
    
    // Build commands with parameters
    const commands = matched.pattern.commands.map(cmd => 
      this.fillTemplate(cmd, matched.params)
    );
    
    // Safety check
    const safetyCheck = this.checkSafety(commands);
    
    return {
      success: true,
      naturalLanguage,
      commands,
      explanation: matched.pattern.description,
      parameters: matched.params,
      dangerous: safetyCheck.dangerous,
      warnings: safetyCheck.warnings,
      requiresConfirmation: safetyCheck.dangerous || context.safeMode !== false,
      duration: Date.now() - startTime
    };
  }
  
  /**
   * AI-based translation for complex requests
   * TODO: Integrate with real AI provider
   */
  async aiTranslate(naturalLanguage, context) {
    // Mock implementation - would use AI model in production
    return {
      success: true,
      naturalLanguage,
      commands: ['# AI translation not implemented yet', '# echo "Mock command"'],
      explanation: 'AI-based command translation (mock)',
      parameters: {},
      dangerous: false,
      warnings: ['AI translation is experimental'],
      requiresConfirmation: true,
      duration: 100
    };
  }
  
  /**
   * Explain what a command does (command → natural language)
   */
  async explain(command) {
    // Basic command explanations
    const explanations = {
      'ls': 'List directory contents',
      'ls -la': 'List all files including hidden ones with details',
      'cd': 'Change directory',
      'pwd': 'Print working directory',
      'mkdir': 'Make directory',
      'touch': 'Create empty file',
      'rm': 'Remove file',
      'rm -rf': 'Remove directory recursively and forcefully',
      'cp': 'Copy file',
      'mv': 'Move or rename file',
      'cat': 'Display file contents',
      'echo': 'Print text to output',
      'npm': 'Node Package Manager',
      'npm install': 'Install Node.js packages',
      'npm start': 'Start the application',
      'git': 'Version control system',
      'git init': 'Initialize a Git repository',
      'git add': 'Stage files for commit',
      'git commit': 'Save changes to repository'
    };
    
    // Find matching explanation
    const baseCommand = command.trim().split(' ')[0];
    const fullCommand = command.trim().split(' ').slice(0, 2).join(' ');
    
    let explanation = explanations[fullCommand] || explanations[baseCommand] || 'Command execution';
    
    // Check if dangerous
    const safetyCheck = this.checkSafety([command]);
    
    return {
      command,
      explanation,
      dangerous: safetyCheck.dangerous,
      warnings: safetyCheck.warnings,
      details: this.parseCommandStructure(command)
    };
  }
  
  /**
   * Parse command structure for detailed explanation
   */
  parseCommandStructure(command) {
    const parts = command.trim().split(/\s+/);
    
    return {
      program: parts[0],
      flags: parts.filter(p => p.startsWith('-')),
      arguments: parts.filter(p => !p.startsWith('-')).slice(1)
    };
  }
  
  /**
   * Extract parameters from natural language
   */
  extractParameters(text) {
    const params = {
      projectName: 'my-project',
      fileName: 'file.txt',
      dirName: 'new-folder',
      package: '',
      message: 'Update'
    };
    
    // Extract project name
    const projectMatch = text.match(/(?:project|app)\s+(?:called|named)\s+["']?([a-zA-Z0-9-_]+)["']?/i);
    if (projectMatch) {
      params.projectName = projectMatch[1];
    }
    
    // Extract file name
    const fileMatch = text.match(/file\s+(?:called|named)\s+["']?([a-zA-Z0-9-_.]+)["']?/i);
    if (fileMatch) {
      params.fileName = fileMatch[1];
    }
    
    // Extract directory name
    const dirMatch = text.match(/(?:folder|directory)\s+(?:called|named)\s+["']?([a-zA-Z0-9-_]+)["']?/i);
    if (dirMatch) {
      params.dirName = dirMatch[1];
    }
    
    // Extract package name
    const packageMatch = text.match(/install\s+([a-zA-Z0-9@/-]+)/i);
    if (packageMatch) {
      params.package = packageMatch[1];
    }
    
    // Extract commit message
    const messageMatch = text.match(/message\s+["'](.+)["']/i);
    if (messageMatch) {
      params.message = messageMatch[1];
    }
    
    return params;
  }
  
  /**
   * Extract parameters from regex match
   */
  extractFromMatch(match) {
    const params = {};
    
    if (match[1]) {
      // Try to determine what the captured group represents
      const captured = match[1].trim();
      
      // Check if it looks like a package name
      if (captured.includes('/') || captured.includes('@')) {
        params.package = captured;
      }
      // Check if it has an extension (file)
      else if (captured.includes('.')) {
        params.fileName = captured;
      }
      // Otherwise treat as project/directory name
      else {
        params.projectName = captured;
        params.dirName = captured;
      }
    }
    
    return params;
  }
  
  /**
   * Fill template with parameters
   */
  fillTemplate(template, params) {
    let filled = template;
    
    Object.keys(params).forEach(key => {
      const placeholder = `{${key}}`;
      filled = filled.replace(placeholder, params[key]);
    });
    
    return filled;
  }
  
  /**
   * Check if commands are safe to execute
   */
  checkSafety(commands) {
    const warnings = [];
    let dangerous = false;
    
    commands.forEach(cmd => {
      // Check against dangerous patterns
      this.dangerousCommands.forEach(danger => {
        if (danger.pattern.test(cmd)) {
          warnings.push(`⚠️ DANGER: ${danger.reason} - "${cmd}"`);
          dangerous = true;
        }
      });
      
      // Check for sudo
      if (cmd.includes('sudo')) {
        warnings.push(`⚠️ Command requires elevated permissions: "${cmd}"`);
      }
      
      // Check for pipes to sensitive commands
      if (cmd.includes('|') && cmd.match(/rm|del|format/i)) {
        warnings.push(`⚠️ Piped deletion command: "${cmd}"`);
      }
    });
    
    return { dangerous, warnings };
  }
  
  /**
   * Mock command execution (returns fake output)
   * TODO: Implement real sandboxed execution
   */
  async executeCommands(commands, options = {}) {
    const results = [];
    
    for (const command of commands) {
      // Safety check
      const safetyCheck = this.checkSafety([command]);
      
      if (safetyCheck.dangerous && !options.confirmed) {
        results.push({
          command,
          success: false,
          error: 'Command requires confirmation due to safety concerns',
          warnings: safetyCheck.warnings
        });
        continue;
      }
      
      // Mock execution
      await new Promise(resolve => setTimeout(resolve, 100));
      
      results.push({
        command,
        success: true,
        output: this.mockCommandOutput(command),
        exitCode: 0
      });
    }
    
    return {
      success: results.every(r => r.success),
      results
    };
  }
  
  /**
   * Generate mock command output
   */
  mockCommandOutput(command) {
    if (command.startsWith('mkdir')) {
      return '';
    } else if (command.startsWith('cd')) {
      return '';
    } else if (command.startsWith('npm init')) {
      return 'Created package.json';
    } else if (command.startsWith('npm install')) {
      return 'Package installed successfully';
    } else if (command.startsWith('ls')) {
      return 'file1.js\nfile2.js\npackage.json\nnode_modules/';
    } else if (command.startsWith('pwd')) {
      return '/home/user/my-project';
    } else if (command.startsWith('git init')) {
      return 'Initialized empty Git repository';
    } else {
      return `Executed: ${command}`;
    }
  }
}

// Singleton instance
const terminalTranslator = new TerminalTranslator();

module.exports = terminalTranslator;
