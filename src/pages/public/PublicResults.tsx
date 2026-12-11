/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Page résultats publique (DESIGN_SPEC §4.2) — Resultats.html (1440) / ResultatsMobile.html (390).
 * Ordre : nav → hero + verdict → chiffres clés → résultats par syndicat → vue détaillée → footer.
 * Données : loadElectionResults (mêmes règles que l'ancienne page). Utilisée aussi par l'aperçu admin.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEOHead from '@/components/SEOHead';
import SimulationResultsSection from '@/components/results/SimulationResultsSection';
import { useRBAC } from '@/hooks/useRBAC';
import { supabase } from '@/lib/supabase';
import { getRegisteredVotersLabel } from '@/utils/electionCalculations';
import { isElectionPublishedForPublic } from '@/utils/electionVisibility';
import { loadElectionResults, type LoadedElectionResults } from '@/lib/public/loadElectionResults';
import { toPublicElection } from '@/lib/public/publicElections';
import { buildResultsVM } from '@/lib/public/resultsVM';
import { exportResultsPdf } from '@/lib/public/resultsHelpers';
import { C, FONT_DISPLAY, FONT_UI, OHITU_LOGO } from '@/lib/public/tokens';
import { frPct1, frInt } from '@/lib/public/format';
import { useIsPublicMobile } from '@/components/public/a11y';
import { ChatFab } from '@/components/public/HomeSections';
import { CopyToast, DetailView, KeyFigures, ResultsFooter, ResultsHero, ResultsNav, UnionResults } from '@/components/public/ResultsSections';
import { UnionSheet } from '@/components/public/UnionSheet';
import '@/styles/ohitu-public.css';
import '@/styles/ohitu-public-ext.css';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ligne `elections` + nom d'organisation, par slug (ou par id pour les liens sans slug). */
async function fetchElectionRow(key: string, byId: boolean): Promise<any | null> {
  const run = async (sel: string, col: 'slug' | 'id') => supabase.from('elections').select(sel).eq(col, key).maybeSingle();
  const cols: ('slug' | 'id')[] = byId ? ['id'] : UUID.test(key) ? ['slug', 'id'] : ['slug'];
  for (const col of cols) {
    let { data, error } = await run('*, enterprises(name)', col);
    if (error) ({ data, error } = await run('*', col));
    if (data) return data;
  }
  return null;
}

interface Props { isAdminPreview?: boolean; electionIdOverride?: string }

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; row: any; r: LoadedElectionResults };

