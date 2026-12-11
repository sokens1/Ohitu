/** Format français (DESIGN_SPEC §1.6) : `10,71 %`, `1 742`, `12 août 2026`. */

/** Espace insécable avant le signe %. */
export const NBSP = ' ';

export const frInt = (n: number | null | undefined): string =>
  n == null || !Number.isFinite(n) ? '—' : Math.round(n).toLocaleString('fr-FR');

/** Pourcentage à 2 décimales : `47,59 %`. */
export const frPct2 = (p: number | null | undefined): string =>
  p == null || !Number.isFinite(p) ? '—' : `${p.toFixed(2).replace('.', ',')}${NBSP}%`;

/** Pourcentage court à 1 décimale : `47,6 %`. */
export const frPct1 = (p: number | null | undefined): string =>
  p == null || !Number.isFinite(p) ? '—' : `${p.toFixed(1).replace('.', ',')}${NBSP}%`;

/** Pourcentage des cartes : entier si rond (`60 %`), sinon 1 décimale (`47,6 %`). Cf. `pctTxt` de la maquette. */
export const frPctCard = (p: number): string =>
  `${Math.round(p * 10) / 10 === Math.round(p) ? String(Math.round(p)) : p.toFixed(1).replace('.', ',')}${NBSP}%`;

const parseDate = (d?: string | null): Date | null => {
  if (!d) return null;
  const x = new Date(d.length === 10 ? `${d}T12:00:00` : d);
  return Number.isNaN(x.getTime()) ? null : x;
};

/** `12 août 2026` */
export const frDate = (d?: string | null): string | undefined => {
  const x = parseDate(d);
  return x ? x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : undefined;
};

const MONTHS_SHORT = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];

/** Calendrier de carte : Août / 12 / 2026. */
export const calendarOf = (d?: string | null): { top: string; day: string; year: string } | null => {
  const x = parseDate(d);
  return x ? { top: MONTHS_SHORT[x.getMonth()], day: String(x.getDate()), year: String(x.getFullYear()) } : null;
};

export const plural = (k: number, one: string, many: string) => `${k} ${k > 1 ? many : one}`;

/** Normalisation pour la recherche (§5.3). */
export const norm = (s: unknown): string =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
