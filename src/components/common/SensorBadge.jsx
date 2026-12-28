import { AlertTriangle, Loader2, SatelliteDish } from 'lucide-react'

export default function SensorBadge({
  gpsStatus = 'idle',
  accuracy = null,
  isLowAccuracy = false,
  isOutsideCampus = false,
  onClick = null,
}) {
  const interactiveClass = onClick
    ? 'cursor-pointer transition-colors hover:border-emerald-400 hover:bg-emerald-50'
    : ''

  if (gpsStatus === 'requesting') {
    return (
      <div className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-emerald-200/90 bg-white/95 px-3 text-xs font-semibold text-emerald-800 shadow-lg shadow-slate-900/10 backdrop-blur-md">
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-600" />
        <span>Mencari GPS...</span>
      </div>
    )
  }

  if (gpsStatus === 'active') {
    if (isOutsideCampus) {
      return (
        <div
          title="Lokasi GPS berada di luar radius kampus UIKA Bogor"
          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-amber-200/90 bg-white/95 px-3 text-xs font-semibold text-amber-800 shadow-lg shadow-slate-900/10 backdrop-blur-md"
        >
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          <span>Di Luar UIKA</span>
        </div>
      )
    }

    const accuracyLabel =
      accuracy !== null ? `GPS ±${accuracy}m` : 'GPS Aktif'

    if (isLowAccuracy) {
      return (
        <div
          title="Akurasi sinyal GPS sedang rendah (> 25 meter)"
          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-amber-300/90 bg-amber-50/95 px-3 text-xs font-semibold text-amber-900 shadow-lg shadow-slate-900/10 backdrop-blur-md"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span className="tabular-nums">{accuracyLabel}</span>
        </div>
      )
    }

    return (
      <div
        title="Sinyal GPS aktif di kawasan kampus UIKA Bogor"
        className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-emerald-200/90 bg-white/95 px-3 text-xs font-semibold text-emerald-900 shadow-lg shadow-slate-900/10 backdrop-blur-md"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
        <SatelliteDish className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
        <span className="tabular-nums">{accuracyLabel}</span>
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
          : 'GPS Nonaktif'

    return (
      <button
        type="button"
        onClick={onClick || undefined}
        disabled={!onClick}
        title="Klik untuk mencoba mengaktifkan GPS kembali"
        className={`inline-flex h-10 items-center gap-1.5 rounded-2xl border border-rose-200/90 bg-white/95 px-3 text-xs font-semibold text-rose-700 shadow-lg shadow-slate-900/10 backdrop-blur-md ${interactiveClass}`}
      >
        <span className="h-2 w-2 rounded-full bg-rose-500" />
        <span>{label}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick || undefined}
      disabled={!onClick}
      title="Aktifkan pelacakan GPS perangkat"
      className={`inline-flex h-10 items-center gap-1.5 rounded-2xl border border-emerald-200/90 bg-white/95 px-3 text-xs font-semibold text-slate-700 shadow-lg shadow-slate-900/10 backdrop-blur-md ${interactiveClass}`}
    >
      <SatelliteDish className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
      <span>Aktifkan GPS</span>
    </button>
  )
}
