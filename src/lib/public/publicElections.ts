/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Catalogue public des élections (DESIGN_SPEC §5.1) branché sur Supabase.
 * - En cours / À venir : affichées dès qu'elles sont visibles publiquement.
 * - Terminées : affichées seulement si leurs résultats sont publiés (règle existante).
 * Les voix et sièges viennent de loadElectionResults (mêmes calculs que la page résultats).
 */
import { supabase } from '@/lib/supabase';
import { isElectionPublishedForPublic, isElectionVisibleOnPublic } from '@/utils/electionVisibility';
import { isProfessionalElection } from '@/utils/electionCalculations';
import { loadElectionResults, type LoadedElectionResults } from './loadElectionResults';
import { calendarOf, frDate, norm } from './format';
import { ORG_LOGOS, rankColor, type ElectionStatus } from './tokens';

export interface PublicUnion {
  name: string;
  votes: number;
  seats: number;
  pct: number;
  rank: number;
  color: string;
  textColor: string;
  logo?: string;
  colleges: string[];
}

export interface PublicElection {
  id: string;
  slug: string;
  href: string;
  status: ElectionStatus;
  isPro: boolean;
  org?: string;
  orgFull?: string;
  orgLogo?: string;
  tour?: string; // « 1er tour » / « 2nd tour »
  kind?: string; // « Délégués du Personnel »
  round?: string; // « 2nd tour · Délégués du Personnel »
  title: string;
  date?: string; // « 12 août 2026 »
  calendar: { top: string; day: string; year: string } | null;
  sortTime: number;
  seatsTotal?: number;
  unions: PublicUnion[];
  exprimes?: number;
  participation?: number;
  countedPct?: number; // avancement du dépouillement en sièges (pro) ou en bureaux
  isLatest: boolean;
  featured: boolean;
}

export const toStatus = (raw: string | null | undefined): ElectionStatus => {
  const s = norm(raw);
  if (s.includes('en cours')) return 'live';
  if (s.includes('planif') || s.includes('venir') || s.includes('prepar') || s.includes('brouillon')) return 'soon';
  return 'done';
};

const tourOf = (title: string): string | undefined => {
  const t = norm(title);
  if (/\b(2nd|2e|2eme|second|seconde|deuxieme)\s+tour\b/.test(t)) return '2nd tour';
  if (/\b(1er|1re|premier)\s+tour\b/.test(t)) return '1er tour';
  return undefined;
};

export async function fetchCatalogRows(): Promise<any[]> {
  const withOrg = await supabase
    .from('elections')
    .select('*, enterprises(name)')
    .order('election_date', { ascending: false });
  const rows = withOrg.error
    ? (await supabase.from('elections').select('*').order('election_date', { ascending: false })).data || []
    : withOrg.data || [];
  return rows.filter((e: any) => {
    if (!isElectionVisibleOnPublic(e)) return false;
    const st = toStatus(e.status);
    return st === 'done' ? isElectionPublishedForPublic(e) : true;
  });
}

/**
 * Nom court de l'organisation : `enterprises.name` est le nom officiel complet
 * (« Société d'Énergie et d'Eau du Gabon »). Si le sigle formé par ses initiales (SEEG)
 * figure dans le titre de l'élection, on l'affiche comme le font les maquettes.
 */
export const orgShortName = (name: string | undefined, title: string): string | undefined => {
  if (!name) return undefined;
  const words = name.replace(/\b[dl]['’]/gi, '').split(/[\s-]+/).filter((w) => /^\p{Lu}/u.test(w));
  const acronym = norm(words.map((w) => w[0]).join('')).toUpperCase();
  if (acronym.length >= 2 && acronym.length < name.length && new RegExp(`\\b${acronym}\\b`, 'i').test(norm(title))) return acronym;
  return name;
};

/** Ligne `elections` (+ `enterprises(name)`) + résultats chargés → modèle public commun (cartes, page résultats). */
export function toPublicElection(e: any, r: LoadedElectionResults): PublicElection {
  const status = toStatus(e.status);
  const isPro = isProfessionalElection(e.type);
  const orgFull: string | undefined = e.enterprises?.name || undefined;
  const org = orgShortName(orgFull, e.title || '');
  const tour = tourOf(e.title || '') ?? (isPro && e.has_second_round ? '1er tour' : undefined);
  const kind = isPro ? 'Délégués du Personnel' : (e.type || undefined);
  const cands = r.results?.candidates || [];
  const unions: PublicUnion[] = cands
    .filter((c) => (c.total_votes || 0) > 0 || (c.seats || 0) > 0)
    .map((c, i) => {
      const pal = rankColor(i + 1);
      return {
        name: c.candidate_name || c.party_name || '—',
        votes: c.total_votes || 0,
        seats: c.seats || 0,
        pct: c.percentage || 0,
        rank: i + 1,
        color: pal.c,
        textColor: pal.text,
        logo: c.logo,
        colleges: c.colleges || [],
      };
    });
  const totalGroup = r.totalGroupCount || 0;
  const countedPct = isPro && totalGroup > 0
    ? ((r.publishedGroupCount || 0) / totalGroup) * 100
    : undefined;
  return {
    id: e.id,
    slug: e.slug || e.id,
    href: `/election/${e.slug || e.id}/results`,
    status,
    isPro,
    org,
    orgFull,
    orgLogo: org ? ORG_LOGOS[org.trim().toUpperCase()] : undefined,
    tour,
    kind,
    round: [tour, kind].filter(Boolean).join(' · ') || undefined,
    title: e.title || '—',
    date: frDate(e.election_date),
    calendar: calendarOf(e.election_date),
    sortTime: e.election_date ? new Date(e.election_date).getTime() : 0,
    seatsTotal: isPro && r.totalSeats ? r.totalSeats : undefined,
    unions,
    exprimes: r.results?.total_votes_cast || undefined,
    participation: r.results && r.results.total_votes_cast > 0 ? r.results.participation_rate : undefined,
    countedPct,
    isLatest: false,
    featured: false,
  };
}

const ORDER: Record<ElectionStatus, number> = { live: 0, soon: 1, done: 2 };

/** Nombre d'élections mises en avant sur l'accueil (« Sélection · 4 élections récentes »). */
export const HOME_SELECTION = 4;

export async function fetchPublicCatalog(): Promise<PublicElection[]> {
  const rows = await fetchCatalogRows();

  const list = await Promise.all(
    rows.map(async (e: any): Promise<PublicElection> => {
      const r = await loadElectionResults(e.id).catch(() => ({} as LoadedElectionResults));
      return toPublicElection(e, r);
    }),
  );

  // Tri §5.3 : en cours, puis à venir, puis terminées ; plus récentes d'abord dans chaque groupe.
  list.sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.sortTime - a.sortTime);
  const latest = list.filter((e) => e.status === 'done').sort((a, b) => b.sortTime - a.sortTime)[0];
  if (latest) latest.isLatest = true;
  list.slice(0, HOME_SELECTION).forEach((e) => { e.featured = true; });
  return list;
}

/** Élection mise en avant dans le hero : la plus récente terminée, sinon la première du catalogue. */
export const pickLatest = (list: PublicElection[]) => list.find((e) => e.isLatest) || list[0];
