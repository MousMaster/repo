import { Link } from '../router.jsx'
import { Loaded, Story, StoryList, usePublications } from '../publications.jsx'
import { ImageGrid } from './Images.jsx'
import { TYPES } from '../types.js'
import { useText } from '../i18n.js'

export default function Home() {
  const { items, articles, images, error } = usePublications()
  const t = useText()
  // Sans article rédigé, la dernière image fait la une.
  const [lead, ...rest] = articles.length ? articles : images.slice(0, 1)
  const side = rest.slice(0, 3)
  const others = rest.slice(3)
  const pictures = images.filter((p) => p !== lead).slice(0, 5)

  return (
    <main>
      <Loaded items={items} error={error} empty={t.empty.home}>
        {lead && (
          <section className="hero" aria-label={t.sections.home}>
            <Story item={lead} variant="lead" />
          </section>
        )}
        {side.length > 0 && (
          <section className="band">
            <div className="section-head"><h2 className="section-title">{t.readAlso}</h2></div>
            <div className="side-list">{side.map((p) => <Story key={p.token} item={p} variant="side" />)}</div>
          </section>
        )}
        {Object.entries(TYPES).map(([type, { path }]) => {
          const more = others.filter((p) => p.type === type).slice(0, 6)
          return more.length > 0 && (
            <section key={type} className="band">
              <SectionHead title={t.sections[type]} to={path} />
              <StoryList items={more} />
            </section>
          )
        })}
        {pictures.length > 0 && (
          <section className="band ink">
            <SectionHead title={t.sections.images} to="/images" />
            <ImageGrid images={pictures} mosaic={pictures.length === 5} />
          </section>
        )}
      </Loaded>
    </main>
  )
}

function SectionHead({ title, to }) {
  const t = useText()
  return (
    <div className="section-head">
      <h2 className="section-title">{title}</h2>
      <Link to={to}>{t.seeAll}</Link>
    </div>
  )
}
