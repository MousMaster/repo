import express from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import { isIP } from 'node:net'
import { fileURLToPath } from 'node:url'
import { DEFAULT_THEME, isReadable, parseTheme, themeCss, upgradeTheme } from '../src/theme.js'
import { DEFAULT_TYPE, TYPES } from '../src/types.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATA = path.join(ROOT, 'data')
const UPLOADS = path.join(DATA, 'uploads')
const DB_FILE = path.join(DATA, 'db.json')
const PORT = process.env.PORT || 4317
const PASSWORD = process.env.ADMIN_PASSWORD || 'admin'
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')
const PROD = process.env.NODE_ENV === 'production'

fs.mkdirSync(UPLOADS, { recursive: true })

// ---------- mini base JSON ----------
let db = { photos: [] }
if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
function save() {
  const tmp = DB_FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2))
  fs.renameSync(tmp, DB_FILE)
}
const find = (id) => db.photos.find((p) => p.id === id)
const byToken = (t) => db.photos.find((p) => p.shareToken && p.shareToken === t)
const token = (n = 9) => crypto.randomBytes(n).toString('base64url')

// ---------- session admin (cookie signé) ----------
const SESSION = crypto.createHmac('sha256', SECRET).update('admin-session').digest('base64url')
function isAdmin(req) {
  const m = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '')
  if (!m) return false
  const a = Buffer.from(m[1]), b = Buffer.from(SESSION)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Non autorisé' })
  next()
}

// p.date : date choisie dans l'administration, sinon celle de la publication.
const adminView = (p) => ({
  id: p.id, title: p.title, createdAt: p.createdAt, date: p.date ?? null, type: p.type || DEFAULT_TYPE, size: p.size,
  text: p.text || '', shareToken: p.shareToken, sharedAt: p.sharedAt, src: `/img/a/${p.id}`,
})
const publicView = (p) => ({
  token: p.shareToken, title: p.title, text: p.text || '', type: p.type || DEFAULT_TYPE, publishedAt: p.date ?? p.sharedAt, src: `/img/s/${p.shareToken}`,
})

const app = express()
app.disable('x-powered-by')
app.use(express.json())

// ---------- auth ----------
const attempts = new Map()
app.post('/api/login', (req, res) => {
  const ip = req.ip, now = Date.now()
  const a = attempts.get(ip) || { n: 0, t: now }
  if (now - a.t > 60_000) { a.n = 0; a.t = now }
  if (a.n >= 10) return res.status(429).json({ error: 'Trop de tentatives, réessayez dans une minute' })

  const given = crypto.createHash('sha256').update(String(req.body?.password || '')).digest()
  const real = crypto.createHash('sha256').update(PASSWORD).digest()
  if (!crypto.timingSafeEqual(given, real)) {
    a.n++; attempts.set(ip, a)
    return res.status(401).json({ error: 'Mot de passe incorrect' })
  }
  attempts.delete(ip)
  // Only mark the cookie Secure on a real HTTPS request. Over plain HTTP (e.g. on the
  // local network) a Secure cookie is dropped by the browser, which would break the session.
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https'
  res.setHeader('Set-Cookie', `sid=${SESSION}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${60 * 60 * 24 * 7}${secure ? '; Secure' : ''}`)
  res.json({ ok: true })
})
app.post('/api/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
  res.json({ ok: true })
})
app.get('/api/me', (req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.ip.replace('::ffff:', '')
  res.json({ admin: isAdmin(req), ip })
})

// ---------- admin : photos ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (req, file, cb) => cb(null, token(12) + path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '')),
  }),
  limits: { fileSize: 30 * 1024 * 1024, files: 50 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif|avif)$/.test(file.mimetype)),
})

app.get('/api/photos', requireAdmin, (req, res) => {
  res.json([...db.photos].sort((a, b) => b.createdAt - a.createdAt).map(adminView))
})

app.post('/api/photos', requireAdmin, upload.array('photos'), (req, res) => {
  const added = (req.files || []).map((f) => {
    const p = {
      id: token(8),
      file: f.filename,
      mime: f.mimetype,
      size: f.size,
      title: path.parse(f.originalname).name.replace(/[-_]+/g, ' ').slice(0, 120),
      createdAt: Date.now(),
      shareToken: null,
      sharedAt: null,
    }
    db.photos.push(p)
    return p
  })
  save()
  res.json(added.map(adminView))
})

