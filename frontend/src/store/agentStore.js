import { create } from 'zustand'
import api from '../utils/api'

export const useAgentStore = create((set, get) => ({
  agentRuns: [],
  currentRun: null,
  recipes: [],
  isLoading: false,
  error: null,

  // Execute agent
  executeAgent: async (workspaceId, agentType, prompt, options = {}) => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.post('/agents/run', {
        workspaceId,
        agentType,
        prompt,
        ...options
      })
      
      set((state) => ({
        agentRuns: [response.data.agentRun, ...state.agentRuns],
        currentRun: response.data.agentRun,
        isLoading: false
      }))
      
      return { success: true, ...response.data }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Agent execution failed'
      set({ error: errorMessage, isLoading: false })
      return { success: false, error: errorMessage }
    }
  },

  // Execute recipe
  executeRecipe: async (workspaceId, recipeName, recipeParams = {}) => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.post('/agents/recipes', {
        workspaceId,
        recipeName,
        recipeParams
      })
      
      set((state) => ({
        agentRuns: [response.data.agentRun, ...state.agentRuns],
        currentRun: response.data.agentRun,
        isLoading: false
      }))
      
      return { success: true, ...response.data }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Recipe execution failed'
      set({ error: errorMessage, isLoading: false })
      return { success: false, error: errorMessage }
    }
  },

  // Fetch agent runs
  fetchAgentRuns: async (workspaceId = null) => {
    set({ isLoading: true, error: null })
    try {
      const params = workspaceId ? { workspaceId } : {}
      const response = await api.get('/agents/runs', { params })
      set({ agentRuns: response.data.runs, isLoading: false })
    } catch (error) {
      set({ error: error.response?.data?.error, isLoading: false })
    }
  },

  // Fetch single run
  fetchAgentRun: async (runId) => {
    try {
      const response = await api.get(`/agents/runs/${runId}`)
      set({ currentRun: response.data.agentRun })
      return response.data.agentRun
    } catch (error) {
      return null
    }
  },

  // Fetch recipes
  fetchRecipes: async () => {
    try {
      const response = await api.get('/agents/recipes')
      set({ recipes: response.data.recipes })
    } catch (error) {
      console.error('Failed to fetch recipes:', error)
    }
  },

  // Fetch timeline
  fetchTimeline: async (workspaceId) => {
    try {
      const response = await api.get(`/agents/timeline/${workspaceId}`)
      return response.data.timeline
    } catch (error) {
      return []
    }
  },

  // Clear error
  clearError: () => set({ error: null })
}))
