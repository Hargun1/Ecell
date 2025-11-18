/**
 * AI Provider Registry Configuration
 * 
 * This file defines available AI model providers and their configurations.
 * Actual API integrations should be added in services/ProviderRegistry.js
 */

const providers = {
  deepseek: {
    name: 'DeepSeek V3',
    type: 'api',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-coder'],
    pricing: {
      inputPer1K: 0.00014,  // $0.14 per 1M tokens
      outputPer1K: 0.00028  // $0.28 per 1M tokens
    },
    features: ['chat', 'code', 'reasoning'],
    maxContextWindow: 64000,
    requiresApiKey: true
  },

  ollama: {
    name: 'Ollama (Local)',
    type: 'local',
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    models: [
      'llama2',
      'codellama',
      'mistral',
      'deepseek-coder',
      'phi'
    ],
    pricing: {
      inputPer1K: 0,  // Free - local
      outputPer1K: 0
    },
    features: ['chat', 'code'],
    maxContextWindow: 8192,
    requiresApiKey: false
  },

  openai: {
    name: 'OpenAI',
    type: 'api',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4', 'gpt-3.5-turbo'],
    pricing: {
      inputPer1K: 0.03,    // gpt-4 pricing
      outputPer1K: 0.06
    },
    features: ['chat', 'code', 'vision'],
    maxContextWindow: 128000,
    requiresApiKey: true
  },

  // Mock provider for development/testing
  mock: {
    name: 'Mock Provider',
    type: 'mock',
    baseUrl: 'internal',
    models: ['mock-agent'],
    pricing: {
      inputPer1K: 0,
      outputPer1K: 0
    },
    features: ['chat', 'code', 'terminal', 'debug'],
    maxContextWindow: 100000,
    requiresApiKey: false
  }
};

/**
 * Get provider configuration by name
 */
function getProvider(providerName) {
  return providers[providerName] || null;
}

/**
 * Get all available providers
 */
function getAllProviders() {
  return Object.keys(providers).map(key => ({
    id: key,
    ...providers[key]
  }));
}

/**
 * Get providers that support a specific feature
 */
function getProvidersByFeature(feature) {
  return Object.keys(providers)
    .filter(key => providers[key].features.includes(feature))
    .map(key => ({
      id: key,
      ...providers[key]
    }));
}

/**
 * Calculate estimated cost for tokens
 */
function estimateCost(providerName, inputTokens, outputTokens) {
  const provider = providers[providerName];
  if (!provider) return null;

  return {
    provider: providerName,
    inputTokens,
    outputTokens,
    inputCost: (inputTokens / 1000) * provider.pricing.inputPer1K,
    outputCost: (outputTokens / 1000) * provider.pricing.outputPer1K,
    totalCost: ((inputTokens / 1000) * provider.pricing.inputPer1K) +
               ((outputTokens / 1000) * provider.pricing.outputPer1K)
  };
}

module.exports = {
  providers,
  getProvider,
  getAllProviders,
  getProvidersByFeature,
  estimateCost
};
