// Page text (headings, intros, buttons, hero photo) — edit from the admin page (/admin)
// under "Site details → Page text", or /src/content/site/pages.json.
import { rel } from './_content'
import pages from '../content/site/pages.json'

export const PAGES = rel(pages)
