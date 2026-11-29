// Kulara's work. Edit it from the admin page (/admin), or the files in /src/content/works/.
import { list } from './_content'

export const CATEGORIES = ['All', 'Weddings', 'Pre-shoots', 'Events', 'Photoshoots', 'Aerial', 'Nature']

export const WORKS = list(import.meta.glob('../content/works/*.json', { eager: true })).map((w) => ({
  ...w,
  photos: w.photos?.length ? w.photos : [w.image],
  gps: w.lat != null && w.lng != null ? [Number(w.lat), Number(w.lng)] : null,
}))
