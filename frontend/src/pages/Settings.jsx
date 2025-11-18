import { useState } from 'react'
import { motion } from 'framer-motion'
import { Save, User, Zap, Bell, Shield } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user, updatePreferences } = useAuthStore()
  const [theme, setTheme] = useState(user?.preferences?.theme || 'dark')
  const [autoOptimize, setAutoOptimize] = useState(user?.preferences?.autoOptimize ?? true)
  const [terminalSafeMode, setTerminalSafeMode] = useState(user?.preferences?.terminalSafeMode ?? true)
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    setIsSaving(true)
    
    const result = await updatePreferences({
      theme,
      autoOptimize,
      terminalSafeMode
    })
    
    setIsSaving(false)
    
    if (result.success) {
      toast.success('Settings saved successfully')
    } else {
      toast.error('Failed to save settings')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-dark-400">
          Manage your account and preferences
        </p>
      </div>

      {/* Profile Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center">
            <User className="w-5 h-5 text-primary-400" />
          </div>
          <h2 className="text-xl font-semibold">Profile</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Name</label>
            <input
              type="text"
              value={user?.name || ''}
              disabled
              className="input opacity-60 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="input opacity-60 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Account Type</label>
            <div className="flex items-center gap-2">
              <span className="badge badge-primary">{user?.role || 'user'}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Appearance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-600/20 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-purple-400" />
          </div>
          <h2 className="text-xl font-semibold">Appearance</h2>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Theme</label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="input"
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
          <p className="text-xs text-dark-500 mt-2">
            Choose your preferred color scheme
          </p>
        </div>
      </motion.div>

      {/* AI Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-green-600/20 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-green-400" />
          </div>
          <h2 className="text-xl font-semibold">AI & Optimization</h2>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-medium">Auto-optimize prompts</h3>
              <p className="text-sm text-dark-400 mt-1">
                Automatically compress prompts to save tokens
              </p>
            </div>
            <button
              onClick={() => setAutoOptimize(!autoOptimize)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                autoOptimize ? 'bg-primary-600' : 'bg-dark-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  autoOptimize ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-medium">Terminal safe mode</h3>
              <p className="text-sm text-dark-400 mt-1">
                Require confirmation before executing commands
              </p>
            </div>
            <button
              onClick={() => setTerminalSafeMode(!terminalSafeMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                terminalSafeMode ? 'bg-primary-600' : 'bg-dark-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  terminalSafeMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Token Usage */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-yellow-600/20 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-yellow-400" />
          </div>
          <h2 className="text-xl font-semibold">Token Usage</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-dark-400 mb-1">Daily Budget</p>
            <p className="text-2xl font-bold">{user?.tokenBudget?.daily?.toLocaleString() || 0}</p>
          </div>
          <div>
            <p className="text-sm text-dark-400 mb-1">Used Today</p>
            <p className="text-2xl font-bold text-primary-400">
              {user?.tokenBudget?.used?.toLocaleString() || 0}
            </p>
          </div>
          <div>
            <p className="text-sm text-dark-400 mb-1">Total Saved</p>
            <p className="text-2xl font-bold text-green-400">
              {user?.stats?.totalTokensSaved?.toLocaleString() || 0}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="btn-primary"
        >
          {isSaving ? (
            'Saving...'
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  )
}
