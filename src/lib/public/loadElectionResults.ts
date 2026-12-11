/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Chargement + calcul des résultats d'une élection (extrait tel quel de ElectionResults.tsx).
 * Aucune règle métier modifiée : PV publiés, quorum, répartition des sièges CSE, départage.
 * Utilisé par la page résultats et par les cartes publiques (accueil, recherche, connexion).
 */
import { supabase } from '@/lib/supabase';
import { fetchElectionById } from '@/lib/services/elections';
import { isProfessionalElection } from '@/utils/electionCalculations';
import { isElectionPublishedForPublic } from '@/utils/electionVisibility';

export type CollegeDetailRow = {
  collegeName: string;
  syndicatName: string;
  votes: number;
  seats: number;
  tiebreakType: 'anciennete' | 'age' | null;
};

export const getNormalizedCollegeLabel = (val: string | null | undefined): string => {
  if (!val) return 'Général';
  const v = val.toLowerCase().trim();
  if (v === 'general' || v === 'encadrement') return 'Encadrement';
  if (v === 'cadres' || v === 'cadre') return 'Cadre';
  if (v === 'employes' || v.includes('maitrise') || v.includes('maîtrise')) return 'Maîtrise';
  if (v === 'ouvriers' || v.includes('execution') || v.includes('exécution')) return 'Exécution';
  return val.charAt(0).toUpperCase() + val.slice(1);
};




export interface ElectionData {
  id: string;
  title: string;
  election_date: string;
  status: string;
  type?: string;
  description?: string;
  localisation?: string;
  is_published?: boolean;
  is_public_visible?: boolean;
  nb_electeurs?: number;
  cover_image_url?: string;
  slug?: string;
  show_quorum_failed_public?: boolean;
}

export interface CandidateResult {
  candidate_id: string;
  candidate_name: string;
  party_name: string;
  total_votes: number;
  percentage: number;
  rank: number;
  seats?: number;
  tiebreak?: boolean;
  colleges?: string[];
  logo?: string;
}

export interface ElectionResults {
  election: ElectionData | null;
  total_voters: number;
  total_voters_election?: number; // Nombre total d'inscrits de l'élection
  total_registered_published?: number; // Inscrits dans les bureaux publiés uniquement
  total_votes_cast: number;
  participation_rate: number;
  candidates: CandidateResult[];
  last_updated: string;
}


export interface LoadedElectionResults {
  results?: ElectionResults;
  centerRows?: any[];
  bureauRows?: any[];
  collegeDetailRows?: CollegeDetailRow[];
  bureauxAvecResultats?: number;
  publishedBureauIds?: Set<string>;
  bureauSeatsMap?: Map<string, number>;
  totalBureaux?: number;
  totalSeats?: number;
  publishedSeats?: number;
  publishedGroupCount?: number;
  totalGroupCount?: number;
  titulairesMap?: Map<string, string[]>;
  orderNumMap?: Map<string, number>;
}