const PublicResults: React.FC<Props> = ({ isAdminPreview = false, electionIdOverride }) => {
  const { slug } = useParams<{ slug: string }>();
  const mobile = useIsPublicMobile();
  const { isGlobalAdmin } = useRBAC();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [etabId, setEtabId] = useState('');
  const [sheet, setSheet] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTm = useRef<number>();

  useEffect(() => {
    let alive = true;
    const key = electionIdOverride || slug;
    if (!key) { setState({ kind: 'error', message: 'Élection introuvable' }); return; }
    setState({ kind: 'loading' });
    (async () => {
      try {
        const row = await fetchElectionRow(key, !!electionIdOverride);
        if (!row) throw new Error('Élection introuvable');
        const r = await loadElectionResults(row.id, isAdminPreview);
        if (alive) setState({ kind: 'ready', row, r });
      } catch (e: any) {
        if (alive) setState({ kind: 'error', message: e?.message === 'Élection non trouvée' || e?.message === 'Élection introuvable' ? 'Élection introuvable' : 'Impossible de charger les résultats.' });
      }
    })();
    return () => { alive = false; };
  }, [slug, electionIdOverride, isAdminPreview]);

  const vm = useMemo(() => {
    if (state.kind !== 'ready') return null;
    const meta = toPublicElection(state.row, state.r);
    const v = buildResultsVM(meta, state.r, getRegisteredVotersLabel(state.row.type));
    // Résultats non publiés (hors aperçu admin) : on n'affiche que l'en-tête.
    if (!isAdminPreview && !isElectionPublishedForPublic(state.row)) return { ...v, unions: [], leader: undefined, hasResults: false, etabs: [] };
    return v;
  }, [state, isAdminPreview]);

  useEffect(() => { if (vm && !vm.etabs.some((e) => e.id === etabId)) setEtabId(vm.etabs[0]?.id ?? ''); }, [vm, etabId]);

  // Fiche ouverte par lien direct (#syndicat-XXX / #candidat-XXX).
  useEffect(() => {
    if (!vm?.hasResults) return;
    const m = decodeURIComponent(window.location.hash).match(/^#(?:syndicat|candidat)-(.+)$/);
    if (!m) return;
    const i = vm.unions.findIndex((u) => u.id === m[1]);
    if (i >= 0) setSheet(i);
  }, [vm]);

  const openSheet = useCallback((i: number) => {
    setSheet(i);
    if (vm) window.history.replaceState(null, '', `#${vm.isPro ? 'syndicat' : 'candidat'}-${encodeURIComponent(vm.unions[i].id)}`);
  }, [vm]);
  const setSheetIndex = useCallback((i: number) => openSheet(i), [openSheet]);
  const closeSheet = useCallback(() => {
    setSheet(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  const showToast = (t: string) => {
    setToast(t);
    window.clearTimeout(toastTm.current);
    toastTm.current = window.setTimeout(() => setToast(null), 2200);
  };
  useEffect(() => () => window.clearTimeout(toastTm.current), []);

  const shareUrl = state.kind === 'ready'
    ? `${window.location.origin}/election/${state.row.slug || state.row.id}/results`
    : window.location.href;
  const copy = () => {
    try { navigator.clipboard?.writeText(shareUrl).catch(() => undefined); } catch { /* presse-papiers indisponible */ }
    showToast('Lien des résultats copié');
  };
  const share = () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (mobile && nav.share) nav.share({ title: vm?.meta.title, url: shareUrl }).catch(() => undefined);
    else copy();
  };

  const canExport = !!vm?.hasResults && isGlobalAdmin && state.kind === 'ready';
  const onExport = canExport && state.kind === 'ready'
    ? () => exportResultsPdf({
      results: state.r.results ?? null,
      centerRows: state.r.centerRows || [],
      bureauRows: state.r.bureauRows || [],
      collegeDetailRows: state.r.collegeDetailRows || [],
      totalSeats: state.r.totalSeats || 0,
      bureauSeatsMap: state.r.bureauSeatsMap || new Map(),
    })
    : undefined;

  // SEO / partage (reprend generateSEOData de l'ancienne page).
  const seo = useMemo(() => {
    if (!vm) return { title: "Résultats d'élection | o'Hitu", description: "Consultez les résultats électoraux en temps réel sur o'Hitu.", image: 'https://www.ohitu.com/images/resultat_election.jpg?v=3' };
    const w = vm.leader;
    let description = `🗳️ ${vm.meta.title}\n\n`;
    if (w) description += `🏆 ${w.name} en tête\n📊 ${frInt(w.votes)} voix (${frPct1(w.pct)})\n`;
    if (vm.part != null) description += `📉 Abstention : ${frPct1(100 - vm.part)}\n`;
    description += "📱 Suivez les résultats en temps réel sur o'Hitu";
    return {
      title: w ? `${w.name} en tête | ${vm.meta.title}` : `Résultats — ${vm.meta.title}`,
      description,
      image: (state.kind === 'ready' && state.row.cover_image_url) || 'https://www.ohitu.com/images/resultat_election.jpg?v=3',
      url: `https://www.ohitu.com/election/${vm.meta.slug}/results`,
    };
  }, [vm, state]);

  const simVisible = vm?.hasResults && state.kind === 'ready'
    && localStorage.getItem(`sim_visible_${state.row.id}`) === 'true'
    && localStorage.getItem(`sim_public_hidden_${state.row.id}`) === 'false';

  return (
    <>
      <SEOHead title={seo.title} description={seo.description} image={seo.image} url={seo.url} type="article" />
      <div className="ohp-root ohp-r" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: FONT_UI, color: C.ink, background: C.bg }}>
        <ResultsNav mobile={mobile} onShare={share} />
        {state.kind === 'loading' && <ResultsSkeleton mobile={mobile} />}
        {state.kind === 'error' && <ResultsError message={state.message} mobile={mobile} />}
        {vm && (
          <main style={{ flex: 1 }}>
            <ResultsHero vm={vm} mobile={mobile} onShare={share} onExport={onExport} />
            {vm.hasResults && (
              <>
                <KeyFigures vm={vm} mobile={mobile} />
                <UnionResults vm={vm} mobile={mobile} onOpen={openSheet} />
                <DetailView vm={vm} mobile={mobile} etabId={etabId} setEtabId={setEtabId} />
                {simVisible && state.kind === 'ready' && (
                  <section style={{ maxWidth: 1240, margin: '0 auto', padding: mobile ? '0 20px 40px' : '0 24px 96px', width: '100%', boxSizing: 'border-box' }}>
                    <SimulationResultsSection electionId={state.row.id} />
                  </section>
                )}
              </>
            )}
          </main>
        )}
        <ResultsFooter mobile={mobile} shareUrl={shareUrl} shareText={vm?.meta.title || "Résultats o'Hitu"} onCopy={copy} />
        <ChatFab mobile={mobile} pulseClass="pulseG" ringColor={mobile ? C.navy900 : C.white} />
        {toast && <CopyToast text={toast} />}
        {vm && sheet != null && vm.unions.length > 0 && (
          <UnionSheet vm={vm} index={sheet} onIndex={setSheetIndex} onClose={closeSheet} mobile={mobile} etabId={etabId} />
        )}
      </div>
    </>
  );
};

const ResultsSkeleton: React.FC<{ mobile: boolean }> = ({ mobile }) => (
  <main aria-busy="true" aria-label="Chargement des résultats" style={{ flex: 1, background: `linear-gradient(180deg, ${C.heroWash}, ${C.bg})` }}>
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: mobile ? '24px 20px' : '56px 24px 72px', display: 'grid', gridTemplateColumns: mobile ? '1fr' : 'repeat(auto-fit, minmax(min(480px, 100%), 1fr))', gap: mobile ? 16 : 48 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {[[120, 26], [180, 30], ['92%', mobile ? 70 : 120], ['70%', 20], ['85%', 44]].map(([w, h], i) => (
          <div key={i} className="skel" style={{ width: w, height: h, borderRadius: 12, animationDelay: `${i * 0.08}s` }} />
        ))}
      </div>
      <div className="skel" style={{ height: mobile ? 320 : 460, borderRadius: mobile ? 24 : 28 }} />
    </div>
  </main>
);

const ResultsError: React.FC<{ message: string; mobile: boolean }> = ({ message, mobile }) => (
  <main style={{ flex: 1, display: 'grid', placeItems: 'center', padding: mobile ? '48px 20px' : '96px 24px', background: `linear-gradient(180deg, ${C.heroWash}, ${C.bg})` }}>
    <div className="card" role="alert" style={{ maxWidth: 460, width: '100%', borderRadius: 28, padding: mobile ? 24 : 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
      <img src={OHITU_LOGO} alt="" style={{ width: 56, height: 56, borderRadius: '50%' }} />
      <h1 style={{ margin: 0, fontFamily: FONT_DISPLAY, fontSize: mobile ? 24 : 28, fontWeight: 800, letterSpacing: '-0.02em' }}>{message}</h1>
      <p style={{ margin: 0, fontSize: 15, color: C.text2 }}>Vérifiez le lien ou retrouvez l'élection depuis l'accueil.</p>
      <Link to="/" className="btnp" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, height: 48, padding: '0 20px', borderRadius: 14, fontSize: 15, fontWeight: 600 }}>Retour à l'accueil</Link>
    </div>
  </main>
);

export default PublicResults;
