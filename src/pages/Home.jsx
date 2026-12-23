import { Link } from '../router.jsx'
import { Loaded, Story, usePublications } from '../publications.jsx'
import { ImageGrid } from './Images.jsx'

export default function Home() {
  const { items, articles, images, error } = usePublications()
  // Sans article rédigé, la dernière image fait la une.
  const [lead, ...rest] = articles.length ? articles : images.slice(0, 1)
  const side = rest.slice(0, 3)
  const more = rest.slice(3, 9)
  const pictures = images.filter((p) => p !== lead).slice(0, 6)

  return (
    <main>
      <Loaded items={items} error={error} empty="Aucune publication pour le moment">
        {lead && (
          <section className={`front ${side.length ? '' : 'solo'}`} aria-label="À la une">
            <Story item={lead} variant="lead" />
            {side.length > 0 && (
              <div className="front-side">
                <h2 className="section-title">À lire aussi</h2>
                {side.map((p) => <Story key={p.token} item={p} variant="side" />)}
              </div>
            )}
          </section>
        )}
        {more.length > 0 && (
          <section>
            <SectionHead title="Articles" to="/articles" />
            <div className="story-grid">{more.map((p) => <Story key={p.token} item={p} />)}</div>
          </section>
        )}
        {pictures.length > 0 && (
          <section>
            <SectionHead title="En images" to="/images" />
            <ImageGrid images={pictures} />
          </section>
        )}
      </Loaded>
    </main>
  )
}

function SectionHead({ title, to }) {
  return (
    <div className="section-head">
      <h2 className="section-title">{title}</h2>
      <Link to={to}>Tout voir</Link>
    </div>
  )
}
