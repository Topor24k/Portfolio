import './folder-card.css'
import LazyImage from './LazyImage'
import ProjectVideo from './ProjectVideo'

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
            <ProjectVideo src={project.video} poster={project.cover} name={project.name} variant="card" />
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

