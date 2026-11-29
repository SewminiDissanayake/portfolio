// "The Lab" — edit from the admin page (/admin), or the files in /src/content/lab/.
import { list, rel } from './_content'
import about from '../content/site/about.json'

export const STUDY = rel(about.study)

export const LAB_TYPES = [
  { key: 'all', label: 'All' },
  { key: 'rebranding', label: 'Rebranding' },
  { key: 'film', label: 'Short films' },
  { key: 'videography', label: 'Videography' },
  { key: 'animation', label: 'Animation' },
]

export const LAB = list(import.meta.glob('../content/lab/*.json', { eager: true }))
