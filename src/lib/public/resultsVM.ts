/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Modèle de la page résultats (DESIGN_SPEC §5.2, reference/logic/resultats.js → buildData),
 * branché sur loadElectionResults. Aucune règle métier recalculée : sièges, voix, quorum et
 * départages viennent du chargeur ; ici on ne fait que trier, classer, colorer et formater.
 */
import type { LoadedElectionResults } from './loadElectionResults';
import type { PublicElection } from './publicElections';
import { abbreviateName, buildProCollegeTableRows } from './resultsHelpers';
import { rankColor } from './tokens';

export interface UnionVM {
  id: string;
  name: string;
  logo?: string;
  seats: number;
  votes: number;
  pct: number;
  rank: number;
  color: string;
  on: string;
  text: string;
  winner: boolean;
  colleges: string[];
  /** Donut (r = 48) : `dash` et `offset` du stroke. */
  dash: string;
  off: string;
}

export interface DetailRowVM {
  unionId: string;
  rank: number;
  name: string;
  logo?: string;
  color: string;
  votes: number | null;
  pct: number | null;
  seats: number | null;
  delegate: string;
  tiebreak: string | null;
}

export interface DetailGroupVM {
  key: string;
  name: string;
  seats: number | null;
  e: number | null;
  v: number | null;
  x: number | null;
  a: number | null; // abstention en %
  quorumFailed: boolean;
  secondTour: boolean;
  rows: DetailRowVM[];
}

export interface EtabVM {
  id: string;
  name: string;
  seats: number | null;
  e: number | null;
  v: number | null;
  x: number | null;
  a: number | null;
  groups: DetailGroupVM[];
}

export interface ResultsVM {
  meta: PublicElection;
  isPro: boolean;
  /** « syndicat » / « candidat » selon le type d'élection. */
  noun: { one: string; many: string; One: string; Many: string };
  /** « Collège » (pro) / « Bureau » (autres) : libellé des groupes de la vue détaillée. */
  groupNoun: { one: string; many: string; One: string };
  unions: UnionVM[];
  leader?: UnionVM;
  hasResults: boolean;
  /** Somme des voix des syndicats/candidats (base des pourcentages, quorum atteint). */
  exprimes: number;
  /** Suffrages exprimés affichés dans les chiffres clés (tous PV publiés). */
  exprimesKpi: number;
  inscrits: number | null;
  inscritsPublished: number | null;
  votants: number | null;
  hasPart: boolean;
  part: number | null;
  seatsTotal: number;
  seatsAttributed: number;
  counted: { done: number; total: number; unit: 'siège' | 'bureau' } | null;
  allColleges: string[];
  etabs: EtabVM[];
  electorsLabel: string;
  provisional: string;
}

const DONUT_C = 301.59;

const tiebreakLabel = (t: 'anciennete' | 'age' | null | undefined) =>
  t === 'anciennete' ? 'Victoire par ancienneté' : t === 'age' ? 'Victoire par âge' : null;

const abst = (e: number, v: number) => (e > 0 ? Math.min(Math.max(100 - (v / e) * 100, 0), 100) : null);

