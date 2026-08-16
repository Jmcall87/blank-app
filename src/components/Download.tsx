import { motion } from 'framer-motion'

export function Download() {
  return (
    <section id="download" className="relative py-32 md:py-48 px-6 reveal-section">
      <div className="max-w-4xl mx-auto text-center">
        <motion.p className="reveal-child font-mono text-xs text-seaglass/60 tracking-widest uppercase mb-4">
          Download
        </motion.p>
        <motion.h2 className="reveal-child section-heading mb-6">
          Begin wherever<br />you are.
        </motion.h2>
        <motion.p className="reveal-child section-subheading mx-auto mb-12">
          Available on all platforms. Install the PWA directly, or download from your app store.
        </motion.p>

        <motion.div
          className="reveal-child flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <button className="btn-primary flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M17.5 2H6.5C5.67 2 5 2.67 5 3.5v17c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-17c0-.83-.67-1.5-1.5-1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 18V6M7 11l5-5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            App Store
          </button>
          <button className="btn-secondary flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M17.5 2H6.5C5.67 2 5 2.67 5 3.5v17c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-17c0-.83-.67-1.5-1.5-1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 18V6M7 11l5-5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Google Play
          </button>
          <button className="btn-secondary">Web App</button>
        </motion.div>

        <motion.div
          className="reveal-child relative w-32 h-32 mx-auto mb-8"
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber/20 to-coral/20 animate-pulse" />
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-amber/40 to-coral/40" />
          <div className="absolute inset-8 rounded-full bg-amber" style={{ boxShadow: '0 0 40px #F2A65A' }} />
        </motion.div>

        <p className="reveal-child font-body text-sm text-mist/30">
          The breath line ends here. Your practice begins.
        </p>
      </div>
    </section>
  )
}
