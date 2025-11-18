import { useState, useEffect } from 'react'
import { Save, FileText, Maximize2, Minimize2 } from 'lucide-react'
import { useWorkspaceStore } from '../../store/workspaceStore'
import toast from 'react-hot-toast'

export default function CodeEditor({ workspace, file }) {
  const [content, setContent] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const { addOrUpdateFile } = useWorkspaceStore()

  useEffect(() => {
    if (file) {
      setContent(file.content || '')
    } else {
      setContent('')
    }
  }, [file])

  const handleSave = async () => {
    if (!file) return
    
    setIsSaving(true)
    const result = await addOrUpdateFile(workspace._id, file.path, content)
    setIsSaving(false)
    
    if (result.success) {
      toast.success('File saved')
    } else {
      toast.error('Failed to save file')
    }
  }

  // Auto-save on Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [content, file])

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full bg-dark-900/30">
        <div className="text-center text-dark-500">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium mb-2">No file selected</p>
          <p className="text-sm">Select a file from the explorer to start editing</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex flex-col bg-dark-950 border border-dark-700 rounded-lg overflow-hidden ${isFullscreen ? 'fixed inset-4 z-50' : 'h-full'}`}>
      {/* Editor header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-dark-700 bg-dark-900/50">
        <div className="flex items-center gap-3">
          <FileText className="w-4 h-4 text-primary-400" />
          <div>
            <span className="text-sm font-medium text-white">{file.path}</span>
            <span className="ml-2 text-xs text-dark-400">
              {file.language} • {file.size || 0} bytes
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 hover:bg-dark-700 rounded transition-colors"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="btn-primary text-sm px-4"
          >
            <Save className="w-3 h-3 mr-2" />
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden relative">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full h-full p-4 bg-dark-950 text-green-400 font-mono text-sm resize-none focus:outline-none scrollbar-thin"
          placeholder="// Start coding..."
          spellCheck={false}
          style={{
            lineHeight: '1.6',
            tabSize: 2
          }}
        />
        
        {/* Line numbers hint */}
        <div className="absolute bottom-2 right-2 text-xs text-dark-600 bg-dark-900/80 px-2 py-1 rounded">
          Lines: {content.split('\n').length} | Chars: {content.length}
        </div>
      </div>
      
      {/* Footer hint */}
      <div className="px-4 py-2 border-t border-dark-700 bg-dark-900/50 text-xs text-dark-500">
        <span>Press Ctrl+S to save</span>
        <span className="mx-2">•</span>
        <span>Tab for indentation</span>
      </div>
    </div>
  )
}
