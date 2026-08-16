import { useRef, useEffect } from 'react'
import { useScroll, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from 'framer-motion'
import { BreathLine } from './components/BreathLine'
import { Hero } from './components/Hero'
import { Orb } from './components/Orb'
import { MapSection } from './components/MapSection'
import { SoloPractice } from './components/SoloPractice'
import { Community } from './components/Community'
import { Library } from './components/Library'
import { Download } from './components/Download'
import { Navigation } from './components/Navigation'

gsap.registerPlugin(ScrollTrigger)

function App() {
  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll()
  const prefersReducedMotion = useReducedMotion()

  const gradientStops: { at: number; color: string }[] = [
    { at: 0, color: '#0E1123' },
    { at: 0.15, color: '#1B2044' },
    { at: 0.35, color: '#3B4A8C' },
    { at: 0.55, color: '#F2A65A' },
    { at: 0.75, color: '#E8785A' },
    { at: 1, color: '#0E1123' },
  ]

  const bgColor = useTransform(
    scrollYProgress,
    gradientStops.map(s => s.at),
    gradientStops.map(s => s.color)
  ) as MotionValue<string>

  const breathLineColor = useTransform(
    scrollYProgress,
    [0, 0.25, 0.5, 0.75, 1],
    ['#6FD8C7', '#F2A65A', '#E8785A', '#6FD8C7', '#6FD8C7']
  ) as MotionValue<string>

  useEffect(() => {
    if (prefersReducedMotion) return

    const sections = gsap.utils.toArray('.reveal-section') as Element[]
    sections.forEach((section) => {
      const children = section.querySelectorAll('.reveal-child')
      if (children.length === 0) return

      gsap.fromTo(children,
        { opacity: 0, y: 32 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
        }
      )
    })
  }, [prefersReducedMotion])

  return (
    <div ref={containerRef} className="relative min-h-screen overflow-x-hidden">
      <div
        className="fixed inset-0 -z-50 transition-colors duration-500"
        style={{ backgroundColor: bgColor.get() as string }}
      />

      <Navigation />

      <BreathLine color={breathLineColor} />

      <main>
        <Hero />
        <Orb />
        <MapSection />
        <SoloPractice />
        <Community />
        <Library />
        <Download />
      </main>

      <footer className="relative z-10 border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <span className="font-display text-2xl text-mist">Presence</span>
          <p className="font-body text-sm text-mist/40">
            Made with stillness. Not affiliated with any meditation tradition.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-mist/40 hover:text-seaglass transition-colors text-sm font-body">Privacy</a>
            <a href="#" className="text-mist/40 hover:text-seaglass transition-colors text-sm font-body">Terms</a>
            <a href="#" className="text-mist/40 hover:text-seaglass transition-colors text-sm font-body">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
