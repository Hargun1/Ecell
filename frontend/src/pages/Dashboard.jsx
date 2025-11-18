import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, FolderOpen, Bot, Zap, TrendingUp, Clock } from 'lucide-react'
import { useWorkspaceStore } from '../store/workspaceStore'
import { useAgentStore } from '../store/agentStore'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import CreateWorkspaceModal from '../components/workspace/CreateWorkspaceModal'
import AdCard from '../components/ads/AdCard'

export default function Dashboard() {
  const { user } = useAuthStore()
  const { workspaces, fetchWorkspaces, isLoading } = useWorkspaceStore()
  const { agentRuns, fetchAgentRuns, recipes, fetchRecipes } = useAgentStore()
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchWorkspaces()
    fetchAgentRuns()
    fetchRecipes()
  }, [])

  const tokenUsagePercent = user?.tokenBudget 
    ? (user.tokenBudget.used / user.tokenBudget.daily) * 100
    : 0

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.name}! 👋
        </h1>
        <p className="text-dark-400">
          Here's what's happening with your AI agents today
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center">
              <FolderOpen className="w-6 h-6 text-primary-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold">{workspaces.length}</h3>
          <p className="text-sm text-dark-400">Workspaces</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center">
              <Bot className="w-6 h-6 text-green-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold">{user?.stats?.agentRunsCompleted || 0}</h3>
          <p className="text-sm text-dark-400">Agent Runs</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-yellow-600/20 rounded-lg flex items-center justify-center">
              <Zap className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold">
            {user?.stats?.totalTokensSaved?.toLocaleString() || 0}
          </h3>
          <p className="text-sm text-dark-400">Tokens Saved</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold">
            {((user?.stats?.totalTokensSaved / (user?.stats?.totalTokensUsed || 1)) * 100).toFixed(1)}%
          </h3>
          <p className="text-sm text-dark-400">Efficiency</p>
        </motion.div>
      </div>

      {/* Token Budget */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">Daily Token Budget</h3>
            <p className="text-sm text-dark-400">
              {user?.tokenBudget?.daily - user?.tokenBudget?.used || 0} / {user?.tokenBudget?.daily || 0} remaining
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-400">
              {(100 - tokenUsagePercent).toFixed(0)}%
            </p>
            <p className="text-xs text-dark-400">available</p>
          </div>
        </div>
        
        <div className="w-full bg-dark-800 rounded-full h-3 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${tokenUsagePercent}%` }}
            transition={{ duration: 1, delay: 0.6 }}
            className={`h-full rounded-full ${
              tokenUsagePercent > 80 ? 'bg-red-500' : 
              tokenUsagePercent > 60 ? 'bg-yellow-500' : 
              'bg-green-500'
            }`}
          />
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Workspaces */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Your Workspaces</h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Workspace
            </button>
          </div>

          {isLoading ? (
            <div className="grid gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card skeleton h-32" />
              ))}
            </div>
          ) : workspaces.length === 0 ? (
            <div className="card text-center py-12">
              <FolderOpen className="w-16 h-16 text-dark-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No workspaces yet</h3>
              <p className="text-dark-400 mb-6">
                Create your first workspace to start building with AI agents
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Workspace
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {workspaces.map((workspace) => (
                <Link
                  key={workspace._id}
                  to={`/workspace/${workspace._id}`}
                  className="card hover:border-primary-700 transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold group-hover:text-primary-400 transition-colors">
                        {workspace.name}
                      </h3>
                      <p className="text-sm text-dark-400 mt-1">
                        {workspace.description || 'No description'}
                      </p>
                      <div className="flex items-center gap-4 mt-3 text-xs text-dark-500">
                        <span>{workspace.files?.length || 0} files</span>
                        <span>{workspace.stats?.totalAgentRuns || 0} agent runs</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(workspace.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <FolderOpen className="w-8 h-8 text-dark-600 group-hover:text-primary-600 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* AI Model Ads */}
          <AdCard />

          {/* Recent Activity */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
            <div className="space-y-3">
              {agentRuns.slice(0, 5).map((run) => (
                <div key={run._id} className="card p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary-600/20 rounded-lg flex items-center justify-center">
                      <Bot className="w-4 h-4 text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {run.agentType} agent
                      </p>
                      <p className="text-xs text-dark-500">
                        {new Date(run.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <span className={`badge ${
                      run.status === 'completed' ? 'badge-success' :
                      run.status === 'failed' ? 'badge-danger' :
                      'badge-warning'
                    }`}>
                      {run.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Features */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Features</h3>
            <div className="space-y-2">
              <button
                onClick={() => {
                  // Trigger advanced terminal via backend
                  fetch('/api/terminal/open-advanced', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                  })
                    .then(res => res.json())
                    .then(data => {
                      if (data.success && data.url) {
                        const delay = data.alreadyRunning ? 500 : 3000
                        setTimeout(() => window.open(data.url, '_blank', 'width=1200,height=800'), delay)
                      } else {
                        toast.error('Failed to open Advanced Terminal')
                      }
                    })
                    .catch(() => toast.error('Could not reach server'))
                }}
                className="w-full card p-4 hover:border-primary-700 transition-colors text-left"
              >
                <p className="font-medium text-sm">Open Advanced Terminal</p>
                <p className="text-xs text-dark-500 mt-1">Start the advanced terminal in a new window</p>
              </button>

              <div className="h-px bg-dark-800" />

              <h4 className="text-sm font-semibold mb-2">Workflow Recipes</h4>
              {recipes.slice(0, 3).map((recipe) => (
                <button
                  key={recipe.id}
                  className="w-full card p-4 hover:border-primary-700 transition-colors text-left"
                >
                  <p className="font-medium text-sm">{recipe.name}</p>
                  <p className="text-xs text-dark-500 mt-1">{recipe.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Create Workspace Modal */}
      {showCreateModal && (
        <CreateWorkspaceModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  )
}
