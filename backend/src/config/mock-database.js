/**
 * Mock Database for Development
 * Use this when MongoDB is not available
 */

class MockDatabase {
  constructor() {
    this.users = new Map();
    this.workspaces = new Map();
    this.agentRuns = new Map();
    this.isConnected = false;
    
    // Create a demo user
    this.seedDemoData();
  }

  async connect() {
    console.log('⚠️  Using MOCK DATABASE (MongoDB not available)');
    console.log('   This is for development only. Install MongoDB for production.');
    console.log('   Demo user: demo@vandalai.com / password: demo123');
    this.isConnected = true;
    return Promise.resolve();
  }

  async disconnect() {
    this.isConnected = false;
    console.log('🔌 Mock database disconnected');
    return Promise.resolve();
  }

  checkConnection() {
    return this.isConnected;
  }

  seedDemoData() {
    const bcrypt = require('bcryptjs');
    const demoUser = {
      _id: 'demo-user-1',
      email: 'demo@vandalai.com',
      passwordHash: bcrypt.hashSync('demo123', 10),
      name: 'Demo User',
      tokenBudget: {
        daily: 50000,
        used: 0,
        resetAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      },
      preferences: {
        theme: 'dark',
        defaultModel: 'mock',
        defaultProvider: 'mock',
        autoOptimize: true,
        terminalSafeMode: true
      },
      stats: {
        totalTokensUsed: 0,
        totalTokensSaved: 0,
        workspacesCreated: 0,
        agentRunsCompleted: 0
      },
      role: 'user',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.users.set(demoUser._id, demoUser);
  }

  // Mock methods for User operations
  async findUserByEmail(email) {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async findUserById(id) {
    return this.users.get(id);
  }

  async createUser(userData) {
    const id = `user-${Date.now()}`;
    const user = {
      _id: id,
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id, updates) {
    const user = this.users.get(id);
    if (!user) return null;
    Object.assign(user, updates, { updatedAt: new Date() });
    this.users.set(id, user);
    return user;
  }

  // Mock methods for Workspace operations
  async findWorkspacesByUserId(userId, options = {}) {
    const workspaces = Array.from(this.workspaces.values())
      .filter(w => w.owner === userId);
    
    if (options.sort) {
      workspaces.sort((a, b) => {
        if (options.sort === '-updatedAt') {
          return b.updatedAt - a.updatedAt;
        }
        return 0;
      });
    }
    
    return workspaces;
  }

  async findWorkspaceById(id) {
    return this.workspaces.get(id);
  }

  async createWorkspace(workspaceData) {
    const id = `workspace-${Date.now()}`;
    const workspace = {
      _id: id,
      ...workspaceData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.workspaces.set(id, workspace);
    return workspace;
  }

  async updateWorkspace(id, updates) {
    const workspace = this.workspaces.get(id);
    if (!workspace) return null;
    Object.assign(workspace, updates, { updatedAt: new Date() });
    this.workspaces.set(id, workspace);
    return workspace;
  }

  async deleteWorkspace(id) {
    return this.workspaces.delete(id);
  }

  // Mock methods for AgentRun operations
  async createAgentRun(runData) {
    const id = `run-${Date.now()}`;
    const run = {
      _id: id,
      ...runData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.agentRuns.set(id, run);
    return run;
  }

  async findAgentRunById(id) {
    return this.agentRuns.get(id);
  }

  async updateAgentRun(id, updates) {
    const run = this.agentRuns.get(id);
    if (!run) return null;
    Object.assign(run, updates, { updatedAt: new Date() });
    this.agentRuns.set(id, run);
    return run;
  }
}

module.exports = new MockDatabase();
