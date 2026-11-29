// Media Unit + client promotions — edit from the admin page (/admin), or /src/content/site/media.json.
import { rel } from './_content'
import media from '../content/site/media.json'

const m = rel(media)
export const MEDIA_UNIT = { ...m.mediaUnit, stats: m.mediaUnit.stats ?? [], clips: m.mediaUnit.clips ?? [] }
export const PROMOTIONS = { ...m.promotions, reels: m.promotions.reels ?? [], clients: m.promotions.clients ?? [] }
