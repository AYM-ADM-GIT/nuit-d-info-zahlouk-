import { useEffect, useRef } from 'react'

// Champ de 0 et de 1 disposés le long d'une vague sinusoïdale,
// qui défile de droite à gauche. Purement décoratif.
export default function BinaryWave({ className = '' }) {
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
    let dpr = 1

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() ?? canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    // PRNG déterministe : le même chiffre reste sur la même colonne d'une frame à l'autre.
    const hash = (n) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
      return x - Math.floor(x)
    }

    const STEP = 19 // espacement horizontal des colonnes
    const SPEED = 30 // px/s, vers la gauche
    const TRAIL = 3 // chiffres empilés par colonne

    const draw = (time) => {
      const t = time / 1000
      ctx.clearRect(0, 0, width, height)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      // décalage continu des colonnes (négatif = vers la gauche)
      const phase = (t * SPEED) / STEP
      const cols = Math.ceil(width / STEP) + 2
      const rows = Math.max(height, 1)

      for (let i = -1; i < cols; i++) {
        const x = i * STEP - (phase % 1) * STEP
        const col = Math.floor(i + phase)

        // somme de deux sinusoïdes pour une houle moins mécanique
        const wave =
          Math.sin(x * 0.011 + t * 0.85) * rows * 0.15 +
          Math.sin(x * 0.0037 - t * 0.5) * rows * 0.11
        const y = rows * 0.54 + wave

        const base = 0.1 + hash(col * 13.3) * 0.42
        const size = 11 + hash(col * 5.7) * 4

        for (let k = 0; k < TRAIL; k++) {
          const alpha = base * (1 - k * 0.4)
          if (alpha <= 0.02) continue
          const bit = hash(col * 31.7 + k * 7.3) > 0.5 ? '1' : '0'
          ctx.fillStyle = `rgba(126, 243, 221, ${alpha.toFixed(3)})`
          ctx.font = `500 ${size.toFixed(1)}px 'Space Grotesk', ui-monospace, monospace`
          ctx.fillText(bit, x, y - k * (size + 3))
        }

        // éclat ponctuel pour l'effet "data stream"
        if (hash(col * 3.1) > 0.94) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.75)'
          ctx.beginPath()
          ctx.arc(x, y, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const loop = (ms) => {
      draw(ms)
      raf = requestAnimationFrame(loop)
    }

    resize()
    if (reduce) {
      draw(1200)
    } else {
      raf = requestAnimationFrame(loop)
    }

    const onResize = () => {
      resize()
      if (reduce) draw(1200)
    }
    window.addEventListener('resize', onResize)

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize()
            if (reduce) draw(1200)
          })
        : null
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full opacity-80 ${className}`}
      style={{
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)',
      }}
    />
  )
}