export function buildResultsVM(meta: PublicElection, r: LoadedElectionResults, electorsLabel: string): ResultsVM {
  const res = r.results;
  const isPro = meta.isPro;
  const noun = isPro
    ? { one: 'syndicat', many: 'syndicats', One: 'Syndicat', Many: 'Syndicats' }
    : { one: 'candidat', many: 'candidats', One: 'Candidat', Many: 'Candidats' };

  // §5.2 — tri sièges desc puis voix desc ; rang = index + 1 ; couleur = palette[rang].
  const cands = (res?.candidates || []).filter((c) => (c.total_votes || 0) > 0 || (c.seats || 0) > 0);
  const sorted = cands.slice().sort((a, b) => ((b.seats || 0) - (a.seats || 0)) || (b.total_votes - a.total_votes));
  const exprimes = sorted.reduce((s, c) => s + (c.total_votes || 0), 0);
  const lead = sorted[0];
  const unique = !!lead && sorted.filter((c) => (c.seats || 0) === (lead.seats || 0) && c.total_votes === lead.total_votes).length === 1;

  let cum = 0;
  const unions: UnionVM[] = sorted.map((c, i) => {
    const pal = rankColor(i + 1);
    const pct = exprimes > 0 ? (c.total_votes / exprimes) * 100 : 0;
    const len = (pct / 100) * DONUT_C;
    const dash = `${Math.max(len - 1.2, 0.01).toFixed(2)} ${DONUT_C}`;
    const off = (-cum).toFixed(2);
    cum += len;
    const scored = isPro ? (c.seats || 0) > 0 : c.total_votes > 0;
    return {
      id: c.candidate_id,
      name: c.candidate_name || c.party_name || '—',
      logo: c.logo,
      seats: c.seats || 0,
      votes: c.total_votes || 0,
      pct,
      rank: i + 1,
      color: pal.c,
      on: pal.on,
      text: pal.text,
      winner: i === 0 && unique && scored && meta.status === 'done',
      colleges: c.colleges || [],
      dash,
      off,
    };
  });

  const allColleges: string[] = [];
  unions.forEach((u) => u.colleges.forEach((c) => { if (!allColleges.includes(c)) allColleges.push(c); }));

  // Participation (mêmes sources que l'ancienne page et son export PDF).
  const centerRows: any[] = r.centerRows || [];
  const bureauRows: any[] = r.bureauRows || [];
  const votantsSum = centerRows.reduce((s, c) => s + (Number(c.total_voters) || 0), 0);
  const regPublished = isPro ? (res?.total_registered_published || 0) : (res?.total_voters || 0);
  const hasPart = regPublished > 0 && votantsSum > 0;
  const part = hasPart ? (res?.participation_rate ?? (votantsSum / regPublished) * 100) : null;

  const seatsTotal = isPro ? (r.totalSeats || 0) : 0;
  const counted = isPro && (r.totalGroupCount || 0) > 0
    ? { done: r.publishedGroupCount || 0, total: r.totalGroupCount || 0, unit: 'siège' as const }
    : !isPro && (r.totalBureaux || 0) > 0
      ? { done: (r.publishedBureauIds?.size || 0), total: r.totalBureaux || 0, unit: 'bureau' as const }
      : null;

  // Vue détaillée : établissement (centre) → collège (pro) ou bureau (autres).
  const byId = new Map(unions.map((u) => [u.id, u]));
  const titulaires = r.titulairesMap || new Map<string, string[]>();
  const etabs: EtabVM[] = centerRows
    .slice()
    .sort((a, b) => String(a.center_name || '').localeCompare(String(b.center_name || '')))
    .map((center: any) => {
      const centerId = String(center.center_id);
      const bureaux = bureauRows.filter((b) => String(b.center_id) === centerId);
      let groups: DetailGroupVM[];
      if (isPro) {
        groups = buildProCollegeTableRows(bureaux, r.bureauSeatsMap || new Map(), centerId).map((g: any) => {
          const x = Number(g.total_expressed_votes) || 0;
          const rows: DetailRowVM[] = (g.syndicats || []).map((s: any) => {
            const u = byId.get(s.syndicat);
            const centerKey = String(center.center_name || '').toLowerCase().trim();
            const k = String(s.syndicat).toLowerCase();
            const col = String(g.collegeName).toLowerCase();
            const tits = titulaires.get(`${k}_${col}_${centerKey}`) || titulaires.get(`${k}_${col}`) || [];
            const count = s.seats > 0 ? s.seats : 1;
            return {
              unionId: s.syndicat,
              rank: u?.rank ?? 0,
              name: u?.name ?? s.syndicat,
              logo: u?.logo,
              color: u?.color ?? rankColor(99).c,
              votes: Number(s.votes) || 0,
              pct: x > 0 ? ((Number(s.votes) || 0) / x) * 100 : null,
              seats: Number(s.seats) || 0,
              delegate: tits.length ? tits.slice(0, count).map(abbreviateName).join(', ') : '—',
              tiebreak: tiebreakLabel(s.tiebreakType),
            };
          }).sort((a: DetailRowVM, b: DetailRowVM) => (a.rank || 99) - (b.rank || 99));
          return {
            key: g.collegeName,
            name: g.collegeName,
            seats: g.seatsInLice || null,
            e: Number(g.total_registered) || 0,
            v: Number(g.total_voters) || 0,
            x,
            a: abst(Number(g.total_registered) || 0, Number(g.total_voters) || 0),
            quorumFailed: !!g.quorum_failed,
            secondTour: !!g.is_second_tour,
            rows,
          };
        });
      } else {
        groups = bureaux
          .slice()
          .sort((a, b) => String(a.bureau_name).localeCompare(String(b.bureau_name), 'fr', { numeric: true }))
          .map((b: any) => ({
            key: String(b.pv_id || b.bureau_id),
            name: b.bureau_name || 'Bureau',
            seats: null,
            e: Number(b.total_registered) || 0,
            v: Number(b.total_voters) || 0,
            x: Number(b.total_expressed_votes) || 0,
            a: abst(Number(b.total_registered) || 0, Number(b.total_voters) || 0),
            quorumFailed: !!b.quorum_failed,
            secondTour: !!b.is_second_tour,
            rows: [],
          }));
      }
      const e = Number(center.total_registered) || 0;
      const v = Number(center.total_voters) || 0;
      const seats = isPro ? groups.reduce((s, g) => s + (g.seats || 0), 0) : null;
      return {
        id: centerId,
        name: center.center_name || 'Établissement',
        seats: seats || null,
        e,
        v,
        x: Number(center.total_expressed_votes) || 0,
        a: abst(e, v),
        groups,
      };
    });

  // Pas encore de détail publié par établissement : une ligne par collège, valeurs « — » (§9).
  if (isPro && etabs.length === 0 && unions.length > 0 && allColleges.length > 0) {
    etabs.push({
      id: '_none', name: '—', seats: null, e: null, v: null, x: null, a: null,
      groups: allColleges.map((name) => ({
        key: name, name, seats: null, e: null, v: null, x: null, a: null, quorumFailed: false, secondTour: false,
        rows: unions.filter((u) => u.colleges.includes(name)).map((u) => ({
          unionId: u.id, rank: u.rank, name: u.name, logo: u.logo, color: u.color, votes: null, pct: null, seats: null, delegate: '—', tiebreak: null,
        })),
      })),
    });
  }

  return {
    meta,
    isPro,
    noun,
    groupNoun: isPro ? { one: 'collège', many: 'collèges', One: 'Collège' } : { one: 'bureau', many: 'bureaux', One: 'Bureau' },
    unions,
    leader: unions[0],
    hasResults: unions.length > 0,
    exprimes,
    exprimesKpi: res?.total_votes_cast || exprimes,
    inscrits: res?.total_voters_election || null,
    inscritsPublished: regPublished || null,
    votants: hasPart ? votantsSum : null,
    hasPart,
    part,
    seatsTotal,
    seatsAttributed: unions.reduce((s, u) => s + u.seats, 0),
    counted,
    allColleges,
    etabs,
    electorsLabel,
    provisional: isPro
      ? "Résultat provisoire avant validation par l'Inspecteur du Travail."
      : "Résultats provisoires (à confirmer par le Ministère de l'Intérieur).",
  };
}

/** Taille des points de la grille de sièges (§3.12) : desktop 26/18/12/8, mobile 22/14/10/7. */
export const seatDotSize = (n: number, mobile: boolean) =>
  mobile ? (n <= 12 ? 22 : n <= 60 ? 14 : n <= 150 ? 10 : 7) : (n <= 12 ? 26 : n <= 60 ? 18 : n <= 150 ? 12 : 8);

/** Initiales du délégué (fiche syndicat) : « IBOUANGA E. F. » → « IE ». */
export const initials = (s: string) => {
  if (!s || s.charAt(0) === '[' || s === '—') return '—';
  const p = s.split(',')[0].replace(/\./g, '').split(/\s+/).filter(Boolean);
  return ((p[0] || '').charAt(0) + (p[1] || '').charAt(0)).toUpperCase();
};
