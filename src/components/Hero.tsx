import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

function LiveCounter() {
  const [count, setCount] = useState(2481)
  const prevCount = useRef(count)

  useEffect(() => {
    const interval = setInterval(() => {
      const delta = Math.floor(Math.random() * 20) - 8
      prevCount.current = count
      setCount(prev => Math.max(1000, prev + delta))
    }, 3000)
    return () => clearInterval(interval)
  }, [count])

  const formatNumber = (n: number) => {
    return n.toLocaleString()
  }

  return (
    <div className="font-mono text-sm md:text-base text-seaglass/80 tracking-wider">
      {formatNumber(count)} meditating now
    </div>
  )
}

export function Hero() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <section className="relative min-h-screen flex items-center justify-center px-6 pt-20 reveal-section">
      <div className="max-w-4xl mx-auto text-center relative z-10">
        <motion.div
          className="reveal-child"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
        >
          <p className="font-mono text-xs md:text-sm text-seaglass/60 tracking-widest uppercase mb-8">
            Somewhere, right now, it's dawn.
          </p>
        </motion.div>

        <motion.h1
          className="reveal-child font-display text-5xl md:text-7xl lg:text-8xl tracking-tight leading-[0.95] text-mist mb-8"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.5, ease: 'easeOut' }}
        >
          Find stillness<br />
          <span className="text-amber">anywhere.</span>
        </motion.h1>

        <motion.p
          className="reveal-child font-body text-lg md:text-xl text-mist/60 max-w-xl mx-auto mb-10 leading-relaxed"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.7, ease: 'easeOut' }}
        >
          Join a global community finding peace together. Solo sessions, live circles, and guided practices — all in one place.
        </motion.p>

        <motion.div
          className="reveal-child flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.9, ease: 'easeOut' }}
        >
          <button className="btn-primary">Start a session</button>
          <button className="btn-secondary">Watch it live</button>
        </motion.div>

        <motion.div
          className="reveal-child mt-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 1.2 }}
        >
          <LiveCounter />
        </motion.div>
      </div>

      <motion.div
        className="absolute bottom-12 left-1/2 -translate-x-1/2"
        animate={prefersReducedMotion ? {} : { y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-mist/30">
          <path d="M12 5v14M5 12l7 7 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>
    </section>
  )
}
