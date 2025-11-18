import { useState } from 'react'
import { FileText, FolderOpen, Plus, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useWorkspaceStore } from '../../store/workspaceStore'
import toast from 'react-hot-toast'

export default function FileExplorer({ workspace, selectedFile, onSelectFile }) {
  const { addOrUpdateFile, deleteFile } = useWorkspaceStore()
  const [showAddFile, setShowAddFile] = useState(false)
  const [newFileName, setNewFileName] = useState('')

  const handleAddFile = async () => {
    if (!newFileName.trim()) return
    
    const result = await addOrUpdateFile(workspace._id, newFileName, '')
    
    if (result.success) {
      toast.success('File created')
      setNewFileName('')
      setShowAddFile(false)
      onSelectFile(result.file)
    } else {
      toast.error('Failed to create file')
    }
  }

  const handleDeleteFile = async (filePath) => {
    if (!confirm('Delete this file?')) return
    
    const result = await deleteFile(workspace._id, filePath)
    
    if (result.success) {
      toast.success('File deleted')
      if (selectedFile?.path === filePath) {
        onSelectFile(null)
      }
    } else {
      toast.error('Failed to delete file')
    }
  }

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-dark-700 flex-shrink-0">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-primary-400" />
          <h3 className="font-semibold">Files</h3>
          <span className="text-xs text-dark-500">
            ({workspace.files?.length || 0})
          </span>
        </div>
        <button
          onClick={() => setShowAddFile(true)}
          className="p-1.5 hover:bg-dark-800 rounded-lg transition-colors text-primary-400"
          title="Add new file"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin min-h-0">
        {showAddFile && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="p-2 bg-dark-800 rounded-lg"
          >
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddFile()}
              placeholder="filename.js"
              className="input text-sm mb-2"
              autoFocus
            />
            <div className="flex gap-2">
              <button onClick={handleAddFile} className="btn-primary text-xs py-1 px-2">
                Create
              </button>
              <button onClick={() => setShowAddFile(false)} className="btn-ghost text-xs py-1 px-2">
                Cancel
              </button>
            </div>
          </motion.div>
        )}

        {workspace.files?.length === 0 ? (
          <div className="text-center py-8 text-dark-500 text-sm">
            No files yet. Click + to add one.
          </div>
        ) : (
          workspace.files?.map((file) => (
            <div
              key={file.path}
              className={`group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                selectedFile?.path === file.path
                  ? 'bg-primary-600/20 text-primary-400'
                  : 'hover:bg-dark-800'
              }`}
              onClick={() => onSelectFile(file)}
            >
              <FileText className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-sm truncate">{file.path}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteFile(file.path)
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-dark-700 rounded transition-all"
              >
                <Trash2 className="w-3 h-3 text-red-400" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
