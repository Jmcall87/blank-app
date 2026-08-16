import { motion } from 'framer-motion'

export function MapSection() {
  return (
    <section id="practice" className="relative py-32 md:py-48 px-6 reveal-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.p className="reveal-child font-mono text-xs text-seaglass/60 tracking-widest uppercase mb-4">
            Global community
          </motion.p>
          <motion.h2 className="reveal-child section-heading mb-6">
            The world breathes<br />with you.
          </motion.h2>
          <motion.p className="reveal-child section-subheading mx-auto">
            See live sessions happening across time zones. From dawn in Tokyo to dusk in São Paulo, someone is meditating right now.
          </motion.p>
        </div>

        <motion.div
          className="reveal-child relative aspect-video w-full max-w-5xl mx-auto card overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-veil to-dusk opacity-80" />

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full border border-seaglass/30 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-seaglass">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </div>
              <p className="font-body text-mist/60 text-sm mb-2">Interactive map</p>
              <p className="font-mono text-xs text-seaglass/50">Live session data</p>
            </div>
          </div>

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <div className="flex gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-seaglass animate-pulse" />
              <span className="font-mono text-xs text-seaglass/70">LIVE</span>
            </div>
            <span className="font-mono text-xs text-mist/40">2,481 active now</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 max-w-4xl mx-auto">
          {[
            { label: 'Countries', value: '142' },
            { label: 'Sessions today', value: '12,847' },
            { label: 'Hours meditated', value: '34,291' },
            { label: 'Streaks', value: '8,234' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              className="reveal-child card p-6 text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
            >
              <div className="font-display text-3xl md:text-4xl text-amber mb-1">{stat.value}</div>
              <div className="font-body text-xs text-mist/50 uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
