import { createContext, useContext, useState } from 'react'

// Textes de l'interface publique. Les articles s'affichent dans la langue où ils sont écrits.
export const TEXTS = {
  fr: {
    dir: 'ltr', locale: 'fr-FR',
    sections: {
      home: 'À la une', article: 'Articles', entretien: 'Entretiens', personnalite: 'Personnalités',
      images: 'En images', search: 'Recherche',
    },
    empty: {
      home: 'Aucune publication pour le moment', article: 'Aucun article pour le moment', entretien: 'Aucun entretien pour le moment',
      personnalite: 'Aucune personnalité pour le moment', images: 'Aucune image pour le moment',
    },
    nav: 'Rubriques', readAlso: 'À lire aussi', seeAll: 'Tout voir', back: 'Retour à la une',
    notFound: 'Page introuvable', untitled: 'Sans titre', loading: 'Chargement…',
    loadError: 'Impossible de charger les publications', retry: 'Réessayer',
    gone: 'Article indisponible', goneText: 'Cet article n’existe pas ou n’est plus public.',
    searchHint: 'Un mot du titre ou du texte', searchLabel: 'Rechercher une publication',
    results: (n) => (n ? `${n} résultat${n > 1 ? 's' : ''}` : 'Aucun résultat'),
    link: 'Lien ↗', previous: 'Précédente', next: 'Suivante', close: 'Fermer',
    footer: 'Pied de page', contact: 'Contact', rights: (year, name) => `© ${year} ${name}. Tous droits réservés.`,
  },
  ar: {
    dir: 'rtl', locale: 'ar-u-nu-latn',
    sections: {
      home: 'الرئيسية', article: 'مقالات', entretien: 'مقابلات', personnalite: 'شخصيات',
      images: 'صور', search: 'بحث',
    },
    empty: {
      home: 'لا توجد منشورات حاليًا', article: 'لا توجد مقالات حاليًا', entretien: 'لا توجد مقابلات حاليًا',
      personnalite: 'لا توجد شخصيات حاليًا', images: 'لا توجد صور حاليًا',
    },
    nav: 'الأقسام', readAlso: 'اقرأ أيضًا', seeAll: 'عرض الكل', back: 'العودة إلى الصفحة الرئيسية',
    notFound: 'الصفحة غير موجودة', untitled: 'بدون عنوان', loading: 'جارٍ التحميل…',
    loadError: 'تعذّر تحميل المنشورات', retry: 'إعادة المحاولة',
    gone: 'المقال غير متاح', goneText: 'هذا المقال غير موجود أو لم يعد منشورًا.',
    searchHint: 'كلمة من العنوان أو النص', searchLabel: 'البحث عن منشور',
    results: (n) => (n ? `عدد النتائج: ${n}` : 'لا توجد نتائج'),
    link: 'الرابط ↗', previous: 'السابقة', next: 'التالية', close: 'إغلاق',
    footer: 'تذييل الصفحة', contact: 'اتصل بنا', rights: (year, name) => `© ${year} ${name}. جميع الحقوق محفوظة.`,
  },
}

const KEY = 'lumiere-lang'

// Choix enregistré, sinon la langue du navigateur.
export function useLangChoice() {
  const [lang, setLang] = useState(() => {
    let saved
    try { saved = localStorage.getItem(KEY) } catch {}
    return Object.hasOwn(TEXTS, saved || '') ? saved : navigator.language?.startsWith('ar') ? 'ar' : 'fr'
  })
  const choose = (value) => {
    try { localStorage.setItem(KEY, value) } catch {}
    setLang(value)
  }
  return [lang, choose]
}

export const Lang = createContext('fr')
export const useLang = () => useContext(Lang)
export const useText = () => TEXTS[useLang()]
