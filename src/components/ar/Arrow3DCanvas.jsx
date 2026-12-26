import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { smoothAngle } from '../../engine/arMath'

const ACCENT_PALETTES = {
  emerald: { color: 0x10b981, emissive: 0x047857, chevron: 0x34d399, ring: 0x34d399 },
  teal: { color: 0x14b8a6, emissive: 0x0f766e, chevron: 0x2dd4bf, ring: 0x2dd4bf },
  amber: { color: 0xf59e0b, emissive: 0xb45309, chevron: 0xfbbf24, ring: 0xfbbf24 },
  rose: { color: 0xf43f5e, emissive: 0xbe123c, chevron: 0xfb7185, ring: 0xfb7185 },
}

function createMainArrowGeometry() {
  // Primary sharp beveled forward chevron-arrow (+Y tip -> rotated -90 deg on X to point -Z)
  const coreShape = new THREE.Shape()
  coreShape.moveTo(0, 1.32)
  coreShape.lineTo(0.92, -0.06)
  coreShape.lineTo(0.36, -0.06)
  coreShape.lineTo(0.36, -0.42)
  coreShape.lineTo(0, -0.18)
  coreShape.lineTo(-0.36, -0.42)
  coreShape.lineTo(-0.36, -0.06)
  coreShape.lineTo(-0.92, -0.06)
  coreShape.closePath()

  const geometry = new THREE.ExtrudeGeometry(coreShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
  })

  geometry.translate(0, 0, -0.1)
  geometry.rotateX(-Math.PI / 2)
  geometry.computeVertexNormals()
  return geometry
}

function createTrailingChevronGeometry() {
  // Companion trailing chevron for intuitive forward motion depth
  const shape = new THREE.Shape()
  shape.moveTo(0, 0.52)
  shape.lineTo(0.84, -0.32)
  shape.lineTo(0.52, -0.52)
  shape.lineTo(0, 0.02)
  shape.lineTo(-0.52, -0.52)
  shape.lineTo(-0.84, -0.32)
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  })

  geometry.translate(0, 0, -0.07)
  geometry.rotateX(-Math.PI / 2)
  geometry.computeVertexNormals()
  return geometry
}

