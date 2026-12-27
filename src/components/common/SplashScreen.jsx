import { useEffect, useRef, useState } from 'react'
import BrandLogo from './BrandLogo'

const INTRO_DURATION_MS = 1050
const MORPH_DURATION_MS = 580
const REDUCED_MOTION_EXIT_MS = 120
const REDUCED_MOTION_TOTAL_MS = 350

export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState('intro') // 'intro' | 'morphing' | 'done'
  const [morphTransform, setMorphTransform] = useState(null)
  const [reducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const logoRef = useRef(null)

  useEffect(() => {
    if (reducedMotion) {
      const exitTimer = window.setTimeout(() => {
        setPhase('morphing')
      }, REDUCED_MOTION_EXIT_MS)

      const doneTimer = window.setTimeout(() => {
        setPhase('done')
        onComplete?.()
      }, REDUCED_MOTION_TOTAL_MS)

      return () => {
        window.clearTimeout(exitTimer)
        window.clearTimeout(doneTimer)
      }
    }

    const morphTimer = window.setTimeout(() => {
      const targetEl = document.querySelector('[data-arahin-brand-logo="true"]')
      const sourceEl = logoRef.current

      if (targetEl && sourceEl) {
        const targetRect = targetEl.getBoundingClientRect()
        const sourceRect = sourceEl.getBoundingClientRect()

        if (targetRect.width > 0 && sourceRect.width > 0) {
          const dx =
            targetRect.left +
            targetRect.width / 2 -
            (sourceRect.left + sourceRect.width / 2)
          const dy =
            targetRect.top +
            targetRect.height / 2 -
            (sourceRect.top + sourceRect.height / 2)
          const scale = targetRect.width / sourceRect.width

          setMorphTransform({ dx, dy, scale })
        }
      }

      setPhase('morphing')
    }, INTRO_DURATION_MS)

    const doneTimer = window.setTimeout(() => {
      setPhase('done')
      onComplete?.()
    }, INTRO_DURATION_MS + MORPH_DURATION_MS + 20)

    return () => {
      window.clearTimeout(morphTimer)
      window.clearTimeout(doneTimer)
    }
  }, [onComplete, reducedMotion])

  if (phase === 'done') return null

  const isMorphing = phase === 'morphing'
  const hasMorphTarget = Boolean(morphTransform) && !reducedMotion

  const logoMotionStyle =
    isMorphing && hasMorphTarget
      ? {
          transform: `translate3d(${morphTransform.dx.toFixed(2)}px, ${morphTransform.dy.toFixed(2)}px, 0) scale(${morphTransform.scale.toFixed(4)})`,
          transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {
          transform: 'translate3d(0px, 0px, 0px) scale(1)',
          transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
        }

  return (
    <div
      role="status"
      aria-label="Memuat ARahin"
      className={`fixed inset-0 z-[2000] flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden select-none ${
        isMorphing ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Layer 1: Animated Deep Emerald Background + Soft Ambient Orbs */}
      <div
        aria-hidden="true"
        className={`arahin-splash-bg absolute inset-0 bg-[#054a37] transition-opacity ease-out ${
          reducedMotion ? 'duration-[230ms]' : 'duration-[480ms]'
        } ${isMorphing ? 'opacity-0' : 'opacity-100'}`}
      >
        {/* Soft Moving Bright Emerald Aura */}
        <div
          className="arahin-ambient-orb-1 absolute -top-24 -left-20 h-80 w-80 rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.65) 0%, transparent 70%)',
          }}
        />
        {/* Subtle Warm Gold Corner Aura */}
        <div
          className="arahin-ambient-orb-2 absolute -right-24 -bottom-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251, 191, 36, 0.5) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Layer 2: Centered Opening Logo + Radar Rings + Wordmark */}
      <div className="relative flex flex-col items-center">
        {/* Expanding Subtle Navigation Radar Rings behind Logo */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-1/2 flex h-24 w-24 -translate-x-1/2 items-center justify-center transition-opacity duration-[220ms] ${
              isMorphing ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="arahin-radar-ring absolute inset-0 rounded-3xl border border-white/15" />
            <span className="arahin-radar-ring arahin-radar-ring--delayed absolute inset-0 rounded-3xl border border-white/15" />
          </div>
        )}

        {/* Shared-Element Morph Source Container (exact 96x96 resting box) */}
        <div
          ref={logoRef}
          style={logoMotionStyle}
          className={`relative z-10 h-24 w-24 will-change-transform ${
            isMorphing && !hasMorphTarget
              ? 'opacity-0 transition-opacity duration-[300ms]'
              : 'opacity-100'
          }`}
        >
          <div
            className={`arahin-logo-pop h-full w-full rounded-2xl transition-shadow duration-[420ms] ${
              isMorphing
                ? 'shadow-none'
                : 'shadow-2xl shadow-emerald-950/45'
            }`}
          >
            <BrandLogo
              className="h-full w-full"
              showPulseArrow={!reducedMotion}
            />
          </div>
        </div>

        {/* Wordmark & Subtitle (fades out rapidly as logo begins flying to SearchBar) */}
        <div
          className={`mt-5 flex flex-col items-center text-center transition-all duration-[220ms] ease-out ${
            isMorphing
              ? '-translate-y-2 opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <h1 className="splash-text-enter font-heading text-[28px] leading-none tracking-tight">
            <span className="font-extrabold text-amber-300">AR</span>
            <span className="font-bold text-white">ahin</span>
          </h1>
          <p className="splash-subtitle-enter mt-2 text-xs font-semibold tracking-widest text-emerald-100/80 uppercase">
            Navigasi AR • UIKA Bogor
          </p>
        </div>
      </div>
    </div>
  )
}
