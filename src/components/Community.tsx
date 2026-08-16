import { motion } from 'framer-motion'

export function Community() {
  return (
    <section id="community" className="relative py-32 md:py-48 px-6 reveal-section">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <motion.p className="reveal-child font-mono text-xs text-seaglass/60 tracking-widest uppercase mb-4">
              Community
            </motion.p>
            <motion.h2 className="reveal-child section-heading mb-6">
              Practice together,<br />alone together.
            </motion.h2>
            <motion.p className="reveal-child section-subheading mb-8">
              Join circles of like-minded meditators. Schedule sessions, share your journey, and hold space for each other.
            </motion.p>

            <div className="space-y-6">
              {[
                { title: 'Meditation Groups', desc: 'Public or private groups organized around themes — morning sitters, anxiety support, workplace wellness.' },
                { title: 'Live Video Sessions', desc: 'Zoom, but for meditation. Synced timers, focus mode, ambient sound — the call is the practice.' },
                { title: 'Kudos & Streaks', desc: 'Lightweight acknowledgment for completed sessions. No comments, no pressure — just presence.' },
                { title: 'Scheduled Sessions', desc: 'Create events, invite your circle, sync to calendar. Recurring sessions build real habits.' },
              ].map((item, i) => (
                <motion.div
                  key={item.title}
                  className="reveal-child flex gap-4"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                >
                  <div className="w-1 h-1 rounded-full bg-amber mt-2 flex-shrink-0" />
                  <div>
                    <h4 className="font-display text-lg text-mist mb-1">{item.title}</h4>
                    <p className="font-body text-sm text-mist/50 leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.div
            className="reveal-child relative"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 1, ease: 'easeOut' }}
          >
            <div className="aspect-square max-w-md mx-auto card p-8 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-amber/10 to-coral/10" />

              <div className="relative z-10 h-full flex flex-col items-center justify-center">
                <div className="w-32 h-32 rounded-full border border-seaglass/30 flex items-center justify-center mb-6 relative">
                  <div className="absolute inset-0 rounded-full bg-seaglass/5 animate-pulse" />
                  <span className="font-display text-4xl text-seaglass">12</span>
                </div>
                <p className="font-body text-sm text-mist/60 mb-1">In session now</p>
                <p className="font-mono text-xs text-seaglass/50">Global circle</p>

                <div className="flex -space-x-3 mt-8">
                  {['#F2A65A', '#6FD8C7', '#E8785A', '#F2A65A', '#6FD8C7'].map((color, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full border-2 border-dusk"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
