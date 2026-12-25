import {
  AlertTriangle,
  Camera,
  CameraOff,
  Compass,
  Loader2,
  Radio,
  SatelliteDish,
} from 'lucide-react'

export default function SensorBadge({
  locationMode = 'simulation',
  gpsStatus = 'idle',
  accuracy = null,
  isLowAccuracy = false,
  cameraStatus = null,
  compassStatus = null,
  isCompassSimulated = false,
  variant = 'light',
  extraSensors = [],
}) {
  const isDark = variant === 'dark'

  const renderLocationPill = () => {
    if (locationMode === 'simulation') {
      return (
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
            isDark
              ? 'border-indigo-400/35 bg-indigo-950/75 text-indigo-200'
              : 'border-indigo-200/90 bg-indigo-50/95 text-indigo-800'
          }`}
          title="Menggunakan posisi simulasi pejalan kaki"
        >
          <span className="h-2 w-2 rounded-full bg-indigo-400" />
          <Radio className="h-3 w-3 shrink-0" />
          <span>{isDark ? 'Simulasi' : 'Mode Simulasi'}</span>
        </div>
      )
    }

    if (gpsStatus === 'requesting') {
      return (
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
            isDark
              ? 'border-sky-400/35 bg-sky-950/75 text-sky-200'
              : 'border-sky-200/90 bg-sky-50/95 text-sky-800'
          }`}
        >
          <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
          <span>Mencari GPS...</span>
        </div>
      )
    }

    if (gpsStatus === 'active') {
      const accuracyLabel =
        accuracy !== null ? `GPS ±${accuracy}m` : 'GPS Aktif'

      if (isLowAccuracy) {
        return (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
              isDark
                ? 'border-amber-400/40 bg-amber-950/75 text-amber-200'
                : 'border-amber-300/90 bg-amber-50/95 text-amber-900'
            }`}
            title="Akurasi sinyal GPS sedang rendah (> 25 meter)"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
            <span>{accuracyLabel}</span>
          </div>
        )
      }

      return (
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
            isDark
              ? 'border-emerald-400/35 bg-emerald-950/75 text-emerald-200'
              : 'border-emerald-200/90 bg-emerald-50/95 text-emerald-900'
          }`}
          title="Sinyal GPS aktif dan stabil"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <SatelliteDish className="h-3 w-3 shrink-0" />
          <span>{accuracyLabel}</span>
        </div>
      )
    }

    if (
      gpsStatus === 'denied' ||
      gpsStatus === 'unavailable' ||
      gpsStatus === 'error'
    ) {
      const label =
        gpsStatus === 'denied'
          ? 'GPS Ditolak'
          : gpsStatus === 'unavailable'
            ? 'GPS N/A'
            : 'GPS Error'

      return (
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
            isDark
              ? 'border-rose-400/40 bg-rose-950/75 text-rose-200'
              : 'border-rose-200/90 bg-rose-50/95 text-rose-800'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          <span>{label}</span>
        </div>
      )
    }

    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md ${
          isDark
            ? 'border-white/20 bg-slate-900/75 text-slate-200'
            : 'border-slate-200/90 bg-white/95 text-slate-600'
        }`}
      >
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        <span>GPS Siap</span>
      </div>
    )
  }

  const renderCameraPill = () => {
    if (!cameraStatus) return null

    if (cameraStatus === 'active') {
      return (
        <div
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
            isDark
              ? 'border-emerald-400/35 bg-emerald-950/75 text-emerald-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <Camera className="h-3 w-3 shrink-0" />
          <span>Kamera</span>
        </div>
      )
    }

    if (cameraStatus === 'requesting') {
      return (
        <div
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
            isDark
              ? 'border-sky-400/35 bg-sky-950/75 text-sky-200'
              : 'border-sky-200 bg-sky-50 text-sky-800'
          }`}
        >
          <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
          <span>Kamera...</span>
        </div>
      )
    }

    return (
      <div
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
          isDark
            ? 'border-amber-400/35 bg-amber-950/75 text-amber-200'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        }`}
        title="Kamera tidak aktif; memakai latar simulasi AR"
      >
        <CameraOff className="h-3 w-3 shrink-0" />
        <span>Fallback</span>
      </div>
    )
  }

  const renderCompassPill = () => {
    if (!compassStatus) return null

    if (!isCompassSimulated && compassStatus === 'active') {
      return (
        <div
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
            isDark
              ? 'border-emerald-400/35 bg-emerald-950/75 text-emerald-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <Compass className="h-3 w-3 shrink-0" />
          <span>Kompas</span>
        </div>
      )
    }

    if (compassStatus === 'needs-permission') {
      return (
        <div
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
            isDark
              ? 'border-amber-400/40 bg-amber-950/80 text-amber-200'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <Compass className="h-3 w-3 shrink-0" />
          <span>Butuh Izin</span>
        </div>
      )
    }

    return (
      <div
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
          isDark
            ? 'border-cyan-400/35 bg-cyan-950/75 text-cyan-200'
            : 'border-cyan-200 bg-cyan-50 text-cyan-800'
        }`}
        title="Menggunakan simulasi kompas manual untuk pengujian"
      >
        <Compass className="h-3 w-3 shrink-0" />
        <span>Kompas Sim</span>
      </div>
    )
  }

  return (
    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
      {renderLocationPill()}
      {renderCameraPill()}
      {renderCompassPill()}

      {extraSensors.map((sensor) => (
        <div
          key={sensor.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-md"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: sensor.color || '#10b981' }}
          />
          <span>{sensor.label}</span>
        </div>
      ))}
    </div>
  )
}