export async function loadElectionResults(id: string, isAdminPreview = false): Promise<LoadedElectionResults> {
  const out: LoadedElectionResults = {};
  const setResults = (v: ElectionResults) => { out.results = v; };
  const setCenterRows = (v: any[]) => { out.centerRows = v; };
  const setBureauRows = (v: any[]) => { out.bureauRows = v; };
  const setCollegeDetailRows = (v: CollegeDetailRow[]) => { out.collegeDetailRows = v; };
  const setBureauxAvecResultats = (v: number) => { out.bureauxAvecResultats = v; };
  const setPublishedBureauIds = (v: Set<string>) => { out.publishedBureauIds = v; };
  const setBureauSeatsMap = (v: Map<string, number>) => { out.bureauSeatsMap = v; };
  const setTotalBureaux = (v: number) => { out.totalBureaux = v; };
  const setTotalSeats = (v: number) => { out.totalSeats = v; };
  const setPublishedSeats = (v: number) => { out.publishedSeats = v; };
  const setPublishedGroupCount = (v: number) => { out.publishedGroupCount = v; };
  const setTotalGroupCount = (v: number) => { out.totalGroupCount = v; };
  const setTitulairesMap = (v: Map<string, string[]>) => { out.titulairesMap = v; };
  const setOrderNumMap = (v: Map<string, number>) => { out.orderNumMap = v; };

  // ROUND 1 : données de l'élection (nécessaire pour connaître le type)
  const election = await fetchElectionById(id);
  if (!election) throw new Error('Élection non trouvée');

  const isProElection = isProfessionalElection(election.type);
  const pvStatuses = isAdminPreview
    ? ['published', 'validated', 'validé']
    : ['published'];

  // ROUND 2 : en parallèle — liste PV, centres, collèges électoraux, listes syndicales
  const [
    { data: publishedPVs, error: pvError },
    { data: electionCentersRaw },
    { data: electoralCollegesRaw },
    { data: unionListsRaw },
  ] = await Promise.all([
    supabase.from('procès_verbaux').select('bureau_id, id, status').eq('election_id', id).in('status', pvStatuses),
    supabase.from('election_centers').select('center_id').eq('election_id', id),
    isProElection
      ? supabase.from('electoral_colleges').select('name, college_type, seats_to_fill, total_voters').eq('election_id', id)
      : Promise.resolve({ data: [] as any[], error: null }),
    isProElection
      ? supabase.from('union_lists').select('id, college, order_num, titulaires, suppleants, unions(id, name, acronym, logo)').eq('election_id', id).order('order_num', { ascending: true, nullsFirst: true }).order('id', { ascending: true })
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  if (pvError) console.error('❌ Erreur PV:', pvError);

  // Données pro disponibles dès le round 2
  const electoralCollegesForPro: any[] = electoralCollegesRaw || [];
  let unionLists: any[] = unionListsRaw || [];
  const collegesElectorsTotal = electoralCollegesForPro.reduce((s: number, c: any) => s + (Number(c.total_voters) || 0), 0);

  const publishedBureauIdsSet = new Set<string>((publishedPVs || []).map(pv => String(pv.bureau_id)));
  setPublishedBureauIds(publishedBureauIdsSet);

  const allCenterIds = (electionCentersRaw || []).map((ec: any) => ec.center_id).filter(Boolean);
  const publishedPVIds = (publishedPVs || []).map(pv => pv.id);

  // Vérifier visibilité publique
  if (!isAdminPreview && !isElectionPublishedForPublic(election)) {
    const totalElectorsElection = collegesElectorsTotal > 0 ? collegesElectorsTotal : (Number(election.nb_electeurs) || 0);
    setResults({
      election,
      total_voters: 0,
      total_voters_election: totalElectorsElection,
      total_registered_published: 0,
      total_votes_cast: 0,
      participation_rate: 0,
      candidates: [],
      last_updated: new Date().toISOString()
    });
    setCenterRows([]);
    setBureauRows([]);
    return out;
  }

  // ROUND 3 : en parallèle — tous les bureaux + données complètes des PV publiés
  const [
    { data: allBureauxData },
    { data: pvsData, error: pvsDataError },
  ] = await Promise.all([
    allCenterIds.length > 0
      ? supabase.from('voting_bureaux').select('id, name, center_id, college, seats_to_fill, registered_voters').in('center_id', allCenterIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    publishedPVIds.length > 0
      ? supabase.from('procès_verbaux').select(`id, bureau_id, college_type, total_registered, total_voters, votes_expressed, null_votes, is_second_tour, voting_bureaux!inner(id, name, center_id, registered_voters, college_type)`).in('id', publishedPVIds)
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  if (pvsDataError) console.error('❌ Erreur chargement PV:', pvsDataError);

  const allBureauxList: any[] = allBureauxData || [];
  const allBureauxRegistered = allBureauxList.reduce((sum: number, b: any) => sum + (Number(b.registered_voters) || 0), 0);

  // Définir totalBureaux directement — évite les requêtes redondantes de calculateBureauCoverage
  setTotalBureaux(allBureauxList.length);

  const totalElectorsElection = collegesElectorsTotal > 0
    ? collegesElectorsTotal
    : (allBureauxRegistered > 0 ? allBureauxRegistered : (Number(election.nb_electeurs) || 0));

  // Aucun PV publié → résultats vides
  if (publishedBureauIdsSet.size === 0) {
    setResults({
      election,
      total_voters: 0,
      total_voters_election: totalElectorsElection,
      total_registered_published: 0,
      total_votes_cast: 0,
      participation_rate: 0,
      candidates: [],
      last_updated: new Date().toISOString()
    });
    setCenterRows([]);
    setBureauRows([]);
    setBureauxAvecResultats(0);
    return out;
  }

  // Mapping pv_id → college_type (fallback sur le bureau si PV sans college_type)
  const pvToCollegeType = new Map<string, string>(
    (pvsData || []).map((pv: any) => [
      String(pv.id),
      pv.college_type || (pv.voting_bureaux as any)?.college_type || ''
    ])
  );

  // ROUND 4 : en parallèle — noms des centres + résultats candidats
  const pvCenterIds = [...new Set((pvsData || []).map((pv: any) => pv.voting_bureaux?.center_id).filter(Boolean))];

  const [
    { data: centersNamesData },
    { data: candidateResultsData, error: crError },
  ] = await Promise.all([
    pvCenterIds.length > 0
      ? supabase.from('voting_centers').select('id, name').in('id', pvCenterIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    publishedPVIds.length > 0
      ? supabase.from('candidate_results').select(`pv_id, candidate_id, votes, candidates!inner(id, name, party)`).in('pv_id', publishedPVIds)
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  if (crError) console.error('❌ Erreur chargement résultats candidats:', crError);

  const centerNamesMap = new Map((centersNamesData || []).map((c: any) => [c.id, c.name]));

  // Paramètre admin : afficher ou non les lignes rouges quorum sur la page publique
  // election may not have show_quorum_failed_public on its typed interface
  const showQuorumFailedPublic = (election as any)?.show_quorum_failed_public !== false;

  // Mapper tous les PV publiés (sans filtre quorum) — utilisé pour les cartes stats
  const allPublishedBureaux = (pvsData || []).map((pv: any) => {
    const reg = Number(pv.total_registered) || Number(pv.voting_bureaux?.registered_voters) || 0;
    const exp = Number(pv.votes_expressed) || 0;
    const isActuallyQuorumFailed = reg > 0 && exp < reg / 2;
    const quorum_failed = showQuorumFailedPublic && isActuallyQuorumFailed;
    return {
      pv_id: pv.id,
      college_type: pv.college_type || (pv.voting_bureaux as any)?.college_type || '',
      bureau_id: pv.bureau_id,
      bureau_name: pv.voting_bureaux?.name || '',
      center_id: pv.voting_bureaux?.center_id || '',
      total_registered: reg,
      total_voters: Number(pv.total_voters) || 0,
      total_expressed_votes: exp,
      total_null_votes: Number(pv.null_votes) || 0,
      participation_pct: reg > 0 ? (Number(pv.total_voters) / reg) * 100 : 0,
      quorum_failed,
      isActuallyQuorumFailed,
      is_second_tour: !!(pv as any).is_second_tour || isActuallyQuorumFailed,
    };
  });

  // Vue détaillée : quand show_quorum_failed_public = false, les PV à quorum non atteint
  // sont invisibles dans la vue par collège/bureau (mais leurs données restent dans les cartes)
  const filteredBureaux = showQuorumFailedPublic
    ? allPublishedBureaux
    : allPublishedBureaux.filter((b: any) => !b.isActuallyQuorumFailed);

  // IDs des PV dont le quorum est atteint → seuls ceux-ci alimentent les résultats globaux
  const quorumOkPvIds = new Set<string>(
    filteredBureaux.filter((b: any) => !b.quorum_failed).map((b: any) => b.pv_id)
  );

  // Construire les données des centres (agrégées par center_id)
  // Bureaux avec quorum atteint → utilisés pour tous les calculs officiels
  const filteredBureauxForResults = filteredBureaux.filter((b: any) => !b.quorum_failed);

  // centersMap construit depuis TOUS les bureaux publiés (y compris quorum non atteint)
  // pour que la vue détaillée les affiche (en rouge si quorum non atteint)
  const centersMap = new Map();
  filteredBureaux.forEach((b: any) => {
    if (!centersMap.has(b.center_id)) {
      centersMap.set(b.center_id, {
        center_id: b.center_id,
        center_name: centerNamesMap.get(b.center_id) || '',
        total_registered: 0,
        total_voters: 0,
        total_expressed_votes: 0,
        total_null_votes: 0,
        participation_pct: 0
      });
    }
    const center = centersMap.get(b.center_id);
    center.total_registered += b.total_registered;
    center.total_voters += b.total_voters;
    center.total_expressed_votes += b.total_expressed_votes;
    center.total_null_votes += b.total_null_votes;
  });

  centersMap.forEach((center: any) => {
    center.participation_pct = center.total_registered > 0 ? (center.total_voters / center.total_registered) * 100 : 0;
  });

  const filteredCenters = Array.from(centersMap.values());

  // Totaux d'affichage (cartes stats) = TOUS les PVs publiés y compris quorum non atteint
  // On utilise allPublishedBureaux pour que la désactivation de l'affichage quorum
  // n'affecte que la vue détaillée, pas les chiffres globaux
  const votersSum = allPublishedBureaux.reduce((sum: number, b: any) => sum + (Number(b.total_voters) || 0), 0);
  const registeredInBureauxWithResults = allPublishedBureaux.reduce((sum: number, b: any) => sum + (Number(b.total_registered) || 0), 0);
  // Suffrages exprimés affichage (tous PVs, y compris quorum non atteint)
  const expressedSumAll = allPublishedBureaux.reduce((sum: number, b: any) => sum + (Number(b.total_expressed_votes) || 0), 0);
  // Suffrages exprimés pour les pourcentages candidats = quorum OK uniquement
  const expressedSum = filteredBureauxForResults.reduce((sum: number, b: any) => sum + (Number(b.total_expressed_votes) || 0), 0);

  const totalVotesCast = expressedSumAll; // pour les cartes stats (affichage complet)
  let totalRegistered = registeredInBureauxWithResults;
  const totalRegisteredElection = totalElectorsElection > 0
    ? totalElectorsElection
    : (allBureauxRegistered > 0 ? allBureauxRegistered : (election.nb_electeurs || 0));

  // Pro : le total élection est la référence canonique ; on prend le max pour couvrir
  // les PVs dont total_registered est null ou sous-renseigné
  if (isProElection && totalRegisteredElection > totalRegistered) {
    totalRegistered = totalRegisteredElection;
  }

  const participationRate = registeredInBureauxWithResults > 0
    ? Math.min(Math.max((votersSum / registeredInBureauxWithResults) * 100, 0), 100)
    : 0;

  // Agréger les votes par candidat ou syndicat
  const isProfessional = isProElection;
  const candidateVotesMap = new Map<string, { candidate_id: string; candidate_name: string; party: string; total_votes: number; colleges: Set<string>; seats: number; remainder: number; tiebreak: boolean }>();
  
  (candidateResultsData || []).forEach((cr: any) => {
    if (!quorumOkPvIds.has(cr.pv_id)) return; // PV sans quorum → exclu des totaux
    let groupKey = cr.candidate_id;
    let candidateName = cr.candidates?.name || '';
    let partyName = cr.candidates?.party || '';
    let collegeName = 'Général';

    if (isProfessional) {
       const parts = (cr.candidates?.party || '').split(' — ');
       groupKey = parts[0] || cr.candidate_id; // Syndicat
       partyName = groupKey;
       candidateName = groupKey;
       if (parts.length > 1) {
         collegeName = parts[1];
       }
    }

    const existing = candidateVotesMap.get(groupKey) || {
      candidate_id: groupKey,
      candidate_name: candidateName,
      party: partyName,
      total_votes: 0,
      colleges: new Set<string>(),
      seats: 0,
      remainder: 0,
      tiebreak: false,
    };
    existing.total_votes += Number(cr.votes) || 0;
    if (isProfessional) {
      existing.colleges.add(collegeName);
    }
    candidateVotesMap.set(groupKey, existing);
  });

  const filteredSummaryData = Array.from(candidateVotesMap.values());

  // Calculer les sièges — par collège (total élection) avec quotient + plus forte moyenne
  // unionLists et electoralCollegesForPro sont déjà chargés au round 2
  let collegeSyndicatSeats = new Map<string, number>();
  // Sièges attribués par départage ancienneté/âge (pour étiquette UI) — clé "collegeLabel_syndicat"
  let collegeSyndicatTiebreak = new Map<string, 'anciennete' | 'age'>();

  if (isProfessional) {

    // seats_to_fill = total de l'élection pour ce collège
    // Les clés sont NORMALISÉES pour correspondre aux college_type des PV
    // (electoral_colleges peut avoir "Encadrement"→"general", "execution"→"ouvriers", etc.)
    const normalizeCollegeKey = (val: string | null | undefined): string | null => {
      if (!val) return null;
      const v = val.toLowerCase().trim();
      if (v === 'general' || v === 'encadrement') return 'general';
      if (v === 'cadres' || v === 'cadre') return 'cadres';
      if (v === 'employes' || v.includes('maitrise') || v.includes('maîtrise')) return 'employes';
      if (v === 'ouvriers' || v.includes('execution') || v.includes('exécution')) return 'ouvriers';
      return v;
    };

    // 1) Construire la map bureauSeats: "centerId_collegeType" -> seats_to_fill
    const bureauSeats = new Map<string, number>();
    allBureauxList.forEach((b: any) => {
      const colKey = normalizeCollegeKey(b.college || b.college_type);
      if (b.seats_to_fill && colKey && b.center_id) {
        const key = `${String(b.center_id)}_${colKey}`;
        bureauSeats.set(key, Number(b.seats_to_fill) || 0);
      }
    });
    setBureauSeatsMap(new Map(bureauSeats));

    // 2) Construire une Map des attributs des candidats : "syndicat_college" -> { age, seniority, age2?, seniority2? }
    // unionLists est trié par order_num ASC → order_num=1 traité avant order_num=2.
    // Pour un collège 2 sièges, un syndicat peut avoir deux listes (order_num=1 et order_num=2).
    // seniority/age  = 1er titulaire (liste order_num=1)
    // seniority2/age2 = 2ème titulaire (liste order_num=2) — cas particulier départage 2 sièges
    const candidateInfoMap = new Map<string, { age: number; seniority: number; age2?: number; seniority2?: number }>();
    unionLists.forEach((ul: any) => {
      const acronym = ul.unions?.acronym?.trim();
      const name = ul.unions?.name?.trim();
      const collegeKey = normalizeCollegeKey(ul.college);
      if (!collegeKey) return;

      const tArr = Array.isArray(ul.titulaires)
        ? ul.titulaires
        : (typeof ul.titulaires === 'string' ? (JSON.parse(ul.titulaires || '[]') as any[]) : []);
      const t = tArr[0] ?? null;
      if (!t) return;

      const orderNum = Number(ul.order_num) || 1;
      const thisAge = Number(t.age) || 0;
      const thisSeniority = Number(t.anciennete) || 0;

      [acronym, name].filter(Boolean).forEach(k => {
        const mapKey = `${k!}_${collegeKey}`;
        const existing = candidateInfoMap.get(mapKey);
        if (!existing) {
          candidateInfoMap.set(mapKey, { age: thisAge, seniority: thisSeniority });
        } else if (orderNum >= 2) {
          // Données du 2ème titulaire — ne pas écraser le 1er
          candidateInfoMap.set(mapKey, { ...existing, age2: thisAge, seniority2: thisSeniority });
        }
      });
    });

    // 3) Algorithme de répartition légal CSE
    const allocateSeatsForCollege = (
      syndicats: { partyKey: string; votes: number; age: number; anciennete: number; anciennete2?: number; age2?: number }[],
      seatsToFill: number
    ) => {
      const empty: Record<string, number> = {};
      syndicats.forEach(s => { empty[s.partyKey] = 0; });
      if (!syndicats.length || seatsToFill === 0) return { seats: empty };
      const suffrages = syndicats.reduce((sum, s) => sum + s.votes, 0);
      if (suffrages === 0) return { seats: empty };

      // Départage ancienneté → âge (1er titulaire — Cas 1 et Cas 2 sans siège attribué)
      // Renvoie le gagnant ET le critère qui a tranché, pour l'étiquette UI
      const ancAgeTie = (tied: typeof syndicats): { winner: typeof syndicats[0]; type: 'anciennete' | 'age' } | null => {
        const maxAnc = Math.max(...tied.map(t => t.anciennete));
        const byAnc = tied.filter(t => t.anciennete === maxAnc);
        if (byAnc.length === 1) return { winner: byAnc[0], type: 'anciennete' };
        const maxAge = Math.max(...byAnc.map(t => t.age));
        const byAge = byAnc.filter(t => t.age === maxAge);
        return byAge.length === 1 ? { winner: byAge[0], type: 'age' } : null;
      };

      // Cas particulier (PDF p.3) : si un syndicat a déjà 1 siège, utiliser le 2ème titulaire
      const ancAgeTieDynamic = (tied: typeof syndicats, allocState: Record<string, number>): { winner: typeof syndicats[0]; type: 'anciennete' | 'age' } | null => {
        const getAnc = (t: typeof syndicats[0]) =>
          (t.anciennete2 !== undefined && (allocState[t.partyKey] || 0) >= 1) ? t.anciennete2 : t.anciennete;
        const getAge = (t: typeof syndicats[0]) =>
          (t.age2 !== undefined && (allocState[t.partyKey] || 0) >= 1) ? t.age2 : t.age;
        const maxAnc = Math.max(...tied.map(getAnc));
        const byAnc = tied.filter(t => getAnc(t) === maxAnc);
        if (byAnc.length === 1) return { winner: byAnc[0], type: 'anciennete' };
        const maxAge = Math.max(...byAnc.map(getAge));
        const byAge = byAnc.filter(t => getAge(t) === maxAge);
        return byAge.length === 1 ? { winner: byAge[0], type: 'age' } : null;
      };

      // Cas 1 : 1 siège
      if (seatsToFill === 1) {
        const maxV = Math.max(...syndicats.map(s => s.votes));
        const tied = syndicats.filter(s => s.votes === maxV);
        if (tied.length === 1) return { seats: { ...empty, [tied[0].partyKey]: 1 } };
        const result = ancAgeTie(tied);
        if (!result) return { seats: empty, manualTie: tied.map(s => s.partyKey) };
        return { seats: { ...empty, [result.winner.partyKey]: 1 }, tiebreakKeys: [{ partyKey: result.winner.partyKey, type: result.type }] };
      }

      // Cas 2 : 2 sièges
      if (seatsToFill === 2) {
        const quotient = suffrages / 2;
        const allocated: Record<string, number> = { ...empty };
        syndicats.forEach(s => { allocated[s.partyKey] = Math.floor(s.votes / quotient); });
        let remaining = 2 - Object.values(allocated).reduce((a, b) => a + b, 0);
        if (remaining === 0) return { seats: allocated };

        const tiebreakKeys: { partyKey: string; type: 'anciennete' | 'age' }[] = [];
        while (remaining > 0) {
          const withMoy = syndicats.map(s => ({ ...s, moy: s.votes / (allocated[s.partyKey] + 1) }));
          const maxMoy = Math.max(...withMoy.map(m => m.moy));
          const tied = withMoy.filter(m => m.moy === maxMoy);
          if (tied.length === 1) { allocated[tied[0].partyKey]++; remaining--; continue; }

          // Égalité de moyenne → voix totales → ancienneté/âge (avec 2ème titulaire si déjà 1 siège) → manuel
          const maxV = Math.max(...tied.map(t => t.votes));
          const byVotes = tied.filter(t => t.votes === maxV);
          if (byVotes.length === 1) { allocated[byVotes[0].partyKey]++; remaining--; continue; }
          const result = ancAgeTieDynamic(byVotes, allocated);
          if (!result) return { seats: allocated, manualTie: byVotes.map(s => s.partyKey) };
          allocated[result.winner.partyKey]++;
          tiebreakKeys.push({ partyKey: result.winner.partyKey, type: result.type });
          remaining--;
        }
        return { seats: allocated, tiebreakKeys };
      }

      return { seats: empty };
    };

    // 4) Regrouper les résultats des candidats par PV (quorum OK uniquement)
    const pvCandidateResults = new Map<string, any[]>();
    (candidateResultsData || []).forEach((cr: any) => {
      if (!quorumOkPvIds.has(cr.pv_id)) return; // PV sans quorum → exclu
      if (!pvCandidateResults.has(cr.pv_id)) pvCandidateResults.set(cr.pv_id, []);
      pvCandidateResults.get(cr.pv_id)!.push(cr);
    });

    // Réinitialiser les sièges dans filteredSummaryData
    filteredSummaryData.forEach(c => { c.seats = 0; c.tiebreak = false; });

    // Map pour stocker les sièges cumulés par collège et par syndicat
    collegeSyndicatSeats = new Map<string, number>();
    collegeSyndicatTiebreak = new Map<string, 'anciennete' | 'age'>();

    // 5) Calcul des sièges par groupe (centerId_colKey) — UN SEUL calcul par collège×établissement.
    //    Plusieurs PVs publiés pour le même collège (ex : bureau physique + pseudo-bureau créés
    //    lors d'imports successifs) NE produisent qu'une seule répartition sur les voix agrégées.

    // Phase A : associer chaque PV à son groupe et agréger les voix
    const pvGroupKey    = new Map<string, string>();  // pvId → "centerId_colKey"
    const groupColType  = new Map<string, string>();  // "centerId_colKey" → colType brut
    const groupAggVotes = new Map<string, Map<string, number>>(); // groupe → syndicatKey → voix cumulées
    const groupHasPseudo = new Set<string>(); // groupes qui ont au moins un PV sur pseudo-bureau

    pvCandidateResults.forEach((results, pvId) => {
      const colType = pvToCollegeType.get(String(pvId)) || '';
      if (!colType) return;
      const pvObject = (pvsData || []).find((pv: any) => String(pv.id) === String(pvId));
      const centerId = pvObject?.voting_bureaux?.center_id;
      if (!centerId) return;
      const colKey = normalizeCollegeKey(colType);
      if (!colKey) return;
      const gk = `${centerId}_${colKey}`;
      if (!(bureauSeats.get(gk) || 0)) return; // collège sans sièges définis → ignorer

      pvGroupKey.set(pvId, gk);
      groupColType.set(gk, colType);

      // Détecter les pseudo-bureaux ("College - xxx")
      const bureauName = pvObject?.voting_bureaux?.name || '';
      if (bureauName.startsWith('College -')) groupHasPseudo.add(gk);

      // Agréger les voix au niveau du groupe
      if (!groupAggVotes.has(gk)) groupAggVotes.set(gk, new Map());
      const gv = groupAggVotes.get(gk)!;
      results.forEach((r: any) => {
        const syndicat = ((r.candidates?.party || '').split(' — ')[0] || '').trim() || String(r.candidate_id);
        gv.set(syndicat, (gv.get(syndicat) || 0) + (Number(r.votes) || 0));
      });
    });

    // Phase B : une seule allocation par groupe sur les voix agrégées
    const groupAllocations = new Map<string, Record<string, number>>();
    const groupTiebreakKeys = new Map<string, Map<string, 'anciennete' | 'age'>>(); // gk → partyKey → critère de départage
    groupAggVotes.forEach((aggVotes, gk) => {
      const seatsToFill = bureauSeats.get(gk) || 0;
      const colType = groupColType.get(gk) || '';
      const colKey  = normalizeCollegeKey(colType) || '';
      const syndicats = Array.from(aggVotes.entries()).map(([pk, v]) => {
        const info = candidateInfoMap.get(`${pk}_${colKey}`) || { age: 0, seniority: 0 };
        return { partyKey: pk, votes: v, anciennete: info.seniority, age: info.age, anciennete2: info.seniority2, age2: info.age2 };
      });
      const alloc = allocateSeatsForCollege(syndicats, seatsToFill);
      groupAllocations.set(gk, alloc.seats);
      const tiebreakMap = new Map<string, 'anciennete' | 'age'>();
      (alloc.tiebreakKeys ?? []).forEach(tb => tiebreakMap.set(tb.partyKey, tb.type));
      groupTiebreakKeys.set(gk, tiebreakMap);

      // Répercuter dans filteredSummaryData et collegeSyndicatSeats (une fois par groupe)
      Object.entries(alloc.seats).forEach(([pk, s]) => {
        const entry = filteredSummaryData.find(c => c.candidate_id === pk);
        if (entry) entry.seats = (entry.seats || 0) + s;
        const collegeLabel = getNormalizedCollegeLabel(colType);
        const seatKey = `${collegeLabel}_${pk}`;
        collegeSyndicatSeats.set(seatKey, (collegeSyndicatSeats.get(seatKey) || 0) + s);
        const tbType = tiebreakMap.get(pk);
        if (tbType) {
          if (entry) entry.tiebreak = true;
          collegeSyndicatTiebreak.set(seatKey, tbType);
        }
      });
    });

    // Phase C : attacher les résultats syndicaux à chaque bRow
    // Les sièges du groupe sont affectés uniquement au PV "primaire" du groupe :
    //   • le pseudo-bureau (si existant) → seul à recevoir les sièges
    //   • sinon le premier PV physique rencontré
    const processedGroupKeys = new Set<string>();
    pvCandidateResults.forEach((results, pvId) => {
      const gk = pvGroupKey.get(pvId);
      const groupAlloc = gk ? (groupAllocations.get(gk) || {}) : {};
      const groupTiebreaks = gk ? (groupTiebreakKeys.get(gk) || new Map<string, 'anciennete' | 'age'>()) : new Map<string, 'anciennete' | 'age'>();
      const pvObject = (pvsData || []).find((pv: any) => String(pv.id) === String(pvId));
      const bureauName = pvObject?.voting_bureaux?.name || '';
      const isPseudo = bureauName.startsWith('College -');
      const hasPseudo = gk ? groupHasPseudo.has(gk) : false;

      // "primaire" = pseudo quand il en existe un ; sinon premier PV du groupe
      const isPrimary = hasPseudo
        ? (isPseudo && gk !== undefined && !processedGroupKeys.has(gk))
        : (gk !== undefined && !processedGroupKeys.has(gk));
      if (isPrimary && gk) processedGroupKeys.add(gk);

      // Voix de CE PV pour l'affichage (chaque bureau garde ses propres voix)
      const partyVotes = new Map<string, number>();
      results.forEach((r: any) => {
        const syndicat = ((r.candidates?.party || '').split(' — ')[0] || '').trim() || String(r.candidate_id);
        partyVotes.set(syndicat, (partyVotes.get(syndicat) || 0) + (Number(r.votes) || 0));
      });

      const bureauSyndicats = Array.from(partyVotes.entries())
        .map(([syndicatName, votes]) => ({
          syndicatName,
          votes,
          seats: isPrimary ? (groupAlloc[syndicatName] || 0) : 0,
          tiebreakType: isPrimary ? (groupTiebreaks.get(syndicatName) ?? null) : null
        }))
        .sort((a, b) => b.votes - a.votes);

      const bRow = filteredBureaux.find(b => String((b as any).pv_id) === String(pvId));
      if (bRow) (bRow as any).syndicats = bureauSyndicats;
    });

    // Attacher les données syndicales aux bureaux quorum-failed (affichage, sièges = 0)
    const pvCandidateResultsAll = new Map<string, any[]>();
    (candidateResultsData || []).forEach((cr: any) => {
      if (!pvCandidateResultsAll.has(cr.pv_id)) pvCandidateResultsAll.set(cr.pv_id, []);
      pvCandidateResultsAll.get(cr.pv_id)!.push(cr);
    });
    filteredBureaux.filter((b: any) => b.quorum_failed).forEach((bRow: any) => {
      const results = pvCandidateResultsAll.get(bRow.pv_id) || [];
      if (results.length === 0) return;
      const partyVotes = new Map<string, number>();
      results.forEach((r: any) => {
        const syndicat = ((r.candidates?.party || '').split(' — ')[0] || '').trim() || String(r.candidate_id);
        partyVotes.set(syndicat, (partyVotes.get(syndicat) || 0) + (Number(r.votes) || 0));
      });
      bRow.syndicats = Array.from(partyVotes.entries())
        .map(([syndicatName, votes]) => ({ syndicatName, votes, seats: 0, tiebreakType: null as 'anciennete' | 'age' | null }))
        .sort((a: any, b: any) => b.votes - a.votes);
    });

    // Total des sièges de l'élection
    const tSeats = allBureauxList
      .filter(b => b.college)
      .reduce((sum, b) => sum + (Number(b.seats_to_fill) || 0), 0);
    setTotalSeats(tSeats);

    // Avancement du dépouillement en SIÈGES
    // Numérateur : tous les PV publiés comptent comme dépouillés, quorum ou non
    const publishedGroupKeys = new Set<string>(
      (pvsData || [])
        .map((pv: any) => {
          const centerId = String(pv.voting_bureaux?.center_id || '');
          const ct = normalizeCollegeKey(pv.college_type || (pv.voting_bureaux as any)?.college_type || '') || '';
          return centerId && ct ? `${centerId}_${ct}` : '';
        })
        .filter((k): k is string => k !== '')
    );
    let depuilledSeatsCount = 0;
    publishedGroupKeys.forEach(gk => {
      depuilledSeatsCount += bureauSeats.get(gk) || 0;
    });
    setPublishedGroupCount(depuilledSeatsCount); // sièges dépouillés
    setTotalGroupCount(tSeats);                   // total sièges de l'élection
  }

  // Charger les logos syndicats pour les élections pro
  const logosMap = new Map<string, string>();
  if (isProfessional) {
    (unionLists ?? []).forEach((ul: any) => {
      if (ul.unions?.acronym && ul.unions?.logo) {
        logosMap.set(ul.unions.acronym, ul.unions.logo);
      }
    });
  }

  // Format final des candidats
  const totalCandidateVotesForPct = filteredSummaryData.reduce((sum, c) => sum + (c.total_votes || 0), 0);
  const finalCandidates: CandidateResult[] = filteredSummaryData
      .map(c => ({
        candidate_id: c.candidate_id,
        candidate_name: c.candidate_name,
        party_name: c.party || '',
        total_votes: c.total_votes || 0,
        percentage: totalCandidateVotesForPct > 0 ? (100 * (c.total_votes || 0)) / totalCandidateVotesForPct : 0,
        rank: 0,
        seats: c.seats,
        tiebreak: c.tiebreak,
        colleges: Array.from(c.colleges),
        logo: logosMap.get(c.candidate_id) || undefined
      }))
      .sort((a, b) => {
        // Pour les élections pro : sièges desc, puis votes desc (identique au tri admin)
        if (isProfessional) {
          if ((b.seats || 0) !== (a.seats || 0)) return (b.seats || 0) - (a.seats || 0);
        }
        return b.total_votes - a.total_votes;
      })
      .map((c, idx) => ({
        ...c,
        rank: (c.total_votes > 0 && (election.status === 'Terminée' || election.status === 'En cours')) ? idx + 1 : 0
      }));


  let collegeRowsBuilt: CollegeDetailRow[] = [];
  if (isProfessional) {
    const votesByCollegeSyndicat: Record<string, Record<string, number>> = {};
    (candidateResultsData || []).forEach((cr: any) => {
      if (!quorumOkPvIds.has(cr.pv_id)) return; // PV sans quorum → exclu
      const parts = String(cr.candidates?.party || '').split(' — ');
      const syndicat = parts[0]?.trim() || 'Autre';
      const college = parts[1]?.trim() || 'Général';
      if (!votesByCollegeSyndicat[college]) votesByCollegeSyndicat[college] = {};
      votesByCollegeSyndicat[college][syndicat] =
        (votesByCollegeSyndicat[college][syndicat] || 0) + (Number(cr.votes) || 0);
    });

    // Réutiliser les données déjà chargées lors du calcul des sièges
    const electoralColleges = electoralCollegesForPro;

    const collegeLabels = new Set<string>();
    (electoralColleges || []).forEach((ec: { name?: string }) => {
      if (ec.name) collegeLabels.add(ec.name);
    });
    Object.keys(votesByCollegeSyndicat).forEach((c) => collegeLabels.add(c));

    for (const collegeName of collegeLabels) {
      const syndicatVotes = votesByCollegeSyndicat[collegeName] || {};
      Object.entries(syndicatVotes)
        .sort((a, b) => b[1] - a[1])
        .forEach(([syndicatName, votes]) => {
          const collegeLabel = getNormalizedCollegeLabel(collegeName);
          const seatKey = `${collegeLabel}_${syndicatName}`;
          const seats = collegeSyndicatSeats.get(seatKey) || 0;
          collegeRowsBuilt.push({
            collegeName: collegeLabel,
            syndicatName,
            votes,
            seats: seats,
            tiebreakType: collegeSyndicatTiebreak.get(seatKey) ?? null,
          });
        });
    }
  }

  // Sièges attribués (depuis finalCandidates après l'algo)
  if (isProfessional) {
    const pSeats = finalCandidates.reduce((s, c) => s + (c.seats || 0), 0);
    setPublishedSeats(pSeats);
  } else {
    setTotalSeats(0);
    setPublishedSeats(0);
  }

  // Utiliser les données filtrées (uniquement bureaux publiés)
  setCenterRows(filteredCenters);
  setBureauRows(filteredBureaux);
  setCollegeDetailRows(collegeRowsBuilt);

  // Map syndicatKey_collegeKey[_etablissement] → titulaires pour la vue détaillée
  // Clé avec établissement : lookup précis par établissement (multi-établissements)
  // Clé sans établissement  : fallback global (élection mono-établissement ou données sans étab.)
  const tMap = new Map<string, string[]>();
  (unionLists || []).forEach((ul: any) => {
    const acronym = ul.unions?.acronym?.trim() || '';
    const uName = ul.unions?.name?.trim() || '';
    const collegeLabel = getNormalizedCollegeLabel(ul.college).toLowerCase();
    const tits: any[] = Array.isArray(ul.titulaires) ? ul.titulaires
      : (typeof ul.titulaires === 'string' ? JSON.parse(ul.titulaires || '[]') : []);
    for (const tit of tits) {
      const tName: string = tit?.name || '';
      if (!tName) continue;
      const etabl = (tit.etablissement || '').toLowerCase().trim();
      [acronym, uName].filter(Boolean).forEach(key => {
        const keyLc = key.toLowerCase();
        // Clé spécifique à l'établissement
        if (etabl) {
          const mkEtab = `${keyLc}_${collegeLabel}_${etabl}`;
          const prevE = tMap.get(mkEtab) || [];
          if (!prevE.includes(tName)) tMap.set(mkEtab, [...prevE, tName]);
        }
        // Clé globale (fallback)
        const mk = `${keyLc}_${collegeLabel}`;
        const prev = tMap.get(mk) || [];
        if (!prev.includes(tName)) tMap.set(mk, [...prev, tName]);
      });
    }
  });
  setTitulairesMap(tMap);

  // Map syndicatKey_collegeKey → order_num pour affichage #N dans le tableau
  const oMap = new Map<string, number>();
  (unionLists || []).forEach((ul: any) => {
    if (ul.order_num == null) return;
    const acronym = ul.unions?.acronym?.trim() || '';
    const uName = ul.unions?.name?.trim() || '';
    const collegeLabel = getNormalizedCollegeLabel(ul.college).toLowerCase();
    [acronym, uName].filter(Boolean).forEach(key => {
      oMap.set(`${key.toLowerCase()}_${collegeLabel}`, ul.order_num);
    });
  });
  setOrderNumMap(oMap);

  setResults({
    election,
    total_voters: totalRegistered,
    total_voters_election: totalRegisteredElection,
    total_registered_published: registeredInBureauxWithResults,
    total_votes_cast: totalVotesCast,
    participation_rate: participationRate,
    candidates: finalCandidates,
    last_updated: new Date().toISOString()
  });

  return out;
}
