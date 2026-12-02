import { useEffect, useRef, useState } from 'react'

const SRC = '/demo/traineros-demo.mp4'
const POSTER = '/demo/traineros-demo.jpg'

/**
 * The app demo (made with Remotion, in the video/ project). It is silent and
 * loops, so it plays by itself only while it is on screen. With reduced motion
 * it waits for the visitor to press play.
 */
export default function DemoVideo() {
  const video = useRef<HTMLVideoElement>(null)
  // Controls instead of autoplay: reduced motion, no observer, or the browser refused to play
  const [manual, setManual] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window),
  )

  useEffect(() => {
    const el = video.current
    if (!el || manual) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => setManual(true))
        else el.pause()
      },
      { threshold: 0.4 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [manual])

  return (
    <video
      ref={video}
      className="landing-demo__video"
      src={SRC}
      poster={POSTER}
      muted
      loop
      playsInline
      preload={manual ? 'metadata' : 'none'}
      controls={manual}
      aria-label="Demo de TrainerOS: el entrenador arma el plan de la semana y pasa su link; el alumno se registra, entrena desde el celular y el entrenador ve su progreso."
    />
  )
}