app.patch('/api/photos/:id', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  if (typeof req.body.title === 'string') p.title = req.body.title.trim().slice(0, 120)
  if (typeof req.body.text === 'string') p.text = req.body.text.trim().slice(0, 20_000)
  if (Object.hasOwn(TYPES, req.body.type)) p.type = req.body.type
  if (req.body.date === null || (Number.isInteger(req.body.date) && Math.abs(req.body.date) <= 8.64e15)) p.date = req.body.date
  save()
  res.json(adminView(p))
})

app.delete('/api/photos/:id', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  fs.rm(path.join(UPLOADS, p.file), { force: true }, () => {})
  db.photos = db.photos.filter((x) => x !== p)
  save()
  res.json({ ok: true })
})

app.post('/api/photos/:id/share', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  if (!p.shareToken) { p.shareToken = token(9); p.sharedAt = Date.now(); save() }
  res.json(adminView(p))
})

app.delete('/api/photos/:id/share', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  p.shareToken = null; p.sharedAt = null
  save()
  res.json(adminView(p))
})

// ---------- apparence ----------
// lookVersion : un thème enregistré depuis le nouveau style est un choix, on n'y touche plus.
if (db.lookVersion !== 2) { db.theme = upgradeTheme(db.theme); db.lookVersion = 2 }
const currentTheme = () => parseTheme(db.theme) || DEFAULT_THEME
app.get('/theme.css', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache')
  // Sans réglage, styles.css s'applique tel quel.
  res.type('css').send(db.theme ? themeCss(currentTheme()) : '')
})
app.get('/site.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache')
  const { name, nameAr, langs, showName, about, aboutAr, contact, legal } = currentTheme()
  res.type('js').send(`window.SITE=${JSON.stringify({ name, nameAr, langs, showName, about, aboutAr, contact, legal, logo: logoUrl() })}`)
})
// Logo : l'adresse change à chaque envoi, pour ne jamais afficher l'ancien depuis le cache.
const logoUrl = () => (db.logo ? `/img/logo?v=${path.parse(db.logo.file).name}` : null)
function setLogo(logo) {
  if (db.logo) fs.rm(path.join(UPLOADS, db.logo.file), { force: true }, () => {})
  if (logo) db.logo = logo
  else delete db.logo
  save()
}
app.get('/img/logo', (req, res) => {
  if (!db.logo) return res.sendStatus(404)
  sendImage(res, db.logo, 'public, max-age=86400')
})
app.put('/api/logo', requireAdmin, upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Format non accepté : choisissez une image PNG, JPG, WebP, AVIF ou GIF' })
  setLogo({ file: req.file.filename, mime: req.file.mimetype })
  res.json({ logo: logoUrl() })
})
app.delete('/api/logo', requireAdmin, (req, res) => {
  setLogo(null)
  res.json({ logo: null })
})
app.get('/api/theme', requireAdmin, (req, res) => res.json(currentTheme()))
app.put('/api/theme', requireAdmin, (req, res) => {
  const theme = parseTheme(req.body)
  if (!theme) return res.status(400).json({ error: 'Réglages invalides' })
  if (!isReadable(theme)) return res.status(400).json({ error: 'Contraste insuffisant entre le texte et le fond' })
  if (Object.keys(DEFAULT_THEME).every((k) => theme[k] === DEFAULT_THEME[k])) delete db.theme
  else db.theme = theme
  save()
  res.json(theme)
})

// ---------- visitor tracking ----------
let visitors = []
const VISITORS_FILE = path.join(DATA, 'visitors.json')

// Load existing visitors data
if (fs.existsSync(VISITORS_FILE)) {
  try {
    const saved = JSON.parse(fs.readFileSync(VISITORS_FILE, 'utf8'))
    if (Array.isArray(saved)) visitors = saved
  } catch { visitors = [] }
}

