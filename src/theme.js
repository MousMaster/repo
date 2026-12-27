// Nom et thème du site, réglables depuis l'administration. Partagé par le navigateur et le serveur.

export const FONTS = {
  classique: ['Classique (Alegreya)', "'Alegreya Variable', 'Noto Naskh Arabic Variable', Charter, Georgia, serif"],
  moderne: ['Moderne (sans empattement)', "ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"],
  arrondie: ['Arrondie (Readex Pro)', "'Readex Pro Variable', ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, system-ui, sans-serif"],
}

export const NAME_MAX = 40
// Textes facultatifs (nom en arabe, pied de page) et leur longueur maximale.
export const TEXT_MAX = { nameAr: NAME_MAX,  about: 400, aboutAr: 400, contact: 400, legal: 160 }
// Langues proposées aux visiteurs. Une seule langue : le bouton de choix disparaît.
export const LANGS = { both: 'Français et arabe', fr: 'Français seulement', ar: 'Arabe seulement' }
export const DEFAULT_THEME = {
  about: 'L’actualité en articles, entretiens, portraits et images.',
  aboutAr: 'الأخبار في مقالات ومقابلات وشخصيات وصور.',
  contact: '', legal: '',
  name: 'Lumière', nameAr: '', langs: 'both', showName: true, accent: '#0b5a3c', bg: '#ffffff', text: '#10241b', font: 'arrondie', radius: 24,
}

// Apparence d'origine des versions précédentes : jamais personnalisée, elle suit le nouveau style.
const OLD_LOOK = { accent: '#ffd21f', bg: '#ffffff', text: '#14171a', font: 'classique', radius: 4 }
export function upgradeTheme(theme) {
  if (!theme || !Object.keys(OLD_LOOK).every((k) => theme[k] === OLD_LOOK[k])) return theme
  return { ...theme, ...Object.fromEntries(Object.keys(OLD_LOOK).map((k) => [k, DEFAULT_THEME[k]])) }
}

const HEX = /^#[0-9a-f]{6}$/i
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
// Mélange : « amount » de la couleur a dans la couleur b.
const mix = (a, b, amount) => {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round(v * amount + y[i] * (1 - amount)).toString(16).padStart(2, '0')).join('')
}
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
// Couleur de texte la plus lisible sur un aplat de la couleur d'accent.
const onAccent = (t) => {
  const best = (colors) => colors.sort((a, b) => contrast(b, t.accent) - contrast(a, t.accent))[0]
  const own = best([t.text, t.bg])
  return contrast(own, t.accent) >= 4.5 ? own : best(['#000000', '#ffffff'])
}
export const isReadable = (theme) => contrast(theme.text, theme.bg) >= 4.5

// Renvoie un thème sûr, ou null si une valeur est invalide (elles finissent dans une feuille de style).
export function parseTheme(input) {
  const t = { ...DEFAULT_THEME, ...input }
  const name = typeof t.name === 'string' ? t.name.trim() : ''
  const texts = Object.entries(TEXT_MAX).map(([key, max]) => [key, typeof t[key] === 'string' && t[key].length <= max ? t[key].trim() : null])
  const valid = texts.every(([, v]) => v !== null) && name && name.length <= NAME_MAX && [t.accent, t.bg, t.text].every((c) => typeof c === 'string' && HEX.test(c))
    && Object.hasOwn(LANGS, t.langs) && typeof t.showName === 'boolean' && Object.hasOwn(FONTS, t.font) && Number.isInteger(t.radius) && t.radius >= 0 && t.radius <= 24
  return valid ? { ...Object.fromEntries(texts), name, langs: t.langs, showName: t.showName, accent: t.accent, bg: t.bg, text: t.text, font: t.font, radius: t.radius } : null
}

export function themeVars(t) {
  const dark = luminance(t.bg) < 0.18
  return {
    '--accent': t.accent,
    '--on-accent': onAccent(t),
    '--bg': t.bg,
    '--text': t.text,
    '--bg-2': mix(t.text, t.bg, 0.06),
    '--line': mix(t.text, t.bg, 0.18),
    '--muted': mix(t.text, t.bg, 0.75),
    '--danger': dark ? '#ff8a80' : '#b3261e',
    '--ok': dark ? '#7ddc9a' : '#1c7a3e',
    '--serif': FONTS[t.font][1],
    '--radius': `${t.radius}px`,
    'color-scheme': dark ? 'dark' : 'light',
  }
}

// « html:root » l'emporte sur le « :root » de styles.css, quel que soit l'ordre de chargement.
export const themeCss = (t) => `html:root{${Object.entries(themeVars(t)).map(([k, v]) => `${k}:${v}`).join(';')}}`
