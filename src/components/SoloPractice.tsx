import { motion } from 'framer-motion'

const features = [
  {
    title: 'Custom timer',
    description: 'Set your own duration with interval bells. From 3 minutes to 3 hours — however long you need.',
    icon: '⏱',
  },
  {
    title: '300 guided categories',
    description: 'Sleep, anxiety, focus, compassion — find the exact practice for what you need right now.',
    icon: '◎',
  },
  {
    title: '1000+ sounds',
    description: 'Rain, Tibetan bowls, forest ambience, white noise — layer sounds to build your perfect environment.',
    icon: '♫',
  },
  {
    title: 'Personal analytics',
    description: 'Track your streak, most-used categories, and best time-of-day patterns. See your practice evolve.',
    icon: '◈',
  },
  {
    title: 'Adaptive sessions',
    description: 'Rate how each session felt. The app learns and recommends what works for you.',
    icon: '↻',
  },
  {
    title: 'Offline mode',
    description: 'Download sounds and practice offline. Timer works without connection — wherever you are.',
    icon: '◉',
  },
]

export function SoloPractice() {
  return (
    <section className="relative py-32 md:py-48 px-6 reveal-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.p className="reveal-child font-mono text-xs text-seaglass/60 tracking-widest uppercase mb-4">
            Solo practice
          </motion.p>
          <motion.h2 className="reveal-child section-heading mb-6">
            Your practice,<br />your pace.
          </motion.h2>
          <motion.p className="reveal-child section-subheading mx-auto">
            Everything you need for a deeply personal meditation journey. No noise, no pressure — just you and the moment.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="reveal-child card p-8 group hover:border-seaglass/20 transition-all duration-300"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.6, delay: i * 0.08 }}
            >
              <div className="text-2xl mb-4 opacity-60 group-hover:opacity-100 transition-opacity">
                {feature.icon}
              </div>
              <h3 className="font-display text-xl text-mist mb-3">{feature.title}</h3>
              <p className="font-body text-sm text-mist/50 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
