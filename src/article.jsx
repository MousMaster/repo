// Langue et mise en forme des articles.

// Un article est arabe si son texte (ou, sans texte, son titre) contient surtout des lettres arabes.
export function isArabic(title = '', text = '') {
  const s = text.trim() || title
  const ar = (s.match(/\p{Script=Arabic}/gu) || []).length
  const latin = (s.match(/\p{Script=Latin}/gu) || []).length
  return ar > latin
}

export const LABELS = {
  fr: {
    locale: 'fr-FR', all: 'Toutes les photos', back: 'Retour à la galerie', download: 'Télécharger la photo',
    read: (n) => `${n} min de lecture`,
  },
  ar: {
    locale: 'ar-u-nu-latn', all: 'كل الصور', back: 'العودة إلى المعرض', download: 'تنزيل الصورة',
    read: (n) => `مدة القراءة: ${n} د`,
  },
}

export const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 200))

// Blocs séparés par une ligne vide. « ## » = intertitre, « > » = citation, « - » = liste.
export function ArticleText({ text }) {
  return text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((block, i) => {
    const lines = block.split('\n').map((l) => l.trim())
    if (lines.length === 1 && /^##\s+/.test(block)) return <h2 key={i}>{block.replace(/^##\s+/, '')}</h2>
    if (lines.every((l) => /^>\s*/.test(l))) {
      return <blockquote key={i}>{lines.map((l) => l.replace(/^>\s*/, '')).join('\n')}</blockquote>
    }
    if (lines.every((l) => /^[-•]\s+/.test(l))) {
      return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.replace(/^[-•]\s+/, '')}</li>)}</ul>
    }
    return <p key={i}>{block}</p>
  })
}
