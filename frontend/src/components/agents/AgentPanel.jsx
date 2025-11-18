import { useState } from 'react'
import { Send, Bot, Loader, Sparkles, Copy, Check } from 'lucide-react'
import { useAgentStore } from '../../store/agentStore'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

// Formatted response component to handle markdown-style content
function FormattedResponse({ content }) {
  const [copiedCode, setCopiedCode] = useState(null)
  
  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text)
    setCopiedCode(index)
    setTimeout(() => setCopiedCode(null), 2000)
  }
  
  // Parse the content and format it
  const lines = content.split('\n')
  const elements = []
  let currentCodeBlock = []
  let inCodeBlock = false
  let codeBlockIndex = 0
  
  lines.forEach((line, i) => {
    // Code block detection
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        const code = currentCodeBlock.join('\n')
        elements.push(
          <div key={`code-${codeBlockIndex}`} className="relative my-3 rounded-lg overflow-hidden bg-black/50 border border-dark-600">
            <div className="flex items-center justify-between px-3 py-2 bg-dark-800/50 border-b border-dark-600">
              <span className="text-xs text-dark-400 font-mono">Code</span>
              <button
                onClick={() => copyToClipboard(code, codeBlockIndex)}
                className="text-xs flex items-center gap-1 px-2 py-1 hover:bg-dark-700 rounded transition-colors"
              >
                {copiedCode === codeBlockIndex ? (
                  <>
                    <Check className="w-3 h-3 text-green-400" />
                    <span className="text-green-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 overflow-x-auto text-xs font-mono text-green-400 scrollbar-thin">
              <code>{code}</code>
            </pre>
          </div>
        )
        currentCodeBlock = []
        codeBlockIndex++
        inCodeBlock = false
      } else {
        // Start of code block
        inCodeBlock = true
      }
      return
    }
    
    if (inCodeBlock) {
      currentCodeBlock.push(line)
      return
    }
    
    // Headers
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="text-base font-bold text-primary-400 mt-4 mb-2">
          {line.substring(4)}
        </h3>
      )
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="text-lg font-bold text-white mt-4 mb-2">
          {line.substring(3)}
        </h2>
      )
    } else if (line.startsWith('# ')) {
      elements.push(
        <h1 key={i} className="text-xl font-bold text-white mt-4 mb-2">
          {line.substring(2)}
        </h1>
      )
    }
    // Bold text
    else if (line.includes('**')) {
      const parts = line.split('**')
      elements.push(
        <p key={i} className="mb-2 text-dark-200">
          {parts.map((part, idx) => 
            idx % 2 === 1 ? <strong key={idx} className="text-white font-semibold">{part}</strong> : part
          )}
        </p>
      )
    }
    // List items
    else if (line.trim().startsWith('- ') || line.trim().startsWith('• ')) {
      elements.push(
        <li key={i} className="ml-4 mb-1 text-dark-200 list-disc">
          {line.trim().substring(2)}
        </li>
      )
    }
    // Numbered lists
    else if (/^\d+\./.test(line.trim())) {
      elements.push(
        <li key={i} className="ml-4 mb-1 text-dark-200 list-decimal">
          {line.trim().substring(line.trim().indexOf('.') + 1).trim()}
        </li>
      )
    }
    // Inline code
    else if (line.includes('`') && !line.includes('```')) {
      const parts = line.split('`')
      elements.push(
        <p key={i} className="mb-2 text-dark-200">
          {parts.map((part, idx) => 
            idx % 2 === 1 ? (
              <code key={idx} className="px-1.5 py-0.5 bg-dark-800 rounded text-xs font-mono text-primary-300">
                {part}
              </code>
            ) : part
          )}
        </p>
      )
    }
    // Empty lines
    else if (line.trim() === '') {
      elements.push(<div key={i} className="h-2" />)
    }
    // Regular text
    else {
      elements.push(
        <p key={i} className="mb-2 text-dark-200">
          {line}
        </p>
      )
    }
  })
  
  return <div className="prose prose-invert max-w-none">{elements}</div>
}

