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
    locale: 'fr-FR', back: 'Retour à la une', download: 'Télécharger la photo', copy: 'Copier le lien', copied: 'Lien copié',
    read: (n) => `${n} min de lecture`,
    open: 'Lire l’article',
    kinds: { article: 'Article', entretien: 'Entretien', personnalite: 'Personnalité' },
  },
  ar: {
    locale: 'ar-u-nu-latn', back: 'العودة إلى الصفحة الرئيسية', download: 'تنزيل الصورة', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط',
    read: (n) => `مدة القراءة: ${n} د`,
    open: 'اقرأ المقال',
    kinds: { article: 'مقال', entretien: 'مقابلة', personnalite: 'شخصية' },
  },
}

export const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 200))

// Premier paragraphe de l'article, pour les aperçus (à défaut, le texte sans ses marqueurs).
export function excerpt(text) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  const first = blocks.find((b) => !/^(##|>|[-•])\s*/.test(b)) || blocks[0] || ''
  return first.replace(/^(##|>|[-•])\s*/gm, '')
}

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
