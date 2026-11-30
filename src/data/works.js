// Kulara's work. Edit it from the admin page (/admin), or the files in /src/content/works/.
import { list } from './_content'
import { findPlace } from './places'

import cats from '../content/site/categories.json'

// Categories come from the admin page (Site details → Work categories).
export const CATEGORY_INFO = Object.fromEntries((cats.categories || []).map((c) => [c.name, c]))
// categories whose work shows on the drone map
export const isDrone = (category) => !!CATEGORY_INFO[category]?.drone

export const WORKS = list(import.meta.glob('../content/works/*.json', { eager: true })).map((w) => ({
  ...w,
  photos: w.photos?.length ? w.photos : [w.image],
  // exact numbers from the admin page, or else the place name ("Ella", "Mirissa beach"…)
  gps: w.lat != null && w.lng != null && w.lat !== '' && w.lng !== '' ? [Number(w.lat), Number(w.lng)] : isDrone(w.category) ? findPlace(w.location) : null,
}))

// the dial + filter list: everything from the admin list, plus any category a work still uses
// (so renaming a category never makes work disappear)
export const CATEGORIES = ['All', ...new Set([...(cats.categories || []).map((c) => c.name), ...WORKS.map((w) => w.category)])].filter(Boolean)
