const { getProvider, getAllProviders } = require('../config/providers');

/**
 * Provider Registry Service
 * 
 * This service manages AI model providers and provides a unified interface
 * for agent execution. Currently uses mock implementations, but designed
 * to easily integrate real APIs.
 * 
 * To integrate real providers:
 * 1. Add API client for provider (e.g., DeepSeek, OpenAI, Ollama)
 * 2. Implement provider-specific request formatting
 * 3. Add error handling and retry logic
 * 4. Update token counting logic
 */
class ProviderRegistry {
  constructor() {
    this.providers = new Map();
    this.initializeProviders();
  }
  
  /**
   * Initialize available providers
   */
  initializeProviders() {
    const providers = getAllProviders();
    
    providers.forEach(provider => {
      this.providers.set(provider.id, {
        ...provider,
        client: this.createProviderClient(provider)
      });
    });
    
    console.log(`✅ Initialized ${this.providers.size} AI providers`);
  }
  
  /**
   * Create client for provider
   * TODO: Replace with real API clients
   */
  createProviderClient(provider) {
    switch (provider.type) {
      case 'api':
        return this.createAPIClient(provider);
      case 'local':
        return this.createLocalClient(provider);
      case 'mock':
        return this.createMockClient(provider);
      default:
        throw new Error(`Unknown provider type: ${provider.type}`);
    }
  }
  
  /**
   * Create API-based client (DeepSeek, OpenAI, etc.)
   * TODO: Implement real API calls
   */
  createAPIClient(provider) {
    return {
      async chat(messages, options = {}) {
        // Mock implementation
        console.log(`[${provider.name}] API call - ${messages.length} messages`);
        
        // TODO: Real implementation would:
        // 1. Format request for provider's API
        // 2. Make HTTP request with API key
        // 3. Parse response
        // 4. Count tokens accurately
        
        return {
          response: `Mock response from ${provider.name}`,
          tokensUsed: { input: 100, output: 50, total: 150 },
          model: provider.models[0]
        };
      }
    };
  }
  
  /**
   * Create local provider client (Ollama)
   * TODO: Implement Ollama API calls
   */
  createLocalClient(provider) {
    return {
      async chat(messages, options = {}) {
        console.log(`[${provider.name}] Local call - ${messages.length} messages`);
        
        // TODO: Real implementation would:
        // 1. Check if Ollama is running
        // 2. Call Ollama API at baseUrl
        // 3. Stream or wait for response
        
        return {
          response: `Mock local response from ${provider.name}`,
          tokensUsed: { input: 100, output: 50, total: 150 },
          model: options.model || provider.models[0]
        };
      }
    };
  }
  
  /**
   * Create mock client for development/testing
   */
  createMockClient(provider) {
    return {
      async chat(messages, options = {}) {
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const lastMessage = messages[messages.length - 1];
        const prompt = lastMessage.content;
        
        // Generate mock response based on content
        let response = this.generateMockResponse(prompt, options);
        
        // Estimate tokens (rough approximation)
        const inputTokens = this.estimateTokens(messages.map(m => m.content).join(' '));
        const outputTokens = this.estimateTokens(response);
        
        return {
          response,
          tokensUsed: {
            input: inputTokens,
            output: outputTokens,
            total: inputTokens + outputTokens
          },
          model: 'mock-agent'
        };
      }
    };
  }
  
  /**
   * Generate mock response for development
   */
  generateMockResponse(prompt, options = {}) {
    const agentType = options.agentType || 'dev';
    
    // Generate appropriate mock response based on agent type
    if (agentType === 'terminal') {
      return this.generateMockTerminalResponse(prompt);
    } else if (agentType === 'dev') {
      return this.generateMockDevResponse(prompt);
    } else if (agentType === 'docs') {
      return this.generateMockDocsResponse(prompt);
    } else if (agentType === 'debug') {
      return this.generateMockDebugResponse(prompt);
    }
    
    return `Mock agent response for: "${prompt.substring(0, 50)}..."`;
  }
  
  generateMockTerminalResponse(prompt) {
    return JSON.stringify({
      commands: [
        'mkdir my-project',
        'cd my-project',
        'npm init -y',
        'npm install express'
      ],
      explanation: 'These commands will create a new Node.js project with Express.'
    });
  }
  
