import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bot, Terminal as TerminalIcon } from 'lucide-react'
import { useWorkspaceStore } from '../store/workspaceStore'
import AgentPanel from '../components/agents/AgentPanel'
import TerminalPanel from '../components/terminal/TerminalPanel'
import FileExplorer from '../components/workspace/FileExplorer'
import CodeEditor from '../components/workspace/CodeEditor'
import WorkspaceStats from '../components/workspace/WorkspaceStats'

export default function Workspace() {
  const { id } = useParams()
  const { currentWorkspace, fetchWorkspace } = useWorkspaceStore()
  const [activePanel, setActivePanel] = useState('agent') // 'agent' | 'terminal' | 'optimizer'
  const [selectedFile, setSelectedFile] = useState(null)

  useEffect(() => {
    if (id) {
      fetchWorkspace(id)
    }
  }, [id])

  if (!currentWorkspace) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-dark-400">Loading workspace...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-7rem)] flex gap-4 overflow-hidden">
      {/* Left: File Explorer */}
      <div className="w-64 flex-shrink-0 overflow-hidden">
        <FileExplorer
          workspace={currentWorkspace}
          selectedFile={selectedFile}
          onSelectFile={setSelectedFile}
        />
      </div>

      {/* Center: Editor */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Workspace Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 mb-4 flex-shrink-0"
        >
          <div className="card">
            <div>
              <h2 className="text-xl font-bold gradient-text">{currentWorkspace.name}</h2>
              <p className="text-sm text-dark-400 mt-1">
                {currentWorkspace.description || 'No description provided'}
              </p>
            </div>
          </div>
          
          <WorkspaceStats workspace={currentWorkspace} />
        </motion.div>
        
        {/* Editor Area */}
        <div className="flex-1 overflow-hidden">
          <CodeEditor
            workspace={currentWorkspace}
            file={selectedFile}
          />
        </div>
      </div>

      {/* Right: Agent/Terminal Panel */}
      <div className="w-96 flex-shrink-0 flex flex-col overflow-hidden">
        {/* Panel Tabs */}
        <div className="flex gap-2 mb-4 flex-shrink-0">
          <button
            onClick={() => setActivePanel('agent')}
            className={`flex-1 btn transition-all ${
              activePanel === 'agent' ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            <Bot className="w-4 h-4 mr-2" />
            AI Agent
          </button>
          <button
            onClick={() => setActivePanel('terminal')}
            className={`flex-1 btn transition-all ${
              activePanel === 'terminal' ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            <TerminalIcon className="w-4 h-4 mr-2" />
            Terminal
          </button>
        </div>

        {/* Panel Content */}
        <div className="flex-1 overflow-hidden min-h-0">
          {activePanel === 'agent' && (
            <AgentPanel workspace={currentWorkspace} />
          )}
          {activePanel === 'terminal' && (
            <TerminalPanel workspace={currentWorkspace} />
          )}
        </div>
      </div>
    </div>
  )
}
