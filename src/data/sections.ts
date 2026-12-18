// The sections of the app's wall, in the order of Section::ALL. A section links to its page once the page exists
// (`page`); until then its poster on the wall and in "Et le reste de la maison" is not a link.
export interface Section {
  key: string
  title: string
  ink: string
  drawing: string
  // One line for the small posters at the bottom of a section page.
  short: string
  page?: string
}

export const sections: Section[] = [
  {
    key: "agenda", title: "Agenda", ink: "blue", drawing: "calendar", short: "Arrête d’y penser.",
    page: "/agenda/"
  },
  {
    key: "plants", title: "Plantes", ink: "green", drawing: "monstera", short: "L’arrosage, au bon moment.",
    page: "/plantes/"
  },
  {
    key: "house", title: "Maison", ink: "lilac", drawing: "house", short: "Tout le monde participe.",
    page: "/maison/"
  },
  {
    key: "shopping", title: "Courses", ink: "pink", drawing: "cart", short: "À jour chez tous.",
    page: "/courses/"
  },
  {
    key: "equipment", title: "Équipements", ink: "sky", drawing: "wrench", short: "Le mode d’emploi de chacun.",
    page: "/equipements/"
  },
  {
    key: "kitchen", title: "Cuisine", ink: "coral", drawing: "pot", short: "Les recettes qu’on refait.",
    page: "/cuisine/"
  },
  {
    key: "infos", title: "Infos", ink: "cream", drawing: "note", short: "Les codes, à l’abri.",
    page: "/infos/"
  },
  {
    key: "addresses", title: "Adresses", ink: "orange", drawing: "book", short: "Un geste pour appeler.",
    page: "/adresses/"
  },
  {
    key: "trust", title: "Tes données", ink: "navy", drawing: "sliders", short: "Ce que chacun voit.",
    page: "/confiance/"
  }
]

export const sectionByKey = (key: string): Section => {
  const section = sections.find((candidate) => candidate.key === key)
  if (!section) throw new Error(`Unknown section: ${key}`)
  return section
}