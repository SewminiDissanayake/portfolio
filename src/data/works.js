// Kulara's work. Edit it from the admin page (/admin), or the files in /src/content/works/.
import { list } from './_content'
import { findPlace } from './places'

export const CATEGORIES = ['All', 'Weddings', 'Pre-shoots', 'Events', 'Photoshoots', 'Aerial', 'Nature']

export const WORKS = list(import.meta.glob('../content/works/*.json', { eager: true })).map((w) => ({
  ...w,
  photos: w.photos?.length ? w.photos : [w.image],
  // exact numbers from the admin page, or else the place name ("Ella", "Mirissa beach"…)
  gps: w.lat != null && w.lng != null && w.lat !== '' && w.lng !== '' ? [Number(w.lat), Number(w.lng)] : w.category === 'Aerial' ? findPlace(w.location) : null,
}))
