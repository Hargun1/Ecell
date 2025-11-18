import { useState, useRef, useEffect } from 'react'
import { Send, Play, Terminal as TerminalIcon, Info, AlertTriangle } from 'lucide-react'
import { motion } from 'framer-motion'
import api from '../../utils/api'
import toast from 'react-hot-toast'

export default function TerminalPanel({ workspace }) {
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const terminalRef = useRef(null)

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [history])

  const handleTranslate = async () => {
    if (!input.trim() || isLoading) return

    setIsLoading(true)
    const userInput = input
    setInput('')

    // Add user input to history
    setHistory(prev => [...prev, {
      type: 'input',
      content: userInput,
      timestamp: new Date()
    }])

    try {
      const response = await api.post('/terminal/translate', {
        prompt: userInput
      })

      const { commands, explanation, dangerous, warnings, requiresConfirmation } = response.data

      // Add translation result to history
      setHistory(prev => [...prev, {
        type: 'translation',
        content: {
          naturalLanguage: userInput,
          commands,
          explanation,
          dangerous,
          warnings,
          requiresConfirmation
        },
        timestamp: new Date()
      }])

    } catch (error) {
      toast.error('Translation failed')
      setHistory(prev => [...prev, {
        type: 'error',
        content: error.response?.data?.error || 'Translation failed',
        timestamp: new Date()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleExecute = async (commands, confirmed = false) => {
    setIsLoading(true)

    try {
      const response = await api.post('/terminal/execute', {
        commands,
        confirmed
      })

      const { results } = response.data

      // Add execution results to history
      results.forEach(result => {
        setHistory(prev => [...prev, {
          type: 'execution',
          content: result,
          timestamp: new Date()
        }])
      })

      toast.success('Commands executed')
    } catch (error) {
      toast.error('Execution failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleExplain = async (command) => {
    try {
      const response = await api.post('/terminal/explain', { command })
      const { explanation, dangerous, warnings } = response.data

      setHistory(prev => [...prev, {
        type: 'explanation',
        content: { command, explanation, dangerous, warnings },
        timestamp: new Date()
      }])
    } catch (error) {
      toast.error('Failed to explain command')
    }
  }

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-dark-700 p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <TerminalIcon className="w-5 h-5 text-green-400" />
          <h3 className="font-semibold">Natural Language Terminal</h3>
        </div>
        <p className="text-xs text-dark-500">
          Describe what you want in plain English → Get shell commands
        </p>
      </div>

      {/* Terminal Output */}
      <div
        ref={terminalRef}
        className="flex-1 overflow-y-auto p-4 bg-black/50 font-mono text-sm space-y-3 scrollbar-thin min-h-0"
      >
        {history.length === 0 ? (
          <div className="text-green-400/50 text-center py-8">
            <TerminalIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="mb-4">Type a command in plain English...</p>
            
            {/* Quick Examples */}
            <div className="text-left max-w-md mx-auto space-y-2">
              <p className="text-xs text-green-400/70 font-semibold mb-2">Popular commands:</p>
              {[
                "Create a new Node.js project with Express",
                "Install React and Tailwind CSS",
                "Initialize a Git repository",
                "List all files in current directory",
                "Create a new file called index.js"
              ].map((example, i) => (
                <button
                  key={i}
                  onClick={() => setInput(example)}
                  className="w-full text-left px-3 py-2 text-xs bg-dark-900/50 hover:bg-dark-800 rounded-lg transition-colors text-green-400/70 hover:text-green-400 border border-green-900/20"
                >
                  $ {example}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((entry, index) => (
            <TerminalEntry
              key={index}
              entry={entry}
              onExecute={handleExecute}
              onExplain={handleExplain}
            />
          ))
        )}

        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-green-400"
          >
            <span className="inline-block w-2 h-4 bg-green-400 animate-pulse mr-1" />
            Processing...
          </motion.div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-dark-700">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-green-400">$</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleTranslate()}
              placeholder="Describe what you want to do..."
              className="input pl-8 font-mono text-sm bg-black/50 text-green-400 placeholder-green-400/30"
              disabled={isLoading}
            />
          </div>
          <button
            onClick={handleTranslate}
            disabled={isLoading || !input.trim()}
            className="btn-primary"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

function TerminalEntry({ entry, onExecute, onExplain }) {
  const { type, content, timestamp } = entry

  if (type === 'input') {
    return (
      <div className="text-green-400">
        <span className="text-green-500">$ </span>
        {content}
      </div>
    )
  }

  if (type === 'translation') {
    const { commands, explanation, dangerous, warnings, requiresConfirmation } = content

    return (
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        {/* Explanation */}
        <div className="flex items-start gap-2 text-blue-400 text-xs">
          <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
          <span>{explanation}</span>
        </div>

        {/* Warnings */}
        {warnings && warnings.length > 0 && (
          <div className="space-y-1">
            {warnings.map((warning, i) => (
              <div key={i} className="flex items-start gap-2 text-yellow-400 text-xs">
                <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>{warning}</span>
              </div>
            ))}
          </div>
        )}

        {/* Commands */}
        <div className="bg-dark-900/50 border border-dark-700 rounded p-3 space-y-1">
          {commands.map((cmd, i) => (
            <div key={i} className="flex items-center justify-between group">
              <code className="text-green-300 text-xs">{cmd}</code>
              <button
                onClick={() => onExplain(cmd)}
                className="opacity-0 group-hover:opacity-100 text-blue-400 text-xs hover:text-blue-300 transition-all"
              >
                explain
              </button>
            </div>
          ))}
        </div>

        {/* Execute button */}
        <button
          onClick={() => onExecute(commands, !requiresConfirmation)}
          className={`btn text-sm ${dangerous ? 'btn-danger' : 'btn-primary'}`}
        >
          <Play className="w-3 h-3 mr-2" />
          {requiresConfirmation ? 'Confirm & Execute' : 'Execute Commands'}
        </button>
      </motion.div>
    )
  }

  if (type === 'execution') {
    const { command, success, output, error } = content

    return (
      <div className="space-y-1">
        <div className="text-green-500 text-xs">
          <span className="text-green-600">❯ </span>
          {command}
        </div>
        {success ? (
          <div className="text-green-400/70 text-xs pl-4 whitespace-pre-wrap">
            {output || '✓ Command completed'}
          </div>
        ) : (
          <div className="text-red-400 text-xs pl-4">
            ✗ {error || 'Command failed'}
          </div>
        )}
      </div>
    )
  }

  if (type === 'explanation') {
    const { command, explanation, dangerous, warnings } = content

    return (
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-dark-900/50 border border-dark-700 rounded p-3 space-y-2"
      >
        <div className="text-cyan-400 text-xs font-semibold">
          Command: <code className="text-cyan-300">{command}</code>
        </div>
        <div className="text-dark-300 text-xs">{explanation}</div>
        {dangerous && (
          <div className="text-red-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-3 h-3" />
            Dangerous command - use with caution
          </div>
        )}
      </motion.div>
    )
  }

  if (type === 'error') {
    return (
      <div className="text-red-400 text-xs">
        ✗ Error: {content}
      </div>
    )
  }

  return null
}
