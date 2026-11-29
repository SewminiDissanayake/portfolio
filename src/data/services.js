// Services & prices — edit from the admin page (/admin), or the files in /src/content/services/.
import { list, rel, slug } from './_content'
import contact from '../content/site/contact.json'

export const WHATSAPP = String(contact.whatsapp || '').replace(/\D/g, '')

export const SERVICES = list(import.meta.glob('../content/services/*.json', { eager: true })).map((s) => ({
  ...s,
  price: s.price ?? null,
  includes: s.includes ?? [],
  addons: (s.addons ?? []).map((a) => ({ ...a, id: slug(a.name) })),
}))

export const STEPS = rel(contact.steps ?? [])
