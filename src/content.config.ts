import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

// The advice articles (src/content/conseils/*.md): one question people search for, answered, then the section of the
// app that remembers it. Each one says what it relies on; read it again before changing a figure.
const conseils = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/conseils" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    // The key of the section it leads to (src/data/sections.ts).
    section: z.string(),
    published: z.coerce.date()
  })
})

export const collections = { conseils }