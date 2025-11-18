import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { 
  LayoutDashboard, 
  FolderOpen, 
  Bot, 
  Terminal, 
  Zap, 
  BookOpen,
  Settings,
  Plus
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useWorkspaceStore } from '../../store/workspaceStore'
import { useEffect } from 'react'

export default function Sidebar({ isOpen }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { workspaces, fetchWorkspaces } = useWorkspaceStore()

  useEffect(() => {
    fetchWorkspaces()
  }, [])

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ]

  const isActive = (path) => location.pathname === path

  if (!isOpen) return null

  return (
    <motion.aside
      initial={{ x: -264 }}
      animate={{ x: 0 }}
      exit={{ x: -264 }}
      className="fixed left-0 top-16 bottom-0 w-64 bg-dark-900 border-r border-dark-700 overflow-y-auto scrollbar-thin"
    >
      <div className="p-4 space-y-6">
        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                isActive(item.path)
                  ? 'bg-primary-600/20 text-primary-400'
                  : 'hover:bg-dark-800 text-dark-300'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Workspaces */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-dark-400 uppercase tracking-wider">
              Workspaces
            </h3>
            <button className="p-1 hover:bg-dark-800 rounded transition-colors">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-1">
            {workspaces.slice(0, 5).map((workspace) => (
              <Link
                key={workspace._id}
                to={`/workspace/${workspace._id}`}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  location.pathname === `/workspace/${workspace._id}`
                    ? 'bg-primary-600/20 text-primary-400'
                    : 'hover:bg-dark-800 text-dark-300'
                }`}
              >
                <FolderOpen className="w-4 h-4" />
                <span className="text-sm truncate">{workspace.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h3 className="text-sm font-semibold text-dark-400 uppercase tracking-wider mb-3">
            Quick Actions
          </h3>
          
          
          <div className="space-y-1">
            <button 
              onClick={() => navigate('/dashboard')}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-800 text-dark-300 transition-colors"
            >
              <Bot className="w-4 h-4" />
              <span className="text-sm">Run Agent</span>
            </button>
            
            <button 
              onClick={async () => {
                try {
                  const response = await fetch('/api/terminal/open-advanced', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                  });
                  
                  const data = await response.json();
                  
                  if (data.success && data.url) {
                    // Open the advanced terminal in a new window
                    window.open(data.url, '_blank', 'noopener,noreferrer');
                  }
                } catch (error) {
                  console.error('Failed to open advanced terminal:', error);
                }
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-800 text-dark-300 transition-colors"
            >
              <Terminal className="w-4 h-4" />
              <span className="text-sm">Advanced Terminal</span>
            </button>
            
            <button
              onClick={async () => {
                try {
                  // Start the prompt optimizer servers
                  const response = await fetch('/api/terminal/start-promptmin', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                  });
                  
                  const data = await response.json();
                  
                  if (data.success && data.url) {
                    window.open(data.url, '_blank', 'noopener,noreferrer');
                  } else {
                    // Fallback to direct URL if API doesn't exist yet
                    window.open('http://localhost:5174', '_blank', 'noopener,noreferrer');
                  }
                } catch (error) {
                  console.error('Failed to start prompt optimizer:', error);
                  // Fallback to direct URL
                  window.open('http://localhost:5174', '_blank', 'noopener,noreferrer');
                }
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-800 text-dark-300 transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span className="text-sm">Optimize Prompt</span>
            </button>
            
            <button
              onClick={async () => {
                try {
                  // Start the recommendations servers
                  const response = await fetch('/api/terminal/start-recommendations', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                  });
                  
                  const data = await response.json();
                  
                  if (data.success && data.url) {
                    window.open(data.url, '_blank', 'noopener,noreferrer');
                  } else {
                    // Fallback to direct URL if API doesn't exist yet
                    window.open('http://localhost:5175', '_blank', 'noopener,noreferrer');
                  }
                } catch (error) {
                  console.error('Failed to start recommendations:', error);
                  // Fallback to direct URL
                  window.open('http://localhost:5175', '_blank', 'noopener,noreferrer');
                }
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-800 text-dark-300 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span className="text-sm">View Recommendations</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-dark-700">
          <div className="px-3 py-2 text-xs text-dark-500">
            <p>Free Tier</p>
            <p className="mt-1">Made with ❤️ for developers</p>
          </div>
        </div>
      </div>
    </motion.aside>
  )
}