function saveVisitors() {
  const tmp = VISITORS_FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(visitors, null, 2))
  fs.renameSync(tmp, VISITORS_FILE)
}

// Helper to get real client IP (works with Vite proxy)
function getClientIP(req) {
  // Check X-Forwarded-For first (Vite adds this)
  if (req.headers['x-forwarded-for']) {
    const forwarded = req.headers['x-forwarded-for'].split(',')
    return forwarded[0].trim()
  }
  
  // Fallback to req.ip
  let ip = req.ip.replace('::ffff:', '')
  
  // Handle IPv6 localhost
  if (ip === '::1') {
    // In dev, try to get the real client IP from Vite's forwarded headers
    const viteForwarded = req.headers['x-real-ip'] || req.headers['x-forwarded-for']
    if (viteForwarded) {
      return viteForwarded.split(',')[0].trim()
    }
  }
  
  return ip
}

// Pays et ville ajoutés par Cloudflare (la ville demande l'option « Add visitor location headers »).
function getLocation(req) {
  const country = req.headers['cf-ipcountry']
  const city = req.headers['cf-ipcity']
  return {
    // XX : pays inconnu, T1 : réseau Tor.
    country: /^[A-Z]{2}$/.test(country || '') && country !== 'XX' ? country : null,
    // Node lit les en-têtes en latin1, Cloudflare les envoie en UTF-8.
    city: city ? Buffer.from(city, 'latin1').toString('utf8').slice(0, 100) : null,
  }
}

app.post('/api/track', (req, res) => {
  const { photoToken, consent, geo, ipGeo, name } = req.body || {}
  if (!photoToken) return res.status(400).json({ error: 'Missing photo token' })

  const entry = {
    photoToken,
    ip: getClientIP(req),
    fingerprint: req.body?.fingerprint || null,
    name, // admin-assigned name (optional)
    ...getLocation(req),
    geo: geo || (ipGeo ? { lat: ipGeo.lat, lon: ipGeo.lon, source: 'ip' } : null),
    timestamp: new Date().toISOString(),
  }
  visitors.push(entry)
  saveVisitors()
  res.json({ ok: true, logged: true })
})

app.get('/api/visitors', requireAdmin, (req, res) => {
  res.json([...visitors].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)))
})

// Geo IP : service de géolocalisation IP.
const GEO_IP_API = 'https://ipapi.co/json/'
let _ipGeoCache = null
let _ipGeoTime = 0

app.get('/api/ipgeo', (req, res) => {
  const now = Date.now()
  if (_ipGeoCache && now - _ipGeoTime < 60 * 1000) {
    res.json(_ipGeoCache)
    return
  }
  fetch(GEO_IP_API).then((r) => r.json()).then((data) => {
    if (data.error) return
    _ipGeoCache = { lat: data.latitude, lon: data.longitude, ip: data.ip }
    _ipGeoTime = now
    res.json(_ipGeoCache)
  }).catch(() => res.json({}))
})

// Adresses masquées dans le tableau des visites. Leurs visites restent enregistrées.
app.get('/api/hidden-ips', requireAdmin, (req, res) => res.json(db.hiddenIps || []))
app.put('/api/hidden-ips', requireAdmin, (req, res) => {
  const input = req.body?.ips
  if (!Array.isArray(input) || input.length > 500) return res.status(400).json({ error: 'Liste invalide' })
  const ips = [...new Set(input.map((ip) => String(ip).trim().toLowerCase()).filter(Boolean))]
  const wrong = ips.find((ip) => !isIP(ip))
  if (wrong) return res.status(400).json({ error: `Adresse IP invalide : ${wrong.slice(0, 60)}` })
  db.hiddenIps = ips
  save()
  res.json(ips)
})

// Noms attribués aux fingerprints par l'administrateur.
// stocké dans db.fingerprintNames = { "ABC123": "Jean Dupont" }
const defaultFingerprintNames = {}
if (!db.fingerprintNames) db.fingerprintNames = defaultFingerprintNames
// « null » et « — » : noms vides enregistrés par erreur dans les versions précédentes.
const cleanName = (v) => {
  const name = typeof v === 'string' ? v.trim().slice(0, 60) : ''
  return name && name !== 'null' && name !== '—' ? name : null
}
for (const [k, v] of Object.entries(db.fingerprintNames)) db.fingerprintNames[k] = cleanName(v)

