import { useEffect, useRef } from 'react'
import './folder-card.css'
import LazyImage from './LazyImage'

// A muted, looping clip in the cover slot. It only plays while the card is on screen, and stays on
// its poster (the cover image) for visitors who ask for reduced motion.
function CardVideo({ src, poster }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reduced.matches) video.play().catch(() => {})
      else video.pause()
    }, { threshold: 0.25 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [src])

  return (
    <video
      ref={videoRef}
      className="folder-cover-img folder-cover-video"
      src={src}
      poster={poster || undefined}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
    />
  )
}

export default function FolderCard({ project, index, onSelect }) {
  return (
    <article
      className="folder-card"
      style={{ animationDelay: `${index * 120}ms` }}
      onClick={() => onSelect(project)}
      role="button"
      tabIndex={0}
      aria-label={`View project: ${project.name}`}
      data-cursor="Open"

      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(project)
        }
      }}
    >
      <div className="folder-tilt" data-tilt>
      {/* Layered depth sheets behind the card */}
      <div className="folder-card-layers" aria-hidden="true">
        <span className="folder-layer folder-layer-2" />
        <span className="folder-layer folder-layer-1" />
      </div>

      {/* Trapezoid tab */}
      <div className="folder-tab">
        <span className="folder-tab-name">{project.tab}</span>
      </div>

      {/* Main card body */}
      <div className="folder-body">
        <span className="tilt-glare" aria-hidden="true" />
        {/* Cover: the project's video when one is uploaded, otherwise the cover image */}
        <div className="folder-cover">
          {project.video ? (
            <CardVideo src={project.video} poster={project.cover} />
          ) : (
            <LazyImage
              src={project.cover}
              alt={project.alt}
              className="folder-cover-img"
              aspectRatio="16 / 9"
              loading="lazy"
            />
          )}
        </div>

        {/* Project details */}
        <div className="folder-details">
          <p className="folder-category">{project.category}</p>
          <p className="folder-description">{project.description}</p>

          <div className="folder-disciplines">
            {project.disciplines.map((d) => (
              <span className="folder-discipline-tag" key={d}>
                {d}
              </span>
            ))}
          </div>
        </div>
      </div>
      </div>
    </article>
  )
}

