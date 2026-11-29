// Helpers for reading the content files in /src/content (edited from the /admin page).

// The admin page saves file paths like "/uploads/photo.webp". The components add the
// site's base path themselves, so strip the leading "/" from every file path.
export function rel(v) {
  if (typeof v === 'string') return /^\/[^/].*\.\w{2,5}$/.test(v) ? v.slice(1) : v
  if (Array.isArray(v)) return v.map(rel)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rel(x)]))
  return v
}

// Turn a folder of JSON files (from import.meta.glob) into a sorted list.
// Each item gets an `id` from its file name. Smaller `order` first; items with no order
// (new ones added from the admin page) come first, newest year first.
export function list(files) {
  return Object.entries(files)
    .map(([path, mod]) => ({ id: path.split('/').pop().replace(/\.json$/, ''), ...rel(mod.default ?? mod) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.year ?? 0) - (a.year ?? 0))
}

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