app.get('/api/fingerprint-names', requireAdmin, (req, res) => res.json(db.fingerprintNames))
app.put('/api/fingerprint-names', requireAdmin, (req, res) => {
  const input = req.body?.names
  if (!input || typeof input !== 'object') return res.status(400).json({ error: 'Format invalide' })
  db.fingerprintNames = Object.fromEntries(
    Object.entries(input).map(([k, v]) => [k, cleanName(v)]),
  )
  save()
  res.json(db.fingerprintNames)
})

// URLs ciblées par le prompt de localisation
const defaultLocationPrompts = []
if (!db.locationPrompts) db.locationPrompts = defaultLocationPrompts

app.get('/api/location-prompts', requireAdmin, (req, res) => res.json(db.locationPrompts))
app.put('/api/location-prompts', requireAdmin, (req, res) => {
  const input = req.body?.prompts
  if (!Array.isArray(input)) return res.status(400).json({ error: 'Format invalide' })
  db.locationPrompts = [...new Set(input.filter((p) => typeof p === 'string' && p.trim()))].map((p) => p.trim())
  save()
  res.json(db.locationPrompts)
})

// ---------- liens prives ----------
// privateToken : token unique et aleatoire pour les liens prives (non affiches sur le site).
const byPrivateToken = (t) => db.photos.find((p) => p.privateToken && p.privateToken === t)
const privateView = (p) => ({
  token: p.privateToken,
  title: p.title,
  text: p.text || '',
  type: p.type || DEFAULT_TYPE,
  publishedAt: p.date ?? p.sharedAt ?? p.createdAt,
  src: `/img/pr/${p.privateToken}`,
})

app.get('/api/private-links', requireAdmin, (req, res) => {
  res.json(db.photos.filter((p) => p.privateToken).map((p) => ({ ...privateView(p), id: p.id })))
})

// Gere un nouveau lien prive pour une photo.
app.post('/api/private-links/:id', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  if (!p.privateToken) { p.privateToken = token(20); save() }
  res.json({ ...privateView(p), id: p.id })
})

// Revoque un lien prive.
app.delete('/api/private-links/:id', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.status(404).json({ error: 'Introuvable' })
  p.privateToken = null
  save()
  res.json({ ok: true })
})

// ---------- public ----------
app.get('/api/public', (req, res) => {
  res.json(db.photos.filter((p) => p.shareToken).sort((a, b) => (b.date ?? b.sharedAt) - (a.date ?? a.sharedAt) || b.sharedAt - a.sharedAt).map(publicView))
})
app.get('/api/s/:token', (req, res) => {
  const p = byToken(req.params.token)
  if (!p) return res.status(404).json({ error: 'Ce lien n’existe pas ou a été révoqué' })
  res.json(publicView(p))
})

// Contenu d'un lien privé : accessible à qui possède le lien, même si la publication n'est pas sur le site.
app.get('/api/pb/:token', (req, res) => {
  const p = byPrivateToken(req.params.token)
  if (!p) return res.status(404).json({ error: 'Ce lien n’existe pas ou a été révoqué' })
  res.setHeader('Cache-Control', 'no-store')
  res.json(privateView(p))
})

// ---------- fichiers image ----------
function sendImage(res, p, cache) {
  res.setHeader('Content-Type', p.mime)
  res.setHeader('Cache-Control', cache)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.sendFile(path.join(UPLOADS, p.file))
}
app.get('/img/s/:token', (req, res) => {
  const p = byToken(req.params.token)
  if (!p) return res.sendStatus(404)
  sendImage(res, p, 'public, max-age=300')
})

// Image d'un lien prive.
app.get('/img/pr/:token', (req, res) => {
  const p = byPrivateToken(req.params.token)
  if (!p) return res.sendStatus(404)
  sendImage(res, p, 'private, max-age=3600')
})

app.get('/img/a/:id', requireAdmin, (req, res) => {
  const p = find(req.params.id)
  if (!p) return res.sendStatus(404)
  sendImage(res, p, 'private, max-age=3600')
})

