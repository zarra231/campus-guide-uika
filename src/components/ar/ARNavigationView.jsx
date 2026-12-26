import { useEffect, useMemo, useState } from 'react'
import { Compass } from 'lucide-react'
import CameraFeed from './CameraFeed'
import Arrow3DCanvas from './Arrow3DCanvas'
import MiniMap from './MiniMap'
import NavigationHUD from './NavigationHUD'
import ArrivedOverlay from '../common/ArrivedOverlay'
import { useCamera } from '../../hooks/useCamera'
import { useCompass } from '../../hooks/useCompass'
import { computeRelativeArrowAngle, getARGuidance } from '../../engine/arMath'

export default function ARNavigationView({
  destinationBuilding,
  activeRoute,
  navigationProgress,
  userCoords,
  mapStyleId,
  locationMode,
  gpsStatus,
  gpsAccuracy,
  isLowAccuracy,
  isSimulationPlaying,
  simulationSpeed,
  simulationProgress,
  onToggleSimulationPlay,
  onChangeSimulationSpeed,
  onScrubSimulationProgress,
  onRecalculateRoute,
  onBackToFullMap,
  onEndNavigation,
}) {
  const camera = useCamera()
  const compass = useCompass()

  const initialTargetBearing = navigationProgress?.bearingToNextWaypoint ?? 0
  const [simulatedHeading, setSimulatedHeading] = useState(() =>
    Math.round(initialTargetBearing)
  )
  const [preferSimulatedCompass, setPreferSimulatedCompass] = useState(false)
  const [isMiniMapExpanded, setIsMiniMapExpanded] = useState(false)

  const { startCamera, stopCamera } = camera
  const { startCompass, stopCompass } = compass

  useEffect(() => {
    startCamera()
    startCompass()

    return () => {
      stopCamera()
      stopCompass()
    }
  }, [startCamera, stopCamera, startCompass, stopCompass])

  const canUseHardwareCompass =
    compass.status === 'active' && typeof compass.heading === 'number'

  const isCompassSimulated = preferSimulatedCompass || !canUseHardwareCompass

  const targetBearing = navigationProgress?.bearingToNextWaypoint ?? 0
  const effectiveHeading = isCompassSimulated
    ? simulatedHeading
    : compass.heading

  const relativeAngleDeg = useMemo(
    () => computeRelativeArrowAngle(targetBearing, effectiveHeading),
    [targetBearing, effectiveHeading]
  )

  const guidance = useMemo(
    () => getARGuidance(relativeAngleDeg),
    [relativeAngleDeg]
  )

  const isArrived = Boolean(navigationProgress?.isArrived)

  const handleBackToMapClean = () => {
    stopCamera()
    stopCompass()
    onBackToFullMap?.()
  }

  const handleEndNavigationClean = () => {
    stopCamera()
    stopCompass()
    onEndNavigation?.()
  }

  return (
    <div className="fixed inset-0 z-[1000] h-[100dvh] w-full overflow-hidden bg-slate-950 select-none">
      {/* Layer 0: Fullscreen Rear Camera */}
      <CameraFeed
        status={camera.status}
        stream={camera.stream}
        errorMessage={camera.errorMessage}
      />

      {/* Layer 1: Transparent Three.js Dual-Chevron 3D Navigation Arrow */}
      <Arrow3DCanvas
        relativeAngleDeg={relativeAngleDeg}
        accent={guidance.accent}
      />

      {/* Layer 2: Top-Left Interactive Leaflet Mini Map */}
      <MiniMap
        userCoords={userCoords}
        activeHeading={effectiveHeading}
        activeRoute={activeRoute}
        navigationProgress={navigationProgress}
        destinationBuilding={destinationBuilding}
        mapStyleId={mapStyleId}
        isExpanded={isMiniMapExpanded}
        onToggleExpand={() => setIsMiniMapExpanded((prev) => !prev)}
      />

      {/* Layer 3: Clean Live View Navigation HUD */}
      <NavigationHUD
        destinationBuilding={destinationBuilding}
        navigationProgress={navigationProgress}
        guidance={guidance}
        relativeAngleDeg={relativeAngleDeg}
        targetBearing={targetBearing}
        effectiveHeading={effectiveHeading}
        isMiniMapExpanded={isMiniMapExpanded}
        locationMode={locationMode}
        gpsStatus={gpsStatus}
        gpsAccuracy={gpsAccuracy}
        isLowAccuracy={isLowAccuracy}
        cameraStatus={camera.status}
        compassStatus={compass.status}
        isCompassSimulated={isCompassSimulated}
        simulatedHeading={simulatedHeading}
        onChangeSimulatedHeading={setSimulatedHeading}
        onToggleCompassSimulationMode={() =>
          setPreferSimulatedCompass((prev) => !prev)
        }
        canUseHardwareCompass={canUseHardwareCompass}
        isSimulationPlaying={isSimulationPlaying}
        simulationSpeed={simulationSpeed}
        simulationProgress={simulationProgress}
        onToggleSimulationPlay={onToggleSimulationPlay}
        onChangeSimulationSpeed={onChangeSimulationSpeed}
        onScrubSimulationProgress={onScrubSimulationProgress}
        onRecalculateRoute={onRecalculateRoute}
        onBackToFullMap={handleBackToMapClean}
        onEndNavigation={handleEndNavigationClean}
      />

      {/* iOS Safari DeviceOrientation Permission / Denied Card (Thumb-friendly lower-center on mobile) */}
      {(compass.status === 'needs-permission' ||
        compass.status === 'denied') &&
        !preferSimulatedCompass && (
          <div className="pointer-events-auto fixed inset-0 z-40 flex items-end justify-center bg-slate-950/55 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:items-center sm:pb-4">
            <div className="w-full max-w-xs rounded-3xl border border-white/20 bg-slate-950/95 p-5 text-center text-white shadow-2xl backdrop-blur-xl">
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
                  compass.status === 'denied'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                <Compass className="h-6 w-6" />
              </div>
              <h3 className="font-heading mt-3 text-sm font-bold">
                {compass.status === 'denied'
                  ? 'Izin Sensor Kompas Ditolak'
                  : 'Aktifkan Sensor Kompas iOS'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {compass.status === 'denied'
                  ? 'Akses orientasi perangkat ditolak browser. Anda dapat mengaktifkan izin di pengaturan Safari atau lanjut menggunakan Simulasi Kompas.'
                  : 'Izinkan akses orientasi perangkat agar panah 3D AR berputar otomatis mengikuti arah hadap smartphone Anda.'}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {compass.status === 'needs-permission' && (
                  <button
                    type="button"
                    onClick={() => compass.requestPermission()}
                    className="min-h-[48px] w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500"
                  >
                    Aktifkan Sensor Kompas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreferSimulatedCompass(true)}
                  className={`min-h-[48px] w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold ${
                    compass.status === 'denied'
                      ? 'bg-emerald-600 font-bold text-white shadow-md hover:bg-emerald-500'
                      : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {compass.status === 'denied'
                    ? 'Lanjut dengan Simulasi Kompas'
                    : 'Gunakan Simulasi Kompas'}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Elegant Arrived Overlay */}
      <ArrivedOverlay
        isVisible={isArrived}
        destinationBuilding={destinationBuilding}
        onFinish={handleEndNavigationClean}
      />
    </div>
  )
}
