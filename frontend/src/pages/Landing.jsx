import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Bot, 
  Terminal, 
  Zap, 
  Users, 
  TrendingUp, 
  Sparkles,
  ArrowRight,
  Check
} from 'lucide-react'

export default function Landing() {
  const features = [
    {
      icon: Bot,
      title: 'Multiple AI Agents',
      description: 'Dev, Docs, Debug, and Terminal agents - all free'
    },
    {
      icon: Terminal,
      title: 'Natural Language Terminal',
      description: 'Convert plain English to shell commands instantly'
    },
    {
      icon: Zap,
      title: 'Token Optimization',
      description: 'Aggressive prompt compression saves tokens automatically'
    },
    {
      icon: Users,
      title: 'Collaborative Sessions',
      description: 'Work together with shared agent sessions'
    },
    {
      icon: TrendingUp,
      title: 'Agent Timeline',
      description: 'Visual history of all agent decisions and actions'
    },
    {
      icon: Sparkles,
      title: 'Workflow Recipes',
      description: 'One-click templates for common development tasks'
    }
  ]

  const plans = [
    {
      name: 'Free',
      price: '$0',
      description: 'Perfect for students and indie hackers',
      features: [
        '50K tokens/day',
        'All agent types',
        'Natural language terminal',
        'Token optimization',
        'Workflow recipes',
        'Community support'
      ]
    },
    {
      name: 'Premium',
      price: '$9',
      description: 'For power users and teams',
      features: [
        '500K tokens/day',
        'Priority queue',
        'Private GPU access',
        'Advanced analytics',
        'Custom recipes',
        'Priority support'
      ],
      highlighted: true
    }
  ]

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-900/80 backdrop-blur-xl border-b border-dark-700">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-purple-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VI</span>
            </div>
            <span className="text-xl font-bold gradient-text">VANDAL AI</span>
          </div>
          
          <div className="flex items-center gap-4">
            <Link to="/login" className="btn-ghost">
              Login
            </Link>
            <Link to="/register" className="btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="container mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              Build with Power of Code
              <br />
              <span className="gradient-text">Without Writing Any</span>
            </h1>
            
            <p className="text-xl text-dark-300 mb-8 max-w-2xl mx-auto">
              Vandal AI combines multiple AI agents, natural language terminal, 
              and aggressive token optimization into one beautiful platform.
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <Link to="/register" className="btn-primary text-lg px-8 py-3">
                Start Building Free
               
              </Link>
              <button className="btn-secondary text-lg px-8 py-3">
                Watch tutorial
              </button>
            </div>

            {/* Stats */}
            <div className="mt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto">
              <div>
                <div className="text-3xl font-bold text-primary-400">50K+</div>
                <div className="text-sm text-dark-400">Free tokens/day</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary-400">100+</div>
                <div className="text-sm text-dark-400">AI agents</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary-400">100%</div>
                <div className="text-sm text-dark-400">Free core features</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-dark-900/50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Built for Developers</h2>
            <p className="text-xl text-dark-300">
              Everything you need to build with AI, optimized for free users
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card hover:border-primary-700"
              >
                <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-dark-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Simple Pricing</h2>
            <p className="text-xl text-dark-300">
              Start free, upgrade when you need more power
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {plans.map((plan) => (
              <motion.div
                key={plan.name}
                whileHover={{ scale: 1.02 }}
                className={`card ${plan.highlighted ? 'border-primary-500 shadow-2xl shadow-primary-900/50' : ''}`}
              >
                {plan.highlighted && (
                  <div className="absolute top-0 right-0 bg-primary-600 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg rounded-tr-lg">
                    Popular
                  </div>
                )}
                
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <div className="text-4xl font-bold gradient-text mb-2">
                    {plan.price}
                    <span className="text-lg text-dark-400">/month</span>
                  </div>
                  <p className="text-dark-400">{plan.description}</p>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
                      <span className="text-dark-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  to="/register"
                  className={`w-full ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`}
                >
                  Get Started
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary-600 to-purple-600">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">
            Ready to Build with AI?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join developers building amazing things with Vandal AI
          </p>
          <Link to="/register" className="btn bg-white text-primary-600 hover:bg-gray-100 text-lg px-8 py-3">
            Start Free Today
            <ArrowRight className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-dark-700">
        <div className="container mx-auto text-center text-dark-400">
          <p>© 2024 Vandal AI. Made with ❤️ for developers.</p>
        </div>
      </footer>
    </div>
  )
}
