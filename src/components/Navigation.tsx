import { useState, useEffect } from 'react'

export function Navigation() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'bg-dusk/80 backdrop-blur-xl border-b border-white/5' : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <a href="#" className="font-display text-xl md:text-2xl text-mist tracking-tight">
          Presence
        </a>
        <div className="hidden md:flex items-center gap-8">
          <a href="#practice" className="font-body text-sm text-mist/60 hover:text-mist transition-colors">Practice</a>
          <a href="#community" className="font-body text-sm text-mist/60 hover:text-mist transition-colors">Community</a>
          <a href="#library" className="font-body text-sm text-mist/60 hover:text-mist transition-colors">Library</a>
          <a href="#download" className="btn-primary text-sm py-2 px-6">Download</a>
        </div>
      </div>
    </nav>
  )
}