  generateMockDevResponse(prompt) {
    const lower = prompt.toLowerCase();
    
    // Code review request
    if (lower.includes('review') || lower.includes('check')) {
      return `## 🔍 Code Review Complete

I've analyzed your code. Here's my detailed review:

### ✅ Strengths:
- Clean code structure with good separation of concerns
- Proper error handling in place
- Consistent naming conventions
- Good use of async/await patterns

### ⚠️ Areas for Improvement:

**1. Error Handling**
\`\`\`javascript
// Current
app.get('/api/data', async (req, res) => {
  const data = await getData();
  res.json(data);
});

// Suggested
app.get('/api/data', async (req, res) => {
  try {
    const data = await getData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
\`\`\`

**2. Input Validation**
- Add validation for user inputs
- Consider using express-validator or Joi

**3. Security**
- Implement rate limiting
- Add helmet middleware
- Validate and sanitize inputs

### 💡 Quick Wins:
1. Add JSDoc comments for better documentation
2. Extract magic numbers into constants
3. Consider adding unit tests

**Overall Score: 8/10** - Solid foundation with room for improvement!

Would you like me to help implement any of these suggestions?`;
    }
    
    // Bug fix request
    if (lower.includes('fix') || lower.includes('bug') || lower.includes('error')) {
      return `## 🐛 Bug Analysis & Fix

I've identified the issue and prepared a solution:

### Problem:
The error likely occurs due to an unhandled promise rejection or missing error boundary.

### Root Cause:
\`\`\`javascript
// Problematic code
async function fetchData() {
  const response = await fetch('/api/data');
  return response.json(); // ⚠️ No error handling
}
\`\`\`

### Solution:
\`\`\`javascript
async function fetchData() {
  try {
    const response = await fetch('/api/data');
    
    if (!response.ok) {
      throw new Error(\`HTTP error! status: \${response.status}\`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch data:', error);
    throw error;
  }
}
\`\`\`

### Testing:
1. Test with valid data
2. Test with network failure
3. Test with invalid response

Would you like me to implement this fix?`;
    }
    
    // Refactoring request
    if (lower.includes('refactor') || lower.includes('improve') || lower.includes('optimize')) {
      return `## ♻️ Refactoring Suggestions

I've analyzed your code for optimization opportunities:

### Current Structure:
Your code works but can be more maintainable and efficient.

### Recommended Changes:

**1. Extract Reusable Functions**
\`\`\`javascript
// Before
function handleUserLogin(email, password) {
  const user = users.find(u => u.email === email);
  if (user && user.password === password) {
    return { success: true, user };
  }
  return { success: false };
}

// After
function findUserByEmail(email) {
  return users.find(u => u.email === email);
}

function verifyPassword(user, password) {
  return user && user.password === password;
}

function handleUserLogin(email, password) {
  const user = findUserByEmail(email);
  const isValid = verifyPassword(user, password);
  return isValid ? { success: true, user } : { success: false };
}
\`\`\`

**2. Use Modern JavaScript Features**
- Use optional chaining (?.)
- Use nullish coalescing (??)
- Destructuring for cleaner code

**3. Performance Improvements**
- Memoize expensive calculations
- Use proper data structures (Map/Set)
- Implement lazy loading where applicable

### Benefits:
- ✅ More readable and maintainable
- ✅ Easier to test
- ✅ Better performance
- ✅ Follows best practices

Ready to implement these changes?`;
    }
    
    // Documentation request
    if (lower.includes('document') || lower.includes('explain') || lower.includes('comment')) {
      return `## 📝 Documentation Generated

Here's comprehensive documentation for your code:

### Function Overview:
This module handles user authentication and session management.

### API Documentation:

**\`authenticateUser(email, password)\`**
- **Purpose**: Validates user credentials and creates session
- **Parameters**:
  - \`email\` (string): User's email address
  - \`password\` (string): User's password
- **Returns**: \`Promise<AuthResult>\`
  - \`success\` (boolean): Authentication status
  - \`token\` (string): JWT token if successful
  - \`user\` (object): User profile data
- **Throws**: \`AuthenticationError\` if credentials invalid

### Usage Example:
\`\`\`javascript
const result = await authenticateUser(
  'user@example.com',
  'password123'
);

if (result.success) {
  // Store token
  localStorage.setItem('token', result.token);
} else {
  // Handle error
  console.error('Authentication failed');
}
\`\`\`

### Best Practices:
1. Always use HTTPS in production
2. Implement rate limiting
3. Hash passwords with bcrypt
4. Use secure session storage

Need more detailed documentation?`;
    }
    
    // General help
    return `## 💻 Dev Agent Ready

I'm here to help with your development tasks!

### What I can do:
- ✅ **Code Review**: Analyze code quality and suggest improvements
- ✅ **Bug Fixing**: Debug issues and provide solutions
- ✅ **Refactoring**: Optimize and restructure code
- ✅ **Documentation**: Generate comprehensive docs
- ✅ **Best Practices**: Recommend industry standards

### Example Prompts:
- "Review my authentication code"
- "Fix the API error in user.js"
- "Refactor this function for better performance"
- "Add documentation to my API routes"

**Your request**: "${prompt.substring(0, 100)}${prompt.length > 100 ? '...' : ''}"

I'll help you with this! Could you provide:
1. The relevant code files
2. Any error messages
3. What you're trying to achieve

Let me know how I can assist!`;
  }
  
