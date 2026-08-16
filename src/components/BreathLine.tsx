import { useRef, useEffect, useMemo } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import { useReducedMotion } from 'framer-motion'
import type { MotionValue } from 'framer-motion'

interface BreathLineProps {
  color: MotionValue<string>
}

export function BreathLine({ color }: BreathLineProps) {
  const pathRef = useRef<SVGPathElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollY } = useScroll()
  const pathLength = useTransform(scrollY, [0, 5000], [0, 1])
  const springPathLength = useSpring(pathLength, { stiffness: 50, damping: 20 })

  const animatedColor = useSpring(color, { stiffness: 100, damping: 20 })

  const dashOffset = useTransform(springPathLength, [0, 1], [1, 0])

  useEffect(() => {
    if (prefersReducedMotion || !pathRef.current) return
    const path = pathRef.current
    const length = path.getTotalLength()
    path.style.strokeDasharray = `${length}`
    path.style.strokeDashoffset = `${length}`
  }, [prefersReducedMotion])

  const glowingDotPositions = useMemo(() => {
    const positions: { top: number; delay: number; size: number }[] = []
    for (let i = 0; i < 8; i++) {
      positions.push({
        top: Math.random() * 100,
        delay: Math.random() * 4,
        size: 4 + Math.random() * 4,
      })
    }
    return positions
  }, [])

  return (
    <>
      <div className="fixed top-0 right-8 md:right-16 lg:right-24 bottom-0 w-[2px] z-0 pointer-events-none hidden md:block">
        <svg
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
        >
          <path
            ref={pathRef}
            d="M 1 0 L 1 100%"
            fill="none"
            strokeLinecap="round"
            strokeWidth="2"
            style={{
              stroke: animatedColor as unknown as string,
              strokeDasharray: '1',
              strokeDashoffset: dashOffset as unknown as string,
              filter: `drop-shadow(0 0 8px ${animatedColor as unknown as string})`,
            }}
          />
        </svg>

        {glowingDotPositions.map((dot, i) => (
          <motion.div
            key={i}
            className="absolute right-1/2 translate-x-1/2 rounded-full"
            style={{
              top: `${dot.top}%`,
              width: dot.size,
              height: dot.size,
              backgroundColor: '#6FD8C7',
              boxShadow: `0 0 ${dot.size * 2}px #6FD8C7`,
            }}
            animate={
              prefersReducedMotion
                ? {}
                : {
                    opacity: [0.3, 1, 0.3],
                    y: [0, -20, 0],
                  }
            }
            transition={{
              duration: 4 + Math.random() * 2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: dot.delay,
            }}
          />
        ))}
      </div>

      <div className="fixed top-0 left-0 right-0 h-[2px] z-0 pointer-events-none md:hidden">
        <div className="w-full h-full bg-gradient-to-r from-seaglass via-amber to-coral opacity-60" />
      </div>
    </>
  )
}