export default function AgentPanel({ workspace }) {
  const [prompt, setPrompt] = useState('')
  const [agentType, setAgentType] = useState('dev')
  const { executeAgent, currentRun, isLoading } = useAgentStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!prompt.trim() || isLoading) return

    const result = await executeAgent(workspace._id, agentType, prompt)

    if (result.success) {
      toast.success('Agent completed!')
      setPrompt('')
    } else {
      toast.error(result.error || 'Agent failed')
    }
  }

  const agentTypes = [
    { value: 'dev', label: 'Dev', icon: '💻', description: 'Code assistance' },
    { value: 'docs', label: 'Docs', icon: '📚', description: 'Documentation' },
    { value: 'debug', label: 'Debug', icon: '🔍', description: 'Error analysis' },
    { value: 'terminal', label: 'Terminal', icon: '⚡', description: 'Commands' }
  ]

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-dark-700 p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <Bot className="w-5 h-5 text-primary-400" />
          <h3 className="font-semibold">AI Agent Assistant</h3>
        </div>

        {/* Agent Type Selector */}
        <div className="grid grid-cols-2 gap-2">
          {agentTypes.map((type) => (
            <button
              key={type.value}
              onClick={() => setAgentType(type.value)}
              className={`p-2 rounded-lg text-left transition-colors ${
                agentType === type.value
                  ? 'bg-primary-600/20 border border-primary-600'
                  : 'bg-dark-800 border border-dark-700 hover:bg-dark-700'
              }`}
            >
              <div className="text-lg mb-1">{type.icon}</div>
              <div className="text-xs font-medium">{type.label}</div>
              <div className="text-[10px] text-dark-400">{type.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin min-h-0">
        {currentRun ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            {/* User message */}
            <div className="flex justify-end">
              <div className="bg-primary-600/20 border border-primary-700 rounded-lg p-3 max-w-[85%]">
                <p className="text-sm">{currentRun.input?.prompt}</p>
              </div>
            </div>

            {/* Agent response */}
            <div className="flex justify-start">
              <div className="bg-dark-800 border border-dark-700 rounded-lg p-3 max-w-[85%]">
                <div className="flex items-center gap-2 mb-2">
                  <Bot className="w-4 h-4 text-primary-400" />
                  <span className="text-xs font-medium text-primary-400">
                    {currentRun.agentType} agent
                  </span>
                </div>

                {/* Steps */}
                {currentRun.output?.steps?.map((step, i) => (
                  <div key={i} className="mb-2 text-sm">
                    <div className="text-dark-400 text-xs mb-1">
                      {i + 1}. {step.action}
                    </div>
                    {step.reasoning && (
                      <div className="text-dark-300 text-xs pl-4">
                        {step.reasoning}
                      </div>
                    )}
                  </div>
                ))}

                {/* Result */}
                {currentRun.output?.result && (
                  <div className="mt-3 pt-3 border-t border-dark-700 text-sm">
                    <FormattedResponse content={currentRun.output.result} />
                  </div>
                )}

                {/* Token usage */}
                {currentRun.tokens && (
                  <div className="mt-3 pt-3 border-t border-dark-700 flex items-center gap-3 text-xs">
                    <div>
                      <span className="text-dark-500">Tokens:</span>
                      <span className="ml-1 text-dark-300">{currentRun.tokens.total}</span>
                    </div>
                    {currentRun.tokens.saved > 0 && (
                      <div className="flex items-center gap-1 text-green-400">
                        <Sparkles className="w-3 h-3" />
                        <span>Saved {currentRun.tokens.saved}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="text-center text-dark-500 py-8">
            <Bot className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm mb-4">Ask the agent anything about your code</p>
            
            {/* Quick Examples */}
            <div className="text-left max-w-sm mx-auto space-y-2">
              <p className="text-xs text-dark-400 font-semibold mb-2">Try these examples:</p>
              {[
                "Review my server.js code",
                "Fix the authentication bug",
                "Refactor this function for better performance",
                "Add error handling to my API",
                "Explain this code like I'm a beginner"
              ].map((example, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(example)}
                  className="w-full text-left px-3 py-2 text-xs bg-dark-800 hover:bg-dark-700 rounded-lg transition-colors text-dark-300 hover:text-white"
                >
                  💬 {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-dark-800 border border-dark-700 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <Loader className="w-4 h-4 animate-spin text-primary-400" />
                <span className="text-sm text-dark-400">Agent is thinking...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-dark-700 flex-shrink-0">
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask the agent anything... Try: 'Review my code' or 'Fix this bug'"
              className="input flex-1 text-sm"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim()}
              className="btn-primary px-4"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-dark-500">
            💡 Tip: Be specific about what you need help with
          </div>
        </div>
      </form>
    </div>
  )
}
