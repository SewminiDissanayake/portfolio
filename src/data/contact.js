// Contact details — edit from the admin page (/admin), or /src/content/site/contact.json.
import { rel } from './_content'
import contact from '../content/site/contact.json'

export const CONTACT = { ...rel(contact), formspreeId: contact.formspreeId || null, socials: contact.socials ?? [] }
