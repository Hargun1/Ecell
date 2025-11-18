import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  Copy, 
  Check, 
  Sparkles, 
  Target, 
  TrendingDown,
  Clock,
  Shield,
  Code,
  FileText,
  Bug,
  Layers,
  TestTube,
  RefreshCw,
  Terminal,
  ExternalLink
} from 'lucide-react';

const QuickActionsPanel = () => {
  const [actions, setActions] = useState([]);
  const [selectedAction, setSelectedAction] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [terminalLoading, setTerminalLoading] = useState(false);
  const [terminalMessage, setTerminalMessage] = useState('');

  // Action icons mapping
  const actionIcons = {
    'Code Review': Code,
    'Documentation': FileText,
    'Debug Assistant': Bug,
    'Feature Planning': Layers,
    'Testing Strategy': TestTube,
    'Refactoring Guide': RefreshCw
  };

  useEffect(() => {
    fetchQuickActions();
  }, []);

  const fetchQuickActions = async () => {
    try {
      const response = await fetch('/api/optimizer/quick-actions', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setActions(data.actions || []);
    } catch (error) {
      console.error('Failed to fetch quick actions:', error);
    }
  };

  const applyQuickAction = async () => {
    if (!selectedAction || !prompt.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/optimizer/quick-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          actionName: selectedAction.name,
          prompt: prompt.trim()
        })
      });

      if (!response.ok) throw new Error('Optimization failed');
      
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Quick action failed:', error);
    }
    setLoading(false);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const resetForm = () => {
    setPrompt('');
    setResult(null);
    setSelectedAction(null);
  };

  const getReductionColor = (percentage) => {
    if (percentage >= 50) return 'text-green-600';
    if (percentage >= 30) return 'text-blue-600';
    return 'text-yellow-600';
  };

  const openAdvancedTerminal = async () => {
    setTerminalLoading(true);
    setTerminalMessage('Starting advanced terminal...');
    
    try {
      const response = await fetch('/api/terminal/open-advanced', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (data.success) {
        if (data.alreadyRunning) {
          setTerminalMessage('Terminal is already running! Opening...');
        } else {
          setTerminalMessage('Terminal started! Opening in 3 seconds...');
        }
        
        // Wait a bit for the server to start if it wasn't already running
        const delay = data.alreadyRunning ? 500 : 3000;
        
        setTimeout(() => {
          window.open(data.url, '_blank', 'width=1200,height=800');
          setTerminalMessage('');
          setTerminalLoading(false);
        }, delay);
      } else {
        setTerminalMessage('Failed to start terminal. Please try again.');
        setTerminalLoading(false);
        setTimeout(() => setTerminalMessage(''), 3000);
      }
    } catch (error) {
      console.error('Failed to open advanced terminal:', error);
      setTerminalMessage('Error: Could not connect to server.');
      setTerminalLoading(false);
      setTimeout(() => setTerminalMessage(''), 3000);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center space-x-2">
          <Zap className="w-8 h-8 text-yellow-500" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Quick Actions
          </h1>
        </div>
        <p className="text-gray-600 dark:text-gray-300">
          One-click prompt optimization for common development tasks
        </p>
      </div>

      {/* Advanced Terminal Button */}
      <div className="flex justify-center">
        <motion.button
          onClick={openAdvancedTerminal}
          disabled={terminalLoading}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3"
        >
          <Terminal className="w-5 h-5" />
          <span className="font-medium">
            {terminalLoading ? 'Starting Terminal...' : 'Open Advanced Terminal'}
          </span>
          {!terminalLoading && <ExternalLink className="w-4 h-4" />}
        </motion.button>
      </div>

      {/* Terminal Status Message */}
      <AnimatePresence>
        {terminalMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="text-center"
          >
            <div className="inline-block px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-lg">
              <div className="flex items-center space-x-2">
                {terminalLoading && (
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                )}
                <span className="text-sm font-medium">{terminalMessage}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Panel - Action Selection */}
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
              <Target className="w-5 h-5 text-blue-500" />
              <span>Choose Your Task</span>
            </h2>
            
            <div className="grid gap-3">
              {actions.map((action) => {
                const IconComponent = actionIcons[action.name] || Code;
                const isSelected = selectedAction?.name === action.name;
                
                return (
                  <motion.div
                    key={action.name}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <button
                      onClick={() => setSelectedAction(action)}
                      className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <IconComponent className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} />
                        <div>
                          <h3 className={`font-medium ${isSelected ? 'text-blue-900 dark:text-blue-100' : ''}`}>
                            {action.name}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            {action.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Selected Action Details */}
          {selectedAction && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg"
            >
              <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                Optimization Settings
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Target Reduction:</span>
                  <span className="font-medium">{Math.round((1 - selectedAction.reductionRatio) * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Protected Keywords:</span>
                  <span className="font-medium">{selectedAction.mustKeep.length}</span>
                </div>
                <div className="text-xs text-gray-500 mt-2">
                  <strong>Protected:</strong> {selectedAction.mustKeep.join(', ')}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Right Panel - Input & Results */}
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              <span>Your Prompt</span>
            </h2>
            
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={selectedAction ? `Enter your ${selectedAction.name.toLowerCase()} prompt...` : 'Select an action first...'}
              className="w-full h-40 p-4 border rounded-lg bg-white dark:bg-gray-800 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={!selectedAction}
            />
            
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-500">
                {prompt.trim() ? `${prompt.trim().split(' ').length} words` : '0 words'}
              </div>
              
              <div className="space-x-3">
                <button
                  onClick={resetForm}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Reset
                </button>
                <button
                  onClick={applyQuickAction}
                  disabled={!selectedAction || !prompt.trim() || loading}
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Optimizing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4" />
                      <span>Optimize</span>
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {/* Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                    <div className="flex items-center space-x-2">
                      <TrendingDown className="w-5 h-5 text-green-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">Reduction</span>
                    </div>
                    <p className={`text-2xl font-bold ${getReductionColor(result.stats.reductionPercent)}`}>
                      {result.stats.reductionPercent}%
                    </p>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-blue-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">Tokens</span>
                    </div>
                    <p className="text-2xl font-bold text-blue-600">
                      {result.stats.reducedTokens}
                    </p>
                    <p className="text-xs text-gray-500">
                      from {result.stats.originalTokens}
                    </p>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-5 h-5 text-green-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">Protected</span>
                    </div>
                    <p className="text-2xl font-bold text-green-600">
                      {result.stats.keywordsPreserved.length}
                    </p>
                    <p className="text-xs text-gray-500">
                      of {result.keywordGuards.length}
                    </p>
                  </div>
                </div>

                {/* Optimized Prompt */}
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-medium text-gray-900 dark:text-gray-100">
                      Optimized Prompt
                    </h3>
                    <button
                      onClick={() => copyToClipboard(result.optimizedPrompt)}
                      className="flex items-center space-x-2 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span className="text-sm">{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="bg-white dark:bg-gray-900 p-4 rounded border font-mono text-sm max-h-40 overflow-y-auto">
                    {result.optimizedPrompt}
                  </div>
                </div>

                {/* Keywords Status */}
                {result.stats.keywordsMissing.length > 0 && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                    <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                      Missing Keywords
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {result.stats.keywordsMissing.map((keyword, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200 rounded text-sm"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-2">
                      Consider adjusting the reduction ratio to preserve these keywords.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default QuickActionsPanel;