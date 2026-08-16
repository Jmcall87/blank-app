import { motion } from 'framer-motion'

const categories = [
  'Sleep', 'Anxiety', 'Focus', 'Compassion', 'Body Scan', 'Breathwork',
  'Loving-Kindness', 'Walking', 'Mantra', 'Nature', 'Kids', 'Beginners',
]

export function Library() {
  return (
    <section id="library" className="relative py-32 md:py-48 px-6 reveal-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.p className="reveal-child font-mono text-xs text-seaglass/60 tracking-widest uppercase mb-4">
            Sound library
          </motion.p>
          <motion.h2 className="reveal-child section-heading mb-6">
            1000 sounds to<br />find your frequency.
          </motion.h2>
          <motion.p className="reveal-child section-subheading mx-auto">
            From Tibetan singing bowls to Pacific rain. Build your soundscape and let it carry you deeper.
          </motion.p>
        </div>

        <motion.div
          className="reveal-child relative aspect-[16/9] w-full max-w-5xl mx-auto card overflow-hidden mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-veil/80 to-dusk" />

          <div className="relative z-10 h-full flex flex-col items-center justify-center p-8">
            <div className="w-full max-w-lg">
              <div className="flex items-end gap-1 h-24 mb-6">
                {Array.from({ length: 48 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="flex-1 bg-seaglass/40 rounded-t"
                    style={{
                      height: `${20 + Math.sin(i * 0.3) * 30 + Math.random() * 20}%`,
                    }}
                    animate={
                      window.matchMedia('(prefers-reduced-motion: reduce)').matches
                        ? {}
                        : {
                            height: [
                              `${20 + Math.sin(i * 0.3) * 30}%`,
                              `${20 + Math.sin(i * 0.3 + 1) * 30}%`,
                              `${20 + Math.sin(i * 0.3) * 30}%`,
                            ],
                          }
                    }
                    transition={{
                      duration: 2 + Math.random(),
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: i * 0.05,
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-4">
                <button className="w-12 h-12 rounded-full bg-seaglass/20 border border-seaglass/30 flex items-center justify-center hover:bg-seaglass/30 transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-seaglass ml-1">
                    <polygon points="5 3 19 12 5 21 5 3" fill="currentColor" />
                  </svg>
                </button>
                <div className="flex-1">
                  <p className="font-body text-sm text-mist mb-1">Ocean Waves at Dusk</p>
                  <p className="font-mono text-xs text-mist/40">2:34:12 / 3:00:00</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="reveal-child flex flex-wrap justify-center gap-3 max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {categories.map((cat, i) => (
            <button
              key={cat}
              className="px-4 py-2 rounded-full border border-white/10 text-sm font-body text-mist/60 hover:border-seaglass/30 hover:text-seaglass transition-all duration-200"
            >
              {cat}
            </button>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
