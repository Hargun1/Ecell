const fetch = require('node-fetch');

/**
 * Ollama Local LLM Provider
 * Interfaces with local Ollama installation for free, private AI inference
 */
class OllamaProvider {
  constructor() {
    this.baseURL = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.defaultModel = process.env.OLLAMA_DEFAULT_MODEL || 'llama2';
    this.timeout = 30000; // 30 seconds
  }

  /**
   * Check if Ollama service is running
   */
  async isAvailable() {
    try {
      const response = await fetch(`${this.baseURL}/api/tags`, {
        method: 'GET',
        timeout: 5000
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get list of available models
   */
  async getAvailableModels() {
    try {
      const response = await fetch(`${this.baseURL}/api/tags`);
      if (!response.ok) throw new Error('Failed to fetch models');
      
      const data = await response.json();
      return data.models.map(model => ({
        name: model.name,
        size: model.size,
        digest: model.digest,
        modified: model.modified_at
      }));
    } catch (error) {
      console.error('Error fetching Ollama models:', error);
      return [];
    }
  }

  /**
   * Generate completion using Ollama
   */
  async generateCompletion(prompt, options = {}) {
    const {
      model = this.defaultModel,
      temperature = 0.7,
      maxTokens = 4096,
      stream = false,
      system = null
    } = options;

    try {
      const requestBody = {
        model,
        prompt,
        stream: false, // We'll handle streaming separately
        options: {
          temperature,
          num_predict: maxTokens
        }
      };

      if (system) {
        requestBody.system = system;
      }

      const response = await fetch(`${this.baseURL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        timeout: this.timeout
      });

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      return {
        text: data.response,
        model: data.model,
        promptTokens: this.estimateTokens(prompt),
        completionTokens: this.estimateTokens(data.response),
        totalTokens: this.estimateTokens(prompt) + this.estimateTokens(data.response),
        finishReason: data.done ? 'stop' : 'length',
        provider: 'ollama'
      };
    } catch (error) {
      console.error('Ollama generation error:', error);
      throw new Error(`Ollama generation failed: ${error.message}`);
    }
  }

  /**
   * Generate streaming completion
   */
  async generateStreamingCompletion(prompt, options = {}, onChunk) {
    const {
      model = this.defaultModel,
      temperature = 0.7,
      maxTokens = 4096,
      system = null
    } = options;

    try {
      const requestBody = {
        model,
        prompt,
        stream: true,
        options: {
          temperature,
          num_predict: maxTokens
        }
      };

      if (system) {
        requestBody.system = system;
      }

      const response = await fetch(`${this.baseURL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`Ollama streaming request failed: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.response) {
                fullResponse += data.response;
                onChunk({
                  text: data.response,
                  accumulated: fullResponse,
                  done: data.done
                });
              }
            } catch (parseError) {
              // Ignore malformed JSON chunks
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      return {
        text: fullResponse,
        model,
        promptTokens: this.estimateTokens(prompt),
        completionTokens: this.estimateTokens(fullResponse),
        totalTokens: this.estimateTokens(prompt) + this.estimateTokens(fullResponse),
        provider: 'ollama'
      };
    } catch (error) {
      console.error('Ollama streaming error:', error);
      throw error;
    }
  }

  /**
   * Pull/download a model
   */
  async pullModel(modelName, onProgress) {
    try {
      const response = await fetch(`${this.baseURL}/api/pull`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: modelName,
          stream: true
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to pull model: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (onProgress && data.status) {
                onProgress({
                  status: data.status,
                  digest: data.digest,
                  total: data.total,
                  completed: data.completed
                });
              }
            } catch (parseError) {
              // Ignore malformed JSON
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      return { success: true };
    } catch (error) {
      console.error('Error pulling model:', error);
      throw error;
    }
  }

  /**
   * Delete a model
   */
  async deleteModel(modelName) {
    try {
      const response = await fetch(`${this.baseURL}/api/delete`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: modelName
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to delete model: ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error deleting model:', error);
      throw error;
    }
  }

  /**
   * Estimate token count (rough approximation)
   */
  estimateTokens(text) {
    if (!text) return 0;
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }

  /**
   * Get model info
   */
  async getModelInfo(modelName) {
    try {
      const response = await fetch(`${this.baseURL}/api/show`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: modelName
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to get model info: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting model info:', error);
      throw error;
    }
  }

  /**
   * Health check with detailed info
   */
  async healthCheck() {
    try {
      const isAvailable = await this.isAvailable();
      if (!isAvailable) {
        return {
          status: 'unavailable',
          message: 'Ollama service not running',
          suggestions: [
            'Install Ollama from https://ollama.ai',
            'Start Ollama service: ollama serve',
            'Pull a model: ollama pull llama2'
          ]
        };
      }

      const models = await this.getAvailableModels();
      return {
        status: 'healthy',
        message: 'Ollama service running',
        modelCount: models.length,
        models: models.slice(0, 5), // First 5 models
        url: this.baseURL
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message,
        error: error
      };
    }
  }
}

module.exports = OllamaProvider;