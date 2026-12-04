import { useEffect, useRef } from 'react'

// Vagues du tableau de bord : trois nappes superposées, animées en continu
// sur un canvas. mouvement lent et lissé (sinusoïdes composées), pas de saccade.
const LAYERS = [
  { amp: 26, len: 0.0052, speed: 0.18, base: 0.56, alpha: 0.24, from: [124, 92, 255], to: [22, 14, 58] },
  { amp: 18, len: 0.0084, speed: -0.27, base: 0.7, alpha: 0.3, from: [46, 230, 197], to: [9, 38, 50] },
  { amp: 12, len: 0.0125, speed: 0.38, base: 0.82, alpha: 0.4, from: [201, 184, 255], to: [74, 56, 142] },
]

const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`

export default function DashboardWave({ className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let raf = 0
    let width = 0
    let height = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const waveY = (x, t, L) =>
      height * L.base +
      Math.sin(x * L.len + t * L.speed) * L.amp +
      Math.sin(x * L.len * 2.4 - t * L.speed * 0.62) * L.amp * 0.32 +
      Math.sin(x * L.len * 0.4 + t * L.speed * 1.3) * L.amp * 0.5

    const draw = (ms) => {
      const t = ms / 1000
      ctx.clearRect(0, 0, width, height)

      const step = 10
      for (const L of LAYERS) {
        const points = []
        for (let x = -24; x <= width + 24; x += step) points.push([x, waveY(x, t, L)])

        // nappe translucide
        const fill = ctx.createLinearGradient(0, height * L.base - L.amp * 2.5, 0, height)
        fill.addColorStop(0, rgba(L.from, L.alpha))
        fill.addColorStop(1, rgba(L.to, 0))

        ctx.beginPath()
        ctx.moveTo(-24, height + 4)
        points.forEach(([x, y]) => ctx.lineTo(x, y))
        ctx.lineTo(width + 24, height + 4)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()

        // crête lumineuse
        ctx.beginPath()
        points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
        ctx.strokeStyle = rgba(L.from, Math.min(0.85, L.alpha * 2.1))
        ctx.lineWidth = L === LAYERS[2] ? 1.6 : 1
        ctx.shadowColor = rgba(L.from, 0.5)
        ctx.shadowBlur = L === LAYERS[2] ? 16 : 7
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    }

    const loop = (ms) => {
      draw(ms)
      raf = requestAnimationFrame(loop)
    }

    resize()
    if (reduce) draw(5200)
    else raf = requestAnimationFrame(loop)

    const onResize = () => {
      resize()
      draw(reduce ? 5200 : performance.now())
    }
    window.addEventListener('resize', onResize)

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize()
            draw(reduce ? 5200 : performance.now())
          })
        : null
    ro?.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`h-full w-full ${className}`} />
}
