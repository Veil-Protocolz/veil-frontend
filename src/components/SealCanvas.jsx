import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * SealCanvas — the 3D hero for the splash: a slowly rotating, embossed gold
 * wax-seal medallion ("sealed by proof"). Plain Three.js, kept light:
 *   - lazy-loaded by SplashScreen, so three.js is its own bundle chunk;
 *   - pixel ratio capped, antialias on, transparent canvas over the CSS bg;
 *   - metal lit by a generated RoomEnvironment (no HDR file to download);
 *   - pauses when the tab is hidden; honors prefers-reduced-motion;
 *   - disposes all GPU resources on unmount.
 */

const GOLD = 0xc99a3b
const GOLD_HI = 0xe4be6b

// Rounded-bevel coin profile for LatheGeometry (rotated around Y).
function coinProfile(R, halfH, bevel, arcSteps = 8) {
  const p = []
  const arc = (cx, cy, r, a0, a1) => {
    for (let i = 0; i <= arcSteps; i++) {
      const a = a0 + (a1 - a0) * (i / arcSteps)
      p.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
    }
  }
  p.push(new THREE.Vector2(0, -halfH))
  p.push(new THREE.Vector2(R - bevel, -halfH))
  arc(R - bevel, -halfH + bevel, bevel, -Math.PI / 2, 0) // bottom edge
  p.push(new THREE.Vector2(R, halfH - bevel))
  arc(R - bevel, halfH - bevel, bevel, 0, Math.PI / 2) // top edge
  p.push(new THREE.Vector2(0, halfH))
  return p
}

function radialGlowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  grd.addColorStop(0, 'rgba(228,190,107,0.55)')
  grd.addColorStop(0.35, 'rgba(201,154,59,0.22)')
  grd.addColorStop(1, 'rgba(201,154,59,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function SealCanvas() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return // no WebGL — CSS background stays, no error surfaced
    }

    const reduce =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const parent = canvas.parentElement
    const w = () => parent?.clientWidth || window.innerWidth
    const h = () => parent?.clientHeight || window.innerHeight

    // Scale quality to the device: fewer particles, lower-poly geometry and a
    // lower pixel ratio on smaller screens / weaker GPUs.
    const lite = Math.min(w(), h()) < 820
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.4 : 1.75))
    renderer.setSize(w(), h(), false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, w() / h(), 0.1, 100)
    camera.position.set(0, 0, 4.7)

    // Environment for believable metal (generated; no asset download).
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture

    // Lights.
    const key = new THREE.DirectionalLight(0xfff0d6, 2.1)
    key.position.set(3, 4, 5)
    const rim = new THREE.DirectionalLight(GOLD_HI, 1.35)
    rim.position.set(-4, -2, -2)
    const fill = new THREE.AmbientLight(0x20202a, 0.5)
    scene.add(key, rim, fill)

    // Seal group (scaled up so the medallion frames the dossier card).
    const seal = new THREE.Group()
    seal.scale.setScalar(1.5)
    scene.add(seal)

    const goldMat = new THREE.MeshStandardMaterial({
      color: GOLD,
      metalness: 1.0,
      roughness: 0.34,
      envMapIntensity: 1.15,
    })
    const goldHiMat = new THREE.MeshStandardMaterial({
      color: GOLD_HI,
      metalness: 1.0,
      roughness: 0.28,
      envMapIntensity: 1.2,
    })

    const R = 1.32
    const halfH = 0.17
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(coinProfile(R, halfH, 0.07, lite ? 6 : 8), lite ? 96 : 160),
      goldMat,
    )
    seal.add(body)

    // Stamped concentric ring grooves on the top face.
    for (const rr of [1.14, 1.0]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rr, 0.012, lite ? 10 : 12, lite ? 90 : 140),
        goldHiMat,
      )
      ring.rotation.x = Math.PI / 2
      ring.position.y = halfH + 0.004
      seal.add(ring)
    }

    // Embossed "V" sigil (two beveled arms meeting at a downward tip).
    const vGroup = new THREE.Group()
    const armGeo = new THREE.BoxGeometry(0.17, 0.9, 0.11)
    const mkArm = (x, rotZ) => {
      const m = new THREE.Mesh(armGeo, goldHiMat)
      m.position.set(x, 0.03, 0)
      m.rotation.z = rotZ
      return m
    }
    vGroup.add(mkArm(-0.21, 0.515), mkArm(0.21, -0.515))
    vGroup.rotation.x = -Math.PI / 2
    vGroup.position.y = halfH + 0.05
    seal.add(vGroup)

    // Bloom-like halo behind the seal (cheap; no post-processing).
    const glowTex = radialGlowTexture()
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    glow.scale.set(7.5, 7.5, 1)
    glow.position.set(0, 0, -1.6)
    scene.add(glow)

    // Drifting gold dust.
    const DUST = lite ? 110 : 220
    const pos = new Float32Array(DUST * 3)
    for (let i = 0; i < DUST; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5.5
      pos[i * 3 + 2] = (Math.random() - 0.5) * 3.5 - 0.5
    }
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const dustMat = new THREE.PointsMaterial({
      color: GOLD,
      size: 0.028,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
    const dust = new THREE.Points(dustGeo, dustMat)
    scene.add(dust)

    // Initial pose + render.
    seal.rotation.set(0.32, -0.5, 0)
    renderer.render(scene, camera)

    // Resize.
    const onResize = () => {
      renderer.setSize(w(), h(), false)
      camera.aspect = w() / h()
      camera.updateProjectionMatrix()
      if (reduce) renderer.render(scene, camera)
    }
    const ro = new ResizeObserver(onResize)
    if (parent) ro.observe(parent)

    // Animation loop (skipped entirely when reduced motion is requested).
    const clock = new THREE.Clock()
    let raf = 0
    let running = !reduce
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      seal.rotation.y += 0.0045
      seal.rotation.x = 0.3 + Math.sin(t * 0.35) * 0.09
      seal.position.y = Math.sin(t * 0.6) * 0.05
      glow.material.opacity = 0.85 + Math.sin(t * 1.3) * 0.12
      dust.rotation.y = t * 0.02
      renderer.render(scene, camera)
    }
    if (running) raf = requestAnimationFrame(tick)

    const onVis = () => {
      if (reduce) return
      if (document.hidden && running) {
        cancelAnimationFrame(raf)
        running = false
      } else if (!document.hidden && !running) {
        running = true
        clock.start()
        raf = requestAnimationFrame(tick)
      }
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
      ro.disconnect()
      body.geometry.dispose()
      armGeo.dispose()
      dustGeo.dispose()
      goldMat.dispose()
      goldHiMat.dispose()
      dustMat.dispose()
      glow.material.dispose()
      glowTex.dispose()
      seal.traverse((o) => o.geometry && o.geometry.dispose())
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss?.()
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
