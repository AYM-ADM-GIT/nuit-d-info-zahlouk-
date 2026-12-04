import { useEffect, useRef } from 'react'

// Ajoute la classe `is-visible` quand l'élément (et ses descendants `.reveal`)
// entrent dans le viewport.
export default function useReveal(options = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const targets = [el, ...el.querySelectorAll('.reveal')].filter((node) =>
      node.classList.contains('reveal'),
    )

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((node) => node.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px', ...options },
    )

    targets.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [options])

  return ref
}
