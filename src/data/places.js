// Places in Sri Lanka the drone map knows by name.
// If an Aerial work has no latitude/longitude, the map looks for its Location here,
// so typing "Ella" or "Mirissa beach" in the admin page is enough to get a pin.
// (Exact numbers in the admin page always win.)
const PLACES = {
  colombo: [6.9271, 79.8612], kandy: [7.2906, 80.6337], galle: [6.0535, 80.221], matale: [7.4675, 80.6234],
  sigiriya: [7.957, 80.7603], dambulla: [7.8742, 80.6511], 'nine arches': [6.8768, 81.0608], ella: [6.8667, 81.0466],
  'nuwara eliya': [6.9497, 80.7891], mirissa: [5.9483, 80.4716], unawatuna: [6.0108, 80.2489], hikkaduwa: [6.1395, 80.1063],
  bentota: [6.421, 80.006], negombo: [7.2008, 79.8737], jaffna: [9.6615, 80.0255], trincomalee: [8.5874, 81.2152],
  'arugam bay': [6.84, 81.836], arugam: [6.84, 81.836], batticaloa: [7.731, 81.6747], pasikudah: [7.9293, 81.561],
  anuradhapura: [8.3114, 80.4037], polonnaruwa: [7.9403, 81.0188], kurunegala: [7.4863, 80.3647], badulla: [6.9934, 81.055],
  ratnapura: [6.6828, 80.3992], haputale: [6.7656, 80.951], 'lipton': [6.7926, 81.003], 'horton plains': [6.802, 80.807],
  'adams peak': [6.8096, 80.4994], 'sri pada': [6.8096, 80.4994], 'sripada': [6.8096, 80.4994], knuckles: [7.45, 80.78],
  riverston: [7.526, 80.73], rattota: [7.52, 80.68], laggala: [7.61, 80.75], yala: [6.3728, 81.5216], udawalawe: [6.474, 80.8987],
  kalpitiya: [8.233, 79.76], mihintale: [8.351, 80.504], kitulgala: [6.9891, 80.418], hatton: [6.8916, 80.5955],
  tangalle: [6.024, 80.794], matara: [5.9549, 80.555], weligama: [5.975, 80.429], kalutara: [6.5854, 79.9607],
  gampaha: [7.0873, 80.0144], kegalle: [7.2513, 80.3464], peradeniya: [7.269, 80.597], hambantota: [6.1241, 81.1185],
  mannar: [8.981, 79.9044], vavuniya: [8.7514, 80.4971], mullaitivu: [9.2671, 80.8142], ampara: [7.2975, 81.682],
  monaragala: [6.8728, 81.3507], puttalam: [8.0362, 79.8283], chilaw: [7.5758, 79.7953], wilpattu: [8.456, 80.014],
  minneriya: [8.035, 80.899], ambewela: [6.879, 80.805], pidurutalagala: [7.0008, 80.7733], koggala: [5.99, 80.33],
  'pigeon island': [8.7228, 81.2075], nilaveli: [8.6967, 81.1886], kalkudah: [7.9167, 81.5667], kantale: [8.35, 81.0],
  welimada: [6.9033, 80.9136], bandarawela: [6.8295, 80.9871], belihuloya: [6.7167, 80.7667], 'bambarakanda': [6.7745, 80.8268],
  'diyaluma': [6.7347, 81.0336], 'ravana': [6.8423, 81.0539], 'ritigala': [8.115, 80.65], 'yapahuwa': [7.82, 80.31],
  'kumana': [6.53, 81.68], 'gal oya': [7.23, 81.43], 'victoria': [7.24, 80.79], 'randenigala': [7.21, 80.92],
}

const norm = (s) => String(s || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()

export function findPlace(location) {
  const loc = norm(location)
  if (!loc) return null
  // longest name first, so "nuwara eliya" wins over "ella"
  for (const key of Object.keys(PLACES).sort((a, b) => b.length - a.length)) {
    if (new RegExp(`\\b${key}\\b`).test(loc)) return PLACES[key]
  }
  return null
}
