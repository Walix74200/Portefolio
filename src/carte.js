// Repère commun au script de relief et au site. Unité : le kilomètre.
// Le domaine est un rectangle orienté du Léman (devant) vers le Mont-Blanc (au fond) :
// x vers la droite quand on regarde le Mont-Blanc, z vers le spectateur.
export const DOMAINE = { lon: 6.731, lat: 46.1156, cap: 161.8, largeur: 104, longueur: 96, nx: 1248, nz: 1152 };
export const PARCELLE = { cote: 7, n: 560 }; // relief détaillé d'un sommet, orienté au nord

const rad = Math.PI / 180;
const KM_LAT = 111.19;
const KM_LON = 111.32 * Math.cos(DOMAINE.lat * rad);
export const CAP = DOMAINE.cap * rad;
const s = Math.sin(CAP), c = Math.cos(CAP);

/** Longitude, latitude vers x, z du domaine. */
export function versDomaine(lon, lat) {
  const e = (lon - DOMAINE.lon) * KM_LON, n = (lat - DOMAINE.lat) * KM_LAT;
  return [e * c - n * s, -(e * s + n * c)];
}

/** x, z du domaine vers longitude, latitude. */
export function versLonLat(x, z) {
  const e = x * c - z * s, n = -x * s - z * c;
  return [DOMAINE.lon + e / KM_LON, DOMAINE.lat + n / KM_LAT];
}
