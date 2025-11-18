import { FileText, Zap, Activity, Clock } from 'lucide-react'
import { motion } from 'framer-motion'

export default function WorkspaceStats({ workspace }) {
  const stats = [
    {
      icon: FileText,
      label: 'Files',
      value: workspace.files?.length || 0,
      color: 'text-blue-400'
    },
    {
      icon: Activity,
      label: 'Agent Runs',
      value: workspace.stats?.totalAgentRuns || 0,
      color: 'text-green-400'
    },
    {
      icon: Zap,
      label: 'Tokens Used',
      value: (workspace.stats?.totalTokensUsed || 0).toLocaleString(),
      color: 'text-yellow-400'
    },
    {
      icon: Clock,
      label: 'Last Modified',
      value: new Date(workspace.updatedAt).toLocaleDateString(),
      color: 'text-purple-400'
    }
  ]

  return (
    <div className="grid grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-dark-800/50 border border-dark-700 rounded-lg p-3 hover:border-dark-600 transition-colors"
        >
          <div className="flex items-center gap-2 mb-2">
            <stat.icon className={`w-4 h-4 ${stat.color}`} />
            <span className="text-xs text-dark-400">{stat.label}</span>
          </div>
          <div className="text-lg font-bold text-white">{stat.value}</div>
        </motion.div>
      ))}
    </div>
  )
}
