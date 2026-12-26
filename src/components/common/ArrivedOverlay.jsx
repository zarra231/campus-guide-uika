import { CheckCircle2, MapPin } from 'lucide-react'

export default function ArrivedOverlay({
  isVisible,
  destinationBuilding,
  onFinish,
}) {
  if (!isVisible || !destinationBuilding) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="arrived-overlay-title"
      className="fixed inset-0 z-[1100] flex items-end justify-center bg-slate-950/60 px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="arrived-card-enter w-full max-w-sm overflow-hidden rounded-3xl border border-emerald-200/80 bg-white shadow-2xl shadow-emerald-950/35">
        {/* Top celebratory accent bar */}
        <div className="relative bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-700 px-6 pt-7 pb-6 text-center text-white">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-emerald-200 ring-8 ring-white/10 backdrop-blur-xs">
            <CheckCircle2 className="h-9 w-9 text-emerald-300" strokeWidth={2.3} />
          </div>

          <div className="mt-3 inline-flex items-center rounded-full bg-amber-400/20 px-3 py-0.5 text-[10px] font-bold tracking-wider text-amber-200 uppercase">
            Tujuan Tercapai
          </div>

          <h2
            id="arrived-overlay-title"
            className="font-heading mt-2 text-xl font-extrabold tracking-tight text-white"
          >
            Anda telah sampai di tujuan
          </h2>
        </div>

        {/* Summary & Action */}
        <div className="p-6 text-center">
          <div className="inline-flex max-w-full items-center gap-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-950">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] text-white">
              {destinationBuilding.code}
            </span>
            <span className="truncate">{destinationBuilding.name}</span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Navigasi{' '}
            <span className="font-heading">
              <span className="font-extrabold tracking-tight text-emerald-700">
                AR
              </span>
              <span className="font-bold text-slate-900">ahin</span>
            </span>{' '}
            selesai. Anda sudah berada di area pintu masuk{' '}
            <span className="font-semibold text-slate-800">
              {destinationBuilding.name}
            </span>
            .
          </p>

          <button
            type="button"
            onClick={onFinish}
            className="mt-5 min-h-[48px] w-full cursor-pointer rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-900/20 transition-all hover:from-emerald-900 hover:to-emerald-800 active:scale-[0.99]"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  )
}
