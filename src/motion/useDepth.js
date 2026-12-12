import { useEffect } from 'react'
import { clamp, lerp, motion, onFrame } from './engine'

// Feeds --dx / --dy (-1…1) to a 3D scene: from the mouse where there is one, from scrolling on touch screens.
export function useDepth(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el || motion.reduced) return
    let visible = false, x = 0, y = 0
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    observer.observe(el)
    const stop = onFrame(() => {
      if (!visible) return
      const box = el.getBoundingClientRect()
      let tx = 0, ty = 0
      if (motion.finePointer) {
        if (motion.pointerActive) {
          tx = clamp((motion.pointerX - box.left - box.width / 2) / (window.innerWidth / 2), -1, 1)
          ty = clamp((motion.pointerY - box.top - box.height / 2) / (window.innerHeight / 2), -1, 1)
        }
      } else {
        ty = clamp((box.top + box.height / 2 - window.innerHeight / 2) / (window.innerHeight * .6), -1, 1)
        tx = ty * -.8
      }
      const nx = lerp(x, tx, .08), ny = lerp(y, ty, .08)
      if (Math.abs(nx - x) < .0008 && Math.abs(ny - y) < .0008) return
      x = nx; y = ny
      el.style.setProperty('--dx', x.toFixed(3))
      el.style.setProperty('--dy', y.toFixed(3))
    })
    return () => { stop(); observer.disconnect() }
  }, [ref])
}