export default function Arrow3DCanvas({
  relativeAngleDeg = 0,
  accent = 'emerald',
}) {
  const containerRef = useRef(null)
  const targetAngleRef = useRef(relativeAngleDeg)
  const targetAccentRef = useRef(accent)

  useEffect(() => {
    targetAngleRef.current = Number.isFinite(relativeAngleDeg)
      ? relativeAngleDeg
      : 0
  }, [relativeAngleDeg])

  useEffect(() => {
    targetAccentRef.current = accent || 'emerald'
  }, [accent])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    // 1. Scene, Camera, Transparent WebGL Renderer (with safe fallback guard)
    let renderer = null
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch (err) {
      console.warn('[Arrow3DCanvas] WebGL tidak tersedia pada perangkat ini:', err)
      return undefined
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
    camera.position.set(0, 2.55, 5.1)
    camera.lookAt(0, -0.35, -0.45)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    // 2. Crisp Daylight-Readable Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85)
    scene.add(ambientLight)

    const hemiLight = new THREE.HemisphereLight(0xf0fdf4, 0x0f172a, 0.7)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45)
    keyLight.position.set(2.5, 7.0, 4.5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x99f6e4, 0.7)
    rimLight.position.set(-3.0, 2.5, -4.0)
    scene.add(rimLight)

    // 3. Stage Anchor (slightly pitched to align with street perspective ahead)
    const stageGroup = new THREE.Group()
    stageGroup.position.set(0, -0.68, 0)
    stageGroup.rotation.x = THREE.MathUtils.degToRad(5)
    scene.add(stageGroup)

    // Rotating navigation group (pure Y rotation: -degToRad(smoothedAngle))
    const arrowGroup = new THREE.Group()
    stageGroup.add(arrowGroup)

    const initialPalette =
      ACCENT_PALETTES[targetAccentRef.current] || ACCENT_PALETTES.emerald

    // Primary Beveled Arrow Mesh
    const mainArrowGeometry = createMainArrowGeometry()
    const mainArrowMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.color),
      emissive: new THREE.Color(initialPalette.emissive),
      emissiveIntensity: 0.48,
      roughness: 0.2,
      metalness: 0.25,
    })
    const mainArrowMesh = new THREE.Mesh(mainArrowGeometry, mainArrowMaterial)
    mainArrowMesh.position.z = -0.25
    arrowGroup.add(mainArrowMesh)

    const edgeGeometry = new THREE.EdgesGeometry(mainArrowGeometry, 28)
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
    })
    const mainArrowEdges = new THREE.LineSegments(edgeGeometry, edgeMaterial)
    mainArrowEdges.position.z = -0.25
    arrowGroup.add(mainArrowEdges)

    // Trailing Companion Chevron (pulses gently forward)
    const chevronGeometry = createTrailingChevronGeometry()
    const chevronMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.chevron),
      emissive: new THREE.Color(initialPalette.emissive),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.82,
    })
    const trailingChevron = new THREE.Mesh(chevronGeometry, chevronMaterial)
    trailingChevron.position.set(0, -0.02, 0.85)
    arrowGroup.add(trailingChevron)

    // Ground-plane projection rings for realistic 3D floor perspective
    const innerRingGeometry = new THREE.RingGeometry(1.16, 1.28, 56)
    innerRingGeometry.rotateX(-Math.PI / 2)
    const innerRingMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.ring),
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
    const innerRing = new THREE.Mesh(innerRingGeometry, innerRingMaterial)
    innerRing.position.y = -0.42
    stageGroup.add(innerRing)

    const outerRingGeometry = new THREE.RingGeometry(1.52, 1.57, 56)
    outerRingGeometry.rotateX(-Math.PI / 2)
    const outerRingMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
    const outerRing = new THREE.Mesh(outerRingGeometry, outerRingMaterial)
    outerRing.position.y = -0.44
    stageGroup.add(outerRing)

    // 4. Smooth Render Loop
    let smoothedAngle = targetAngleRef.current
    const targetColor = new THREE.Color(initialPalette.color)
    const targetEmissive = new THREE.Color(initialPalette.emissive)
    const targetChevron = new THREE.Color(initialPalette.chevron)
    const targetRing = new THREE.Color(initialPalette.ring)

    let animationFrameId = null
    let isContextLost = false
    const startTime = performance.now()

    const animate = (now) => {
      if (isContextLost) {
        animationFrameId = null
        return
      }
      animationFrameId = window.requestAnimationFrame(animate)

      const t = (now - startTime) / 1000

      // Smooth low-pass angle interpolation across 359° <-> 0°
      smoothedAngle = smoothAngle(smoothedAngle, targetAngleRef.current, 0.14)

      // Right-handed Three.js: -Z forward, +X right -> clockwise positive angle = negative Y rotation
      arrowGroup.rotation.y = -THREE.MathUtils.degToRad(smoothedAngle)

      // Subtle floating motion + forward chevron pulse wave
      arrowGroup.position.y = Math.sin(t * 2.3) * 0.06
      const pulsePhase = (Math.sin(t * 3.4) + 1) * 0.5 // 0..1
      trailingChevron.position.z = 0.92 - pulsePhase * 0.16
      chevronMaterial.opacity = 0.55 + pulsePhase * 0.38

      const ringScale = 1 + Math.sin(t * 2.3) * 0.035
      innerRing.scale.set(ringScale, 1, ringScale)

      // Smooth accent color transition
      const palette =
        ACCENT_PALETTES[targetAccentRef.current] || ACCENT_PALETTES.emerald
      targetColor.setHex(palette.color)
      targetEmissive.setHex(palette.emissive)
      targetChevron.setHex(palette.chevron)
      targetRing.setHex(palette.ring)

      mainArrowMaterial.color.lerp(targetColor, 0.08)
      mainArrowMaterial.emissive.lerp(targetEmissive, 0.08)
      chevronMaterial.color.lerp(targetChevron, 0.08)
      chevronMaterial.emissive.lerp(targetEmissive, 0.08)
      innerRingMaterial.color.lerp(targetRing, 0.08)

      renderer.render(scene, camera)
    }

    animationFrameId = window.requestAnimationFrame(animate)

    // Guard against WebGL context loss (e.g. mobile app switch / GPU reset)
    const canvasEl = renderer.domElement
    const handleContextLost = (event) => {
      event.preventDefault()
      isContextLost = true
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      console.warn('[Arrow3DCanvas] WebGL context lost.')
    }
    const handleContextRestored = () => {
      isContextLost = false
      if (animationFrameId === null) {
        animationFrameId = window.requestAnimationFrame(animate)
      }
    }
    canvasEl.addEventListener('webglcontextlost', handleContextLost, false)
    canvasEl.addEventListener(
      'webglcontextrestored',
      handleContextRestored,
      false
    )

    // 5. Resize Handling
    const handleResize = () => {
      if (!container || isContextLost) return
      const nextW = container.clientWidth || window.innerWidth
      const nextH = container.clientHeight || window.innerHeight
      camera.aspect = nextW / nextH
      camera.updateProjectionMatrix()
      renderer.setSize(nextW, nextH)
    }

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize)
      resizeObserver.observe(container)
    } else {
      window.addEventListener('resize', handleResize)
    }

    // 6. Full WebGL Disposal
    return () => {
      isContextLost = true
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId)
      }
      canvasEl.removeEventListener('webglcontextlost', handleContextLost, false)
      canvasEl.removeEventListener(
        'webglcontextrestored',
        handleContextRestored,
        false
      )
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', handleResize)
      }

      mainArrowGeometry.dispose()
      mainArrowMaterial.dispose()
      edgeGeometry.dispose()
      edgeMaterial.dispose()
      chevronGeometry.dispose()
      chevronMaterial.dispose()
      innerRingGeometry.dispose()
      innerRingMaterial.dispose()
      outerRingGeometry.dispose()
      outerRingMaterial.dispose()
      renderer.dispose()

      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  )
}
