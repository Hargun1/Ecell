import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink, Sparkles } from 'lucide-react'
import api from '../../utils/api'

export default function AdCard() {
  const [ads, setAds] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    fetchAds()
  }, [])

  const fetchAds = async () => {
    try {
      const response = await api.get('/ads/active?limit=3')
      const campaigns = response.data?.campaigns || []
      if (campaigns.length === 0) {
        // Fallback mock ads if DB is empty or not seeded
        setAds([
          {
            id: 'mock-1',
            title: 'Try DeepSeek Coder (Local)',
            description: 'Fast, free, and local coding assistant using Ollama.',
            modelProviderName: 'Ollama',
            link: 'https://ollama.com',
          },
          {
            id: 'mock-2',
            title: 'Build with Groq Llama 3.1',
            description: 'Ultra-low latency LLM inference. Get started in minutes.',
            modelProviderName: 'Groq',
            link: 'https://groq.com',
          },
          {
            id: 'mock-3',
            title: 'Qwen Coder by Alibaba',
            description: 'Great coding performance with cost efficiency.',
            modelProviderName: 'Qwen',
            link: 'https://modelscope.cn/models',
          },
        ])
      } else {
        setAds(campaigns)
      }
    } catch (error) {
      console.error('Failed to fetch ads:', error)
      // Fallback ads on error as well
      setAds([
        {
          id: 'mock-1',
          title: 'Try DeepSeek Coder (Local)',
          description: 'Fast, free, and local coding assistant using Ollama.',
          modelProviderName: 'Ollama',
          link: 'https://ollama.com',
        },
        {
          id: 'mock-2',
          title: 'Build with Groq Llama 3.1',
          description: 'Ultra-low latency LLM inference. Get started in minutes.',
          modelProviderName: 'Groq',
          link: 'https://groq.com',
        },
        {
          id: 'mock-3',
          title: 'Qwen Coder by Alibaba',
          description: 'Great coding performance with cost efficiency.',
          modelProviderName: 'Qwen',
          link: 'https://modelscope.cn/models',
        },
      ])
    }
  }

  const handleClick = async (ad) => {
    try {
      await api.post(`/ads/${ad.id}/click`)
      window.open(ad.link, '_blank')
    } catch (error) {
      console.error('Failed to track click:', error)
    }
  }

  const handleImpression = async (ad) => {
    try {
      await api.post(`/ads/${ad.id}/impression`)
    } catch (error) {
      console.error('Failed to track impression:', error)
    }
  }

  useEffect(() => {
    if (ads.length > 0) {
      handleImpression(ads[currentIndex])
      
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % ads.length)
      }, 10000) // Rotate every 10 seconds
      
      return () => clearInterval(interval)
    }
  }, [ads, currentIndex])

  if (ads.length === 0) return null

  const currentAd = ads[currentIndex]

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-yellow-400" />
        <h3 className="text-sm font-semibold text-dark-400">SPONSORED</h3>
      </div>

      <motion.div
        key={currentAd.id}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="card cursor-pointer hover:border-primary-700 transition-all"
        onClick={() => handleClick(currentAd)}
      >
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">
              {currentAd.modelProviderName.substring(0, 2).toUpperCase()}
            </span>
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm mb-1">{currentAd.title}</h4>
            <p className="text-xs text-dark-400 line-clamp-2">
              {currentAd.description}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-primary-400 font-medium">
                {currentAd.modelProviderName}
              </span>
              <ExternalLink className="w-3 h-3 text-dark-500" />
            </div>
          </div>
        </div>

        {/* Indicator dots */}
        {ads.length > 1 && (
          <div className="flex gap-1 justify-center mt-4">
            {ads.map((_, index) => (
              <div
                key={index}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  index === currentIndex ? 'bg-primary-400 w-4' : 'bg-dark-600'
                }`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