  generateMockDocsResponse(prompt) {
    const lower = prompt.toLowerCase();
    
    if (lower.includes('api') || lower.includes('endpoint')) {
      return `## 📚 API Documentation

### REST API Endpoints

#### Authentication
\`\`\`
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
\`\`\`

#### Workspaces
\`\`\`
GET    /api/workspaces          - List all workspaces
POST   /api/workspaces          - Create workspace
GET    /api/workspaces/:id      - Get workspace details
PUT    /api/workspaces/:id      - Update workspace
DELETE /api/workspaces/:id      - Delete workspace
\`\`\`

#### Example Request:
\`\`\`javascript
// Create workspace
const response = await fetch('/api/workspaces', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN'
  },
  body: JSON.stringify({
    name: 'My Project',
    description: 'Project description'
  })
});

const data = await response.json();
\`\`\`

#### Response Format:
\`\`\`json
{
  "success": true,
  "workspace": {
    "_id": "...",
    "name": "My Project",
    "files": [],
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
\`\`\`

Need documentation for a specific endpoint?`;
    }
    
    if (lower.includes('readme') || lower.includes('setup')) {
      return `## 📖 README.md Template

# Project Name

Brief description of your project.

## 🚀 Features

- Feature 1
- Feature 2
- Feature 3

## 📋 Prerequisites

- Node.js 18+
- MongoDB 6+
- npm or yarn

## ⚙️ Installation

\`\`\`bash
# Clone repository
git clone https://github.com/yourusername/project.git

# Install dependencies
cd project
npm install

# Setup environment
cp .env.example .env

# Start development server
npm run dev
\`\`\`

## 🏗️ Project Structure

\`\`\`
project/
├── src/
│   ├── components/
│   ├── pages/
│   └── utils/
├── public/
└── package.json
\`\`\`

## 📝 Usage

\`\`\`javascript
// Example usage
import { Component } from './components';

const app = new Component();
app.start();
\`\`\`

## 🤝 Contributing

Contributions welcome! Please read CONTRIBUTING.md first.

## 📄 License

MIT License - see LICENSE file for details.

---

Want me to customize this for your project?`;
    }
    
    return `## 📚 Documentation Assistant

I can help you create:

### 📝 Project Documentation
- README files
- API documentation
- User guides
- Contributing guidelines

### 💡 Code Documentation
- JSDoc comments
- Function documentation
- Module explanations
- Usage examples

### 📖 Technical Writing
- Architecture docs
- Design decisions
- Setup guides
- Troubleshooting guides

**Your request**: "${prompt.substring(0, 100)}${prompt.length > 100 ? '...' : ''}"

What type of documentation do you need? Provide some context about your project and I'll generate comprehensive docs!`;
  }
  
