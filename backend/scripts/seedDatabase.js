/**
 * Database Seeding Script
 * 
 * Run this to populate the database with sample data for development/testing
 * 
 * Usage: node scripts/seedDatabase.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Workspace = require('../src/models/Workspace');
const AdCampaign = require('../src/models/AdCampaign');

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data (optional - comment out if you want to preserve data)
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Workspace.deleteMany({});
    await AdCampaign.deleteMany({});

    // Create user
    console.log('👤 Creating user...');
    const user = new User({
      name: 'Hargun',
      email: 'hargun@vandalai.dev',
      passwordHash: 'password123', // Will be hashed by pre-save hook
      tokenBudget: {
        daily: 50000,
        used: 5000,
        resetAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      },
      stats: {
        totalTokensUsed: 25000,
        totalTokensSaved: 8000,
        workspacesCreated: 3,
        agentRunsCompleted: 15
      }
    });
    await user.save();
    console.log('✅ User created:', user.email);

    // Create workspaces
    console.log('📁 Creating workspaces...');
    
    const workspace1 = new Workspace({
      name: 'E-Commerce API',
      description: 'Building a REST API for an e-commerce platform',
      owner: user._id,
      files: [
        {
          path: 'server.js',
          content: `const express = require('express');
const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});`,
          hash: 'abc123',
          size: 234,
          language: 'javascript',
          lastModified: new Date()
        },
        {
          path: 'package.json',
          content: `{
  "name": "ecommerce-api",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2"
  }
}`,
          hash: 'def456',
          size: 123,
          language: 'json',
          lastModified: new Date()
        }
      ],
      tags: ['nodejs', 'api', 'express'],
      stats: {
        totalAgentRuns: 8,
        totalTokensUsed: 12000,
        totalTokensSaved: 3000
      }
    });
    await workspace1.save();

    const workspace2 = new Workspace({
      name: 'React Dashboard',
      description: 'Admin dashboard with React and Tailwind',
      owner: user._id,
      files: [
        {
          path: 'App.jsx',
          content: `import React from 'react';

function App() {
  return (
    <div className="min-h-screen bg-gray-100">
      <h1>Dashboard</h1>
    </div>
  );
}

export default App;`,
          hash: 'ghi789',
          size: 178,
          language: 'javascript',
          lastModified: new Date()
        }
      ],
      tags: ['react', 'tailwind', 'frontend'],
      stats: {
        totalAgentRuns: 5,
        totalTokensUsed: 8000,
        totalTokensSaved: 2000
      }
    });
    await workspace2.save();

    const workspace3 = new Workspace({
      name: 'ML Model Training',
      description: 'Machine learning model for image classification',
      owner: user._id,
      files: [
        {
          path: 'train.py',
          content: `import tensorflow as tf
from tensorflow import keras

# Load data
(x_train, y_train), (x_test, y_test) = keras.datasets.mnist.load_data()

# Build model
model = keras.Sequential([
    keras.layers.Flatten(input_shape=(28, 28)),
    keras.layers.Dense(128, activation='relu'),
    keras.layers.Dense(10, activation='softmax')
])

model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

model.fit(x_train, y_train, epochs=5)`,
          hash: 'jkl012',
          size: 456,
          language: 'python',
          lastModified: new Date()
        }
      ],
      tags: ['python', 'ml', 'tensorflow'],
      stats: {
        totalAgentRuns: 2,
        totalTokensUsed: 5000,
        totalTokensSaved: 3000
      }
    });
    await workspace3.save();

    console.log('✅ Workspaces created:', workspace1.name, workspace2.name, workspace3.name);

    // Create ad campaigns
    console.log('📢 Creating ad campaigns...');
    
    const ads = [
      {
        title: 'DeepSeek V3 - Lightning Fast',
        description: 'State-of-the-art coding model with 671B parameters. $0.14 per 1M tokens.',
        modelProviderName: 'DeepSeek',
        link: 'https://deepseek.com',
        active: true,
        priority: 10,
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        impressionCount: 1247,
        clickCount: 89
      },
      {
        title: 'Ollama - Run AI Locally',
        description: 'Run powerful AI models on your own machine. 100% free and private.',
        modelProviderName: 'Ollama',
        link: 'https://ollama.ai',
        active: true,
        priority: 8,
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        impressionCount: 2103,
        clickCount: 156
      },
      {
        title: 'GPT-4 Turbo - Most Capable',
        description: 'The most capable AI model for complex reasoning and creative tasks.',
        modelProviderName: 'OpenAI',
        link: 'https://openai.com',
        active: true,
        priority: 7,
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        impressionCount: 3456,
        clickCount: 234
      }
    ];

    await AdCampaign.insertMany(ads);
    console.log('✅ Ad campaigns created:', ads.length);

    console.log('');
    console.log('🎉 Database seeding completed successfully!');
    console.log('');
    console.log('📝 Login Credentials:');
    console.log('   Email: hargun@vandalai.dev');
    console.log('   Password: password123');
    console.log('');
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run seeding
seedDatabase();
