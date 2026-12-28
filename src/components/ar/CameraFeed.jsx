import { useEffect, useRef } from 'react'
import { CameraOff, Loader2 } from 'lucide-react'

export default function CameraFeed({ status, stream, errorMessage }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const videoEl = videoRef.current
    if (!videoEl) return

    if (stream) {
      videoEl.srcObject = stream
      const playPromise = videoEl.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay interruption during fast unmount
        })
      }
    } else {
      videoEl.srcObject = null
    }

    return () => {
      videoEl.srcObject = null
    }
  }, [stream])

  const isVideoActive = status === 'active' && Boolean(stream)

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
      {/* Live Camera Stream (playsInline & muted mandatory for iOS Safari) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          isVideoActive ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Minimalist Perspective Fallback Backdrop when Camera is loading/unavailable */}
      {!isVideoActive && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-slate-950 via-[#071f1a] to-slate-950">
          {/* Subtle atmospheric horizon glow */}
          <div
            className="absolute inset-x-0 top-[42%] h-40 opacity-35"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(16,185,129,0.45) 0%, transparent 70%)',
            }}
          />

          {/* Subtle 3D perspective ground grid for desktop testing */}
          <div
            className="absolute inset-x-[-20%] bottom-0 h-[55%] opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(52,211,153,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(52,211,153,0.35) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
              transform: 'perspective(420px) rotateX(62deg)',
              transformOrigin: 'center bottom',
            }}
          />

          {/* Subtle status indicator (never obscures center 3D arrow) */}
          <div className="absolute inset-x-0 top-[36%] flex justify-center px-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/75 px-3.5 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md">
              {status === 'requesting' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  <span>Menghubungkan kamera...</span>
                </>
              ) : (
                <>
                  <CameraOff className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    {errorMessage ||
                      'Kamera tidak aktif • Panah 3D & Mini Map tetap tampil'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle top/bottom vignette for sharp HUD contrast over bright daylight camera */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-slate-950/65 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-slate-950/75 to-transparent" />
    </div>
  )
}