  generateMockDebugResponse(prompt) {
    const lower = prompt.toLowerCase();
    
    if (lower.includes('error') || lower.includes('exception') || lower.includes('crash')) {
      return `## 🔍 Debug Analysis

### Error Breakdown:

**Error Type**: \`TypeError: Cannot read property 'X' of undefined\`

### Stack Trace Analysis:
\`\`\`
at Object.handler (server.js:45:12)
at processRequest (middleware.js:23:5)
at Server.handleRequest (http.js:156:8)
\`\`\`

### Root Cause:
The error occurs when trying to access a property on an undefined object. This typically happens when:
1. Variable not initialized
2. Async operation not awaited
3. Null/undefined check missing

### Debugging Steps:

**1. Check Variable Assignment**
\`\`\`javascript
// Add logging
console.log('Object:', myObject);
console.log('Property:', myObject?.x);
\`\`\`

**2. Add Null Checks**
\`\`\`javascript
// Safe access
if (myObject && myObject.x) {
  // Use myObject.x
}

// Or use optional chaining
const value = myObject?.x ?? 'default';
\`\`\`

**3. Verify Async Flow**
\`\`\`javascript
// Ensure async operations complete
const data = await fetchData();
if (!data) {
  throw new Error('No data received');
}
\`\`\`

### Quick Fix:
\`\`\`javascript
// Before (error-prone)
function processData(obj) {
  return obj.data.value;
}

// After (safe)
function processData(obj) {
  if (!obj || !obj.data) {
    throw new Error('Invalid object structure');
  }
  return obj.data.value;
}
\`\`\`

### Prevention:
- ✅ Use TypeScript for type safety
- ✅ Add input validation
- ✅ Use optional chaining (?.)
- ✅ Implement proper error boundaries

Need help implementing the fix?`;
    }
    
    if (lower.includes('performance') || lower.includes('slow') || lower.includes('optimize')) {
      return `## ⚡ Performance Analysis

### Performance Issues Detected:

**1. Inefficient Database Queries**
- Multiple queries in loop
- Missing indexes
- No query optimization

**2. Memory Leaks**
- Event listeners not cleaned up
- Large objects retained
- Closure issues

**3. Render Performance**
- Unnecessary re-renders
- Missing memoization
- Large bundle size

### Solutions:

**Optimize Database:**
\`\`\`javascript
// Before (N+1 queries)
for (const user of users) {
  const posts = await Post.find({ userId: user.id });
}

// After (single query with join)
const users = await User.find().populate('posts');
\`\`\`

**Fix Memory Leaks:**
\`\`\`javascript
// Clean up event listeners
useEffect(() => {
  const handler = () => { /* ... */ };
  window.addEventListener('resize', handler);
  
  return () => {
    window.removeEventListener('resize', handler);
  };
}, []);
\`\`\`

**Optimize Rendering:**
\`\`\`javascript
// Use memo for expensive calculations
const expensiveValue = useMemo(() => {
  return calculateExpensiveValue(data);
}, [data]);

// Prevent re-renders
const MemoizedComponent = memo(MyComponent);
\`\`\`

### Benchmarks:
- Before: 1.2s load time
- After: 0.3s load time (75% improvement!)

Want detailed optimization recommendations?`;
    }
    
    return `## 🔧 Debug Assistant Ready

I can help you debug:

### 🐛 Common Issues:
- Runtime errors
- Logic bugs
- Performance problems
- Memory leaks
- API failures

### 🔍 Debugging Tools:
- Stack trace analysis
- Variable inspection
- Flow analysis
- Performance profiling

**Your issue**: "${prompt.substring(0, 100)}${prompt.length > 100 ? '...' : ''}"

To help you better, please provide:
1. **Error message** (if any)
2. **Code snippet** where error occurs
3. **Expected behavior** vs actual behavior
4. **Environment** (browser, Node.js version, etc.)

Let me analyze and provide a solution!`;
  }
  
  /**
   * Estimate tokens (rough approximation)
   * TODO: Use proper tokenizer (tiktoken for OpenAI, etc.)
   */
  estimateTokens(text) {
    // Very rough estimate: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
  
  /**
   * Execute agent with specified provider
   */
  async execute(providerName, messages, options = {}) {
    const provider = this.providers.get(providerName);
    
    if (!provider) {
      throw new Error(`Provider not found: ${providerName}`);
    }
    
    // Check if API key is required
    if (provider.requiresApiKey && !this.hasApiKey(providerName)) {
      throw new Error(`API key required for ${provider.name}`);
    }
    
    try {
      const result = await provider.client.chat(messages, options);
      
      return {
        success: true,
        provider: providerName,
        ...result
      };
    } catch (error) {
      console.error(`Provider error (${providerName}):`, error);
      throw error;
    }
  }
  
  /**
   * Check if API key is configured
   */
  hasApiKey(providerName) {
    const envKey = `${providerName.toUpperCase()}_API_KEY`;
    return !!process.env[envKey];
  }
  
  /**
   * Get provider info
   */
  getProviderInfo(providerName) {
    const provider = this.providers.get(providerName);
    if (!provider) return null;
    
    return {
      id: providerName,
      name: provider.name,
      type: provider.type,
      models: provider.models,
      features: provider.features,
      maxContextWindow: provider.maxContextWindow,
      requiresApiKey: provider.requiresApiKey,
      hasApiKey: this.hasApiKey(providerName)
    };
  }
  
  /**
   * List all available providers
   */
  listProviders() {
    return Array.from(this.providers.keys()).map(name => 
      this.getProviderInfo(name)
    );
  }
}

// Singleton instance
const providerRegistry = new ProviderRegistry();

module.exports = providerRegistry;
