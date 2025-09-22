#!/usr/bin/env node

/**
 * Setup script for Fake News Verifier Backend
 * Helps configure the environment and validate setup
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupEnvironment() {
  console.log('🚀 Fake News Verifier Backend Setup\n');

  // Check if .env exists
  const envPath = path.join(__dirname, '.env');
  const envExamplePath = path.join(__dirname, '.env.example');

  if (!fs.existsSync(envPath)) {
    console.log('📝 Creating .env file from template...');
    
    if (fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envPath);
      console.log('✅ .env file created');
    } else {
      console.log('❌ .env.example not found');
      process.exit(1);
    }
  }

  // Read current .env
  const envContent = fs.readFileSync(envPath, 'utf8');
  const envLines = envContent.split('\n');
  const envVars = {};

  envLines.forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  });

  console.log('\n🔑 API Key Configuration');
  
  if (!envVars.GEMINI_API_KEY || envVars.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.log('\nYou need a Gemini API key to use this service.');
    console.log('Get one at: https://makersuite.google.com/app/apikey\n');
    
    const apiKey = await question('Enter your Gemini API key: ');
    
    if (apiKey.trim()) {
      // Update .env file
      const updatedEnv = envContent.replace(
        /GEMINI_API_KEY=.*/,
        `GEMINI_API_KEY=${apiKey.trim()}`
      );
      fs.writeFileSync(envPath, updatedEnv);
      console.log('✅ API key saved to .env file');
    } else {
      console.log('⚠️ No API key provided. You can add it later to the .env file.');
    }
  } else {
    console.log('✅ API key already configured');
  }

  console.log('\n🔧 Configuration Summary:');
  console.log(`Port: ${envVars.PORT || '3001'}`);
  console.log(`Environment: ${envVars.NODE_ENV || 'development'}`);
  console.log(`API Key: ${envVars.GEMINI_API_KEY ? '✅ Configured' : '❌ Not configured'}`);

  console.log('\n📦 Next Steps:');
  console.log('1. Install dependencies: npm install');
  console.log('2. Start development server: npm run dev');
  console.log('3. Install the browser extension');
  console.log('4. Test the verification functionality');

  rl.close();
}

// Health check function
async function healthCheck() {
  console.log('🏥 Running health check...\n');

  // Check Node.js version
  const nodeVersion = process.version;
  console.log(`Node.js version: ${nodeVersion}`);
  
  if (parseInt(nodeVersion.slice(1)) < 14) {
    console.log('⚠️ Node.js 14+ is recommended');
  } else {
    console.log('✅ Node.js version is compatible');
  }

  // Check if package.json exists
  const packagePath = path.join(__dirname, 'package.json');
  if (fs.existsSync(packagePath)) {
    console.log('✅ package.json found');
  } else {
    console.log('❌ package.json not found');
    return;
  }

  // Check if node_modules exists
  const nodeModulesPath = path.join(__dirname, 'node_modules');
  if (fs.existsSync(nodeModulesPath)) {
    console.log('✅ Dependencies installed');
  } else {
    console.log('⚠️ Dependencies not installed. Run: npm install');
  }

  // Check .env file
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    console.log('✅ .env file exists');
    
    const envContent = fs.readFileSync(envPath, 'utf8');
    if (envContent.includes('your_gemini_api_key_here')) {
      console.log('⚠️ Gemini API key not configured in .env');
    } else {
      console.log('✅ Environment configured');
    }
  } else {
    console.log('❌ .env file not found');
  }

  console.log('\n🎯 Health check complete!');
}

// Main function
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--health') || args.includes('-h')) {
    await healthCheck();
  } else {
    await setupEnvironment();
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { setupEnvironment, healthCheck };
