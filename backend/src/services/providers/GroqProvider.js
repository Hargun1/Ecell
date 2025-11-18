const fetch = require('node-fetch');

/**
 * Groq Cloud Provider
 * Free tier: 6000 tokens/minute, 30 requests/minute
 */
class GroqProvider {
  constructor(apiKey = null) {
    this.apiKey = apiKey || process.env.GROQ_API_KEY;
    this.baseURL = 'https://api.groq.com/openai/v1';
    this.rateLimit = {
      tokensPerMinute: 6000,
      requestsPerMinute: 30,
      tokensUsed: 0,
      requestsMade: 0,
      resetTime: Date.now() + 60000
    };
  }

  /**
   * Available Groq models
   */
  getAvailableModels() {
    return [
      {
        name: 'llama2-70b-4096',
        displayName: 'Llama 2 70B',
        contextLength: 4096,
        speed: 'fast',
        quality: 'high'
      },
      {
        name: 'mixtral-8x7b-32768',
        displayName: 'Mixtral 8x7B',
        contextLength: 32768,
        speed: 'medium',
        quality: 'high'
      },
      {
        name: 'gemma-7b-it',
        displayName: 'Gemma 7B IT',
        contextLength: 8192,
        speed: 'fast',
        quality: 'medium'
      }
    ];
  }

  /**
   * Check rate limits before making request
   */
  checkRateLimit(estimatedTokens) {
    const now = Date.now();
    
    // Reset counters if minute has passed
    if (now >= this.rateLimit.resetTime) {
      this.rateLimit.tokensUsed = 0;
      this.rateLimit.requestsMade = 0;
      this.rateLimit.resetTime = now + 60000;
    }

    // Check limits
    const wouldExceedTokens = (this.rateLimit.tokensUsed + estimatedTokens) > this.rateLimit.tokensPerMinute;
    const wouldExceedRequests = (this.rateLimit.requestsMade + 1) > this.rateLimit.requestsPerMinute;

    if (wouldExceedTokens || wouldExceedRequests) {
      const waitTime = this.rateLimit.resetTime - now;
      throw new Error(`Rate limit exceeded. Wait ${Math.ceil(waitTime / 1000)} seconds.`);
    }

    return true;
  }

  /**
   * Update rate limit counters
   */
  updateRateLimit(tokensUsed) {
    this.rateLimit.tokensUsed += tokensUsed;
    this.rateLimit.requestsMade += 1;
  }

  /**
   * Generate completion using Groq
   */
  async generateCompletion(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Groq API key not configured');
    }

    const {
      model = 'llama2-70b-4096',
      temperature = 0.7,
      maxTokens = 4096,
      system = null,
      user = null
    } = options;

    const messages = [];
    if (system) {
      messages.push({ role: 'system', content: system });
    }
    
    // If user is provided, use it; otherwise treat prompt as user message
    if (user || !system) {
      messages.push({ role: 'user', content: user || prompt });
    }

    const estimatedTokens = this.estimateTokens(JSON.stringify(messages)) + maxTokens;
    this.checkRateLimit(estimatedTokens);

    try {
      const requestBody = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: false
      };

      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const choice = data.choices[0];
      
      this.updateRateLimit(data.usage.total_tokens);

      return {
        text: choice.message.content,
        model: data.model,
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
        finishReason: choice.finish_reason,
        provider: 'groq'
      };
    } catch (error) {
      console.error('Groq generation error:', error);
      throw error;
    }
  }

  /**
   * Generate streaming completion
   */
  async generateStreamingCompletion(prompt, options = {}, onChunk) {
    if (!this.apiKey) {
      throw new Error('Groq API key not configured');
    }

    const {
      model = 'llama2-70b-4096',
      temperature = 0.7,
      maxTokens = 4096,
      system = null,
      user = null
    } = options;

    const messages = [];
    if (system) {
      messages.push({ role: 'system', content: system });
    }
    
    if (user || !system) {
      messages.push({ role: 'user', content: user || prompt });
    }

    const estimatedTokens = this.estimateTokens(JSON.stringify(messages)) + maxTokens;
    this.checkRateLimit(estimatedTokens);

    try {
      const requestBody = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: true
      };

      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq streaming error: ${response.status} - ${errorText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let totalTokens = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') break;

              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices[0]?.delta;
                
                if (delta?.content) {
                  fullResponse += delta.content;
                  onChunk({
                    text: delta.content,
                    accumulated: fullResponse,
                    done: false
                  });
                }
              } catch (parseError) {
                // Ignore malformed JSON chunks
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      // Estimate tokens for rate limiting
      totalTokens = this.estimateTokens(JSON.stringify(messages)) + this.estimateTokens(fullResponse);
      this.updateRateLimit(totalTokens);

      return {
        text: fullResponse,
        model,
        promptTokens: this.estimateTokens(JSON.stringify(messages)),
        completionTokens: this.estimateTokens(fullResponse),
        totalTokens,
        provider: 'groq'
      };
    } catch (error) {
      console.error('Groq streaming error:', error);
      throw error;
    }
  }

  /**
   * Estimate token count (rough approximation)
   */
  estimateTokens(text) {
    if (!text) return 0;
    // More accurate estimation for Groq models
    return Math.ceil(text.length / 3.5);
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus() {
    const now = Date.now();
    const timeToReset = Math.max(0, this.rateLimit.resetTime - now);
    
    return {
      tokensUsed: this.rateLimit.tokensUsed,
      tokensLimit: this.rateLimit.tokensPerMinute,
      requestsMade: this.rateLimit.requestsMade,
      requestsLimit: this.rateLimit.requestsPerMinute,
      resetInSeconds: Math.ceil(timeToReset / 1000),
      canMakeRequest: timeToReset === 0 || (
        this.rateLimit.tokensUsed < this.rateLimit.tokensPerMinute &&
        this.rateLimit.requestsMade < this.rateLimit.requestsPerMinute
      )
    };
  }

  /**
   * Health check
   */
  async healthCheck() {
    if (!this.apiKey) {
      return {
        status: 'error',
        message: 'Groq API key not configured',
        suggestions: [
          'Get free API key from https://console.groq.com',
          'Set GROQ_API_KEY environment variable'
        ]
      };
    }

    try {
      // Simple test request
      const response = await fetch(`${this.baseURL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const rateLimitStatus = this.getRateLimitStatus();
        return {
          status: 'healthy',
          message: 'Groq API accessible',
          models: this.getAvailableModels(),
          rateLimit: rateLimitStatus
        };
      } else {
        return {
          status: 'error',
          message: `Groq API error: ${response.status}`,
          statusCode: response.status
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: `Groq connection failed: ${error.message}`,
        error: error
      };
    }
  }

  /**
   * Test with simple prompt
   */
  async testConnection() {
    try {
      const result = await this.generateCompletion('Say "Hello" if you can read this.', {
        maxTokens: 10
      });
      return {
        success: true,
        response: result.text,
        tokensUsed: result.totalTokens
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = GroqProvider;