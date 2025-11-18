#!/usr/bin/env node
/**
 * Kill all ports used by the application
 */

const { execSync } = require('child_process');
const os = require('os');

const ports = [5000, 5173, 3000, 3001];

console.log('\n🔍 Checking and killing ports...\n');

ports.forEach(port => {
  try {
    if (os.platform() === 'win32') {
      // Windows
      try {
        const result = execSync(
          `powershell -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess"`,
          { encoding: 'utf8' }
        ).trim();
        
        if (result) {
          const pid = result.split('\n')[0].trim();
          console.log(`📌 Port ${port}: Found PID ${pid}, killing...`);
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
          console.log(`✅ Port ${port}: Killed\n`);
        } else {
          console.log(`✅ Port ${port}: Not in use\n`);
        }
      } catch (e) {
        console.log(`✅ Port ${port}: Not in use\n`);
      }
    } else {
      // Linux/Mac
      try {
        const result = execSync(`lsof -ti:${port}`, { encoding: 'utf8' }).trim();
        if (result) {
          console.log(`📌 Port ${port}: Found PID ${result}, killing...`);
          execSync(`kill -9 ${result}`, { stdio: 'ignore' });
          console.log(`✅ Port ${port}: Killed\n`);
        } else {
          console.log(`✅ Port ${port}: Not in use\n`);
        }
      } catch (e) {
        console.log(`✅ Port ${port}: Not in use\n`);
      }
    }
  } catch (error) {
    console.error(`❌ Port ${port}: Error - ${error.message}\n`);
  }
});

console.log('✅ All ports checked and cleared!\n');