// ---------- front en production ----------
if (PROD) {
  const dist = path.join(ROOT, 'dist')
  const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

  const pageHtml = () => {
    const name = esc(currentTheme().name)
    return template
      .replace(/<title>[^<]*<\/title>/, () => `<title>${name} — L’actualité</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, (m, start) => `${start}Les derniers articles et les images de ${name}.`)
  }

  // Social link preview (Open Graph) for a shared photo — so WhatsApp, Messages, etc.
  // show the picture. Only works for a public photo, and only if the crawler can reach
  // this server (a public URL with a trusted certificate — not a localhost/LAN address).
  app.get('/p/:token', (req, res, next) => {
    const p = byToken(req.params.token)
    if (!p) return next()
    // Honor the tunnel/proxy's public address so previews point to the public URL.
    const host = req.get('x-forwarded-host') || req.get('host')
    const proto = (req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim()
    const base = `${proto}://${host}`
    const title = esc(p.title || 'Photo')
    const img = `${base}/img/s/${p.shareToken}`
    const tags = `
    <meta property="og:type" content="website">
    <meta property="og:title" content="${title}">
    <meta property="og:image" content="${img}">
    <meta property="og:url" content="${base}/p/${p.shareToken}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:image" content="${img}">
  </head>`
    // Fonctions de remplacement : un « $ » dans le titre ne doit pas être interprété.
    res.send(pageHtml()
      .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
      .replace(/\s*<meta name="description"[^>]*>/, '')
      .replace('</head>', () => tags))
  })

  // Lien privé : même aperçu, mais jamais indexé par les moteurs de recherche.
  app.get('/pb/:token', (req, res, next) => {
    const p = byPrivateToken(req.params.token)
    if (!p) return next()
    const proto = (req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim()
    const base = `${proto}://${req.get('x-forwarded-host') || req.get('host')}`
    const title = esc(p.title || 'Photo')
    const tags = `
    <meta name="robots" content="noindex, nofollow">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${title}">
    <meta property="og:image" content="${base}/img/pr/${p.privateToken}">
    <meta name="twitter:card" content="summary_large_image">
  </head>`
    res.setHeader('Cache-Control', 'no-store')
    res.send(pageHtml()
      .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
      .replace(/\s*<meta name="description"[^>]*>/, '')
      .replace('</head>', () => tags))
  })

  app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true }))
  app.get('*', (req, res) => res.send(pageHtml()))
}

app.use((err, req, res, next) => {
  res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 500).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Fichier trop volumineux (30 Mo max)' : 'Erreur serveur' })
})

// HTTPS if a certificate is present in certs/.
const KEY_FILE = path.join(ROOT, 'certs', 'key.pem')
const CERT_FILE = path.join(ROOT, 'certs', 'cert.pem')
// HTTP_ONLY=1 forces plain HTTP (used behind a tunnel like ngrok, which adds HTTPS itself).
const useHttps = !process.env.HTTP_ONLY && fs.existsSync(KEY_FILE) && fs.existsSync(CERT_FILE)

const onReady = () => {
  const proto = useHttps ? 'https' : 'http'
  console.log(`Galerie prête sur ${proto}://localhost:${PORT}`)
  if (!process.env.ADMIN_PASSWORD) console.log('⚠  Mot de passe admin par défaut : "admin" (définissez ADMIN_PASSWORD)')
}

const server = (useHttps
  ? https.createServer({ key: fs.readFileSync(KEY_FILE), cert: fs.readFileSync(CERT_FILE) }, app).listen(PORT, onReady)
  : app.listen(PORT, onReady)
).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✖ Le port ${PORT} est déjà utilisé (un autre serveur de la galerie tourne peut-être).`)
    console.error(`  Arrêtez-le, ou lancez avec un autre port : PORT=4318 npm run dev (et adaptez vite.config.js)`)
  } else console.error(err)
  process.exit(1)
})

// Save visitors data on shutdown
process.on('SIGINT', () => {
  saveVisitors()
  server.close(() => process.exit(0))
})
process.on('SIGTERM', () => {
  saveVisitors()
  server.close(() => process.exit(0))
})
