import { create } from 'zustand'
import api from '../utils/api'

export const useWorkspaceStore = create((set, get) => ({
  workspaces: [],
  currentWorkspace: null,
  isLoading: false,
  error: null,

  // Fetch all workspaces
  fetchWorkspaces: async () => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.get('/workspaces')
      set({ workspaces: response.data.workspaces, isLoading: false })
    } catch (error) {
      set({ error: error.response?.data?.error, isLoading: false })
    }
  },

  // Fetch single workspace
  fetchWorkspace: async (id) => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.get(`/workspaces/${id}`)
      set({ currentWorkspace: response.data.workspace, isLoading: false })
      return response.data.workspace
    } catch (error) {
      set({ error: error.response?.data?.error, isLoading: false })
      return null
    }
  },

  // Create workspace
  createWorkspace: async (name, description, tags) => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.post('/workspaces', { name, description, tags })
      set((state) => ({
        workspaces: [response.data.workspace, ...state.workspaces],
        isLoading: false
      }))
      return { success: true, workspace: response.data.workspace }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to create workspace'
      set({ error: errorMessage, isLoading: false })
      return { success: false, error: errorMessage }
    }
  },

  // Update workspace
  updateWorkspace: async (id, updates) => {
    try {
      const response = await api.put(`/workspaces/${id}`, updates)
      set((state) => ({
        workspaces: state.workspaces.map((w) =>
          w._id === id ? response.data.workspace : w
        ),
        currentWorkspace: state.currentWorkspace?._id === id 
          ? response.data.workspace 
          : state.currentWorkspace
      }))
      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.error }
    }
  },

  // Delete workspace
  deleteWorkspace: async (id) => {
    try {
      await api.delete(`/workspaces/${id}`)
      set((state) => ({
        workspaces: state.workspaces.filter((w) => w._id !== id),
        currentWorkspace: state.currentWorkspace?._id === id ? null : state.currentWorkspace
      }))
      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.error }
    }
  },

  // Add/update file
  addOrUpdateFile: async (workspaceId, path, content) => {
    try {
      const response = await api.post(`/workspaces/${workspaceId}/files`, { path, content })
      
      // Update current workspace if it's the active one
      if (get().currentWorkspace?._id === workspaceId) {
        await get().fetchWorkspace(workspaceId)
      }
      
      return { success: true, file: response.data.file }
    } catch (error) {
      return { success: false, error: error.response?.data?.error }
    }
  },

  // Delete file
  deleteFile: async (workspaceId, path) => {
    try {
      await api.delete(`/workspaces/${workspaceId}/files`, { data: { path } })
      
      // Update current workspace if it's the active one
      if (get().currentWorkspace?._id === workspaceId) {
        await get().fetchWorkspace(workspaceId)
      }
      
      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.error }
    }
  },

  // Clear current workspace
  clearCurrentWorkspace: () => set({ currentWorkspace: null }),

  // Clear error
  clearError: () => set({ error: null })
}))
