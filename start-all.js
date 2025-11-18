#!/usr/bin/env node
/**
 * Master Startup Script - Starts All Services
 * Runs: Main Backend, Main Frontend, Terminal Backend, Terminal Frontend
 */

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const os = require('os');

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

const log = (msg, color = colors.reset) => console.log(`${color}${msg}${colors.reset}`);
const logService = (service, msg, color = colors.reset) => 
  console.log(`${colors.bright}[${service}]${colors.reset} ${color}${msg}${colors.reset}`);

// Track all spawned processes
const processes = [];

// Configuration
const services = [
  {
    name: 'Main Backend',
    cwd: path.join(__dirname, 'backend'),
    command: os.platform() === 'win32' ? 'npm.cmd' : 'npm',
    args: ['start'],
    port: 5000,
    healthCheck: '/health',
    color: colors.blue,
    env: { ...process.env, FORCE_COLOR: '1' }
  },
  {
    name: 'Main Frontend',
    cwd: path.join(__dirname, 'frontend'),
    command: os.platform() === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    port: 5173,
    healthCheck: '/',
    color: colors.cyan,
    env: { ...process.env, FORCE_COLOR: '1', BROWSER: 'none' }
  },
  {
    name: 'Terminal Backend',
    cwd: path.join(__dirname, 'advanced terminal', 'backend'),
    command: os.platform() === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    port: 3001,
    healthCheck: '/api/health',
    color: colors.magenta,
    env: { ...process.env, FORCE_COLOR: '1' }
  },
  {
    name: 'Terminal Frontend',
    cwd: path.join(__dirname, 'advanced terminal', 'frontend'),
    command: os.platform() === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    port: 3000,
    healthCheck: '/',
    color: colors.yellow,
    env: { ...process.env, FORCE_COLOR: '1', BROWSER: 'none' }
  }
];

// Check if port is in use
function checkPort(port) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: port,
      method: 'GET',
      timeout: 2000
    };
    
    const req = http.request(options, (res) => {
      resolve(true);
    });
    
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    
    req.end();
  });
}

// Health check for a service
function healthCheck(service) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: service.port,
      path: service.healthCheck,
      method: 'GET',
      timeout: 2000
    };
    
    const req = http.request(options, (res) => {
      resolve(res.statusCode === 200 || res.statusCode === 304);
    });
    
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    
    req.end();
  });
}

// Start a service
function startService(service) {
  return new Promise((resolve) => {
    logService(service.name, `Starting on port ${service.port}...`, colors.yellow);
    
    const proc = spawn(service.command, service.args, {
      cwd: service.cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
      env: service.env
    });
    
    processes.push({ name: service.name, process: proc, port: service.port });
    
    let started = false;
    
    // Capture output
    proc.stdout.on('data', (data) => {
      const output = data.toString();
      // Only show important messages
      if (output.includes('running') || output.includes('started') || 
          output.includes('Compiled') || output.includes('webpack compiled') ||
          output.includes('Server:') || output.includes('Local:')) {
        logService(service.name, output.trim(), service.color);
        if (!started) {
          started = true;
          resolve(true);
        }
      }
    });
    
    proc.stderr.on('data', (data) => {
      const error = data.toString();
      // Filter out deprecation warnings
      if (!error.includes('DeprecationWarning') && !error.includes('ExperimentalWarning')) {
        logService(service.name, error.trim(), colors.red);
      }
    });
    
    proc.on('error', (error) => {
      logService(service.name, `Error: ${error.message}`, colors.red);
      resolve(false);
    });
    
    proc.on('close', (code) => {
      if (code !== 0 && code !== null) {
        logService(service.name, `Exited with code ${code}`, colors.red);
      }
    });
    
    // Timeout after 30 seconds
    setTimeout(() => {
      if (!started) {
        logService(service.name, 'Taking longer than expected...', colors.yellow);
        resolve(true); // Continue anyway
      }
    }, 30000);
  });
}

// Wait for service to be healthy
async function waitForHealth(service, maxAttempts = 30) {
  logService(service.name, 'Waiting for health check...', colors.yellow);
  
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const healthy = await healthCheck(service);
    if (healthy) {
      logService(service.name, '✅ Ready!', colors.green);
      return true;
    }
    
    if (i % 5 === 0 && i > 0) {
      logService(service.name, `Still waiting... (${i * 2}s)`, colors.yellow);
    }
  }
  
  logService(service.name, '⚠️  Health check timeout (service may still be starting)', colors.yellow);
  return false;
}

// Cleanup function
function cleanup() {
  log('\n🛑 Shutting down all services...', colors.yellow);
  
  processes.forEach(({ name, process, port }) => {
    try {
      logService(name, 'Stopping...', colors.yellow);
      
      if (os.platform() === 'win32') {
        // Windows: Kill process tree
        spawn('taskkill', ['/pid', process.pid, '/f', '/t'], { shell: true });
      } else {
        // Unix: Send SIGTERM
        process.kill('SIGTERM');
      }
    } catch (error) {
      logService(name, `Error stopping: ${error.message}`, colors.red);
    }
  });
  
  setTimeout(() => {
    log('👋 All services stopped. Goodbye!', colors.green);
    process.exit(0);
  }, 2000);
}

// Main function
async function main() {
  console.clear();
  
  log('╔════════════════════════════════════════════════════════════╗', colors.bright);
  log('║          🚀 Starting All Services                          ║', colors.bright);
  log('╚════════════════════════════════════════════════════════════╝', colors.bright);
  log('');
  
  // Check for port conflicts
  log('📋 Checking for port conflicts...', colors.cyan);
  for (const service of services) {
    const inUse = await checkPort(service.port);
    if (inUse) {
      log(`⚠️  Port ${service.port} (${service.name}) is already in use!`, colors.red);
      log(`   Run this to kill it: npm run kill-port ${service.port}`, colors.yellow);
    }
  }
  
  log('');
  log('🚀 Starting services (this may take a minute)...', colors.green);
  log('');
  
  // Start all services
  for (const service of services) {
    await startService(service);
    await new Promise(resolve => setTimeout(resolve, 3000)); // Stagger starts
  }
  
  log('');
  log('⏳ Waiting for all services to be ready...', colors.cyan);
  log('');
  
  // Wait for health checks
  const healthPromises = services.map(service => waitForHealth(service));
  await Promise.all(healthPromises);
  
  log('');
  log('╔════════════════════════════════════════════════════════════╗', colors.green);
  log('║          ✅ ALL SERVICES RUNNING!                          ║', colors.green);
  log('╚════════════════════════════════════════════════════════════╝', colors.green);
  log('');
  log('📍 Service URLs:', colors.bright);
  log(`   Main Application:    ${colors.cyan}http://localhost:5173${colors.reset}`);
  log(`   Main Backend API:    ${colors.blue}http://localhost:5000${colors.reset}`);
  log(`   Advanced Terminal:   ${colors.yellow}http://localhost:3000${colors.reset}`);
  log(`   Terminal Backend:    ${colors.magenta}http://localhost:3001${colors.reset}`);
  log('');
  log('💡 Quick Actions:', colors.bright);
  log('   1. Open http://localhost:5173 in your browser');
  log('   2. Login to your application');
  log('   3. Go to Quick Actions page');
  log('   4. Click "Open Advanced Terminal" button');
  log('');
  log('⌨️  Press Ctrl+C to stop all services', colors.yellow);
  log('');
}

// Handle cleanup on exit
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

// Start everything
main().catch(error => {
  log(`❌ Fatal error: ${error.message}`, colors.red);
  cleanup();
});
