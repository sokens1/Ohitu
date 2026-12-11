/**
 * Feuille « Toutes les élections » (§3.16, §5.3) — Main.html / AccueilMobile.html.
 * Filtres combinés statut × organisation, recherche normalisée multi-mots avec debounce 600 ms,
 * squelettes pendant l'attente, grille remontée (fondu flou `bi`) à chaque changement, état vide.
 * Le catalogue vient de l'API (fetchPublicCatalog) ; le filtrage se fait sur ce catalogue.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C, FONT_DISPLAY, FONT_UI, type ElectionStatus } from '@/lib/public/tokens';
import { norm, plural } from '@/lib/public/format';
import type { PublicElection } from '@/lib/public/publicElections';
import { ElectionTicketCard } from './ElectionTicketCard';
import { IcClose, IcSearch } from './primitives';
import { useModalA11y } from './a11y';

/** Ouverture / fermeture animée (libout 340 ms puis démontage). */
export function useSheet(outMs = 340) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const t = useRef<number>();
  useEffect(() => () => window.clearTimeout(t.current), []);
  return {
    open, closing,
    show: () => { window.clearTimeout(t.current); setClosing(false); setOpen(true); },
    hide: () => { setClosing(true); window.clearTimeout(t.current); t.current = window.setTimeout(() => { setOpen(false); setClosing(false); }, outMs); },
  };
}

const metaOf = (e: PublicElection) => {
  const parts: string[] = [];
  if (e.unions.length) parts.push(plural(e.unions.length, e.isPro ? 'syndicat' : 'candidat', e.isPro ? 'syndicats' : 'candidats'));
  if (e.seatsTotal) parts.push(plural(e.seatsTotal, 'siège', 'sièges'));
  return parts.join(' · ');
};

const TABS: { id: 'all' | ElectionStatus; label: string }[] = [
  { id: 'all', label: 'Toutes' }, { id: 'live', label: 'En cours' }, { id: 'soon', label: 'À venir' }, { id: 'done', label: 'Terminées' },
];

export interface ElectionsLibrarySheetProps {
  catalog: PublicElection[];
  closing: boolean;
  onClose: () => void;
  mobile: boolean;
}

export const ElectionsLibrarySheet: React.FC<ElectionsLibrarySheetProps> = ({ catalog, closing, onClose, mobile }) => {
  const [q, setQ] = useState('');
  const [qd, setQd] = useState('');
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | ElectionStatus>('all');
  const [org, setOrg] = useState('all');
  const [gen, setGen] = useState(0);
  const timer = useRef<number>();
  const sheetRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bump = () => setGen((g) => g + 1);
  useModalA11y(true, sheetRef, onClose, inputRef);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const v = useMemo(() => {
    const searching = qd.trim().length > 0;
    const toks = norm(qd.trim()).split(/\s+/).filter(Boolean);
    const match = (e: PublicElection) => {
      const h = norm(`${e.title} ${e.org ?? ''} ${e.orgFull ?? ''} ${e.round ?? ''} ${e.date ?? ''} ${metaOf(e)}`);
      return toks.every((t) => h.includes(t));
    };
    const pool = catalog.filter(match);
    const byOrg = pool.filter((e) => org === 'all' || (e.org ?? '—') === org);
    const byStatus = pool.filter((e) => filter === 'all' || e.status === filter);
    const items = byOrg.filter((e) => filter === 'all' || e.status === filter);
    const orgNames: string[] = [];
    catalog.forEach((e) => { const o = e.org ?? '—'; if (!orgNames.includes(o)) orgNames.push(o); });
    orgNames.sort((x, y) => (x === '—' ? 1 : 0) - (y === '—' ? 1 : 0));
    const extra = items.filter((e) => !e.featured).length;
    return {
      searching, items, extra,
      tabs: TABS.map((t) => ({ ...t, n: byOrg.filter((e) => t.id === 'all' || e.status === t.id).length })),
      orgs: [{ id: 'all', label: 'Toutes les organisations' }, ...orgNames.map((o) => ({ id: o, label: o === '—' ? 'Sans organisation' : o }))]
        .map((o) => ({ ...o, n: byStatus.filter((e) => o.id === 'all' || (e.org ?? '—') === o.id).length })),
    };
  }, [catalog, qd, org, filter]);

  const onQ = (val: string) => {
    window.clearTimeout(timer.current);
    if (!val.trim()) { setQ(val); setQd(''); setLoading(false); bump(); return; }
    setQ(val); setLoading(true);
    timer.current = window.setTimeout(() => { setQd(val); setLoading(false); bump(); }, 600);
  };
  const clearQ = () => { window.clearTimeout(timer.current); setQ(''); setQd(''); setLoading(false); bump(); inputRef.current?.focus(); };
  const reset = () => { window.clearTimeout(timer.current); setQ(''); setQd(''); setFilter('all'); setOrg('all'); setLoading(false); bump(); };

  const n = v.items.length;
  const out = closing ? ' libout' : '';
  const gridCols = mobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))';
  const gridGap = mobile ? '12px 10px' : 20;

  const field = (
    <div className="field" style={{ display: 'flex', alignItems: 'center', gap: 10, height: mobile ? 50 : 48, padding: '0 8px 0 14px', borderRadius: 14, minWidth: 0 }}>
      <IcSearch size={18} stroke={C.text3} />
      <input ref={inputRef} id="libq" type="search" autoComplete="off" aria-label="Rechercher dans toutes les élections" value={q}
        onChange={(ev) => onQ(ev.target.value)} placeholder="Rechercher une élection"
        style={{ flex: 1, minWidth: 0, height: '100%', font: `500 ${mobile ? 16 : 15.5}px ${FONT_UI}`, color: C.ink }} />
      {loading && <span className="spin" aria-hidden="true" style={{ flex: 'none', width: 18, height: 18, borderRadius: '50%', border: `2.5px solid ${C.fieldBorder}`, borderTopColor: C.blue600 }} />}
      {q.length > 0 && (
        <button type="button" className="clr" onClick={clearQ} aria-label="Effacer la recherche" style={{ flex: 'none', width: 32, height: 32, border: 0, borderRadius: 9, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <IcClose size={15} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );

  const tabs = (
    <div role="tablist" aria-label="Filtrer par statut" style={{ display: 'flex', gap: 6, flexWrap: mobile ? 'nowrap' : 'wrap', width: mobile ? 'max-content' : undefined }}>
      {v.tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={filter === t.id} className={`ltab${filter === t.id ? ' ltabon' : ''}`}
          onClick={() => { setFilter(t.id); bump(); }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 14px', borderRadius: 12, font: `600 14px ${FONT_UI}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {t.label}<span className="num" style={{ fontSize: 12, opacity: 0.6 }}>{t.n}</span>
        </button>
      ))}
    </div>
  );

  const chips = (
    <div role="group" aria-label="Filtrer par organisation" className="ohp-noscroll" style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none' }}>
      {v.orgs.map((o) => (
        <button key={o.id} type="button" aria-pressed={org === o.id} className={`lchip${org === o.id ? ' lchipon' : ''}`}
          onClick={() => { setOrg(o.id); bump(); }}
          style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', borderRadius: 999, font: `600 13px ${FONT_UI}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {o.label}<span className="num" style={{ fontSize: 11.5, opacity: 0.55 }}>{o.n}</span>
        </button>
      ))}
    </div>
  );

  const closeBtn = (
    <button type="button" className="xbtn" onClick={onClose} aria-label="Fermer" style={{ flex: 'none', width: 44, height: 44, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
      <IcClose size={18} />
    </button>
  );

  const body = (
    <>
      <div role="status" aria-live="polite" style={{ minHeight: 22, fontSize: mobile ? 13 : 14, color: C.text2 }}>
        {!loading && v.searching && (
          <span><strong className="num" style={{ color: C.ink }}>{plural(n, 'résultat', 'résultats')} pour « {qd} »</strong>{v.extra ? ` · dont ${v.extra} hors de la sélection de l’accueil` : ''}</span>
        )}
        {!loading && !v.searching && (
          <span><strong className="num" style={{ color: C.ink }}>{plural(n, 'élection', 'élections')}</strong> · en cours et à venir en premier</span>
        )}
      </div>
      {loading && (
        <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: gridCols, gap: gridGap }}>
          {[0, 0.12, 0.24, 0.36].map((d) => (
            <div key={d} className="skel" style={{ height: mobile ? 330 : 340, borderRadius: mobile ? 18 : 26, animationDelay: `${d}s` }} />
          ))}
        </div>
      )}
      {!loading && n > 0 && (
        <div key={gen} style={{ display: 'grid', gridTemplateColumns: gridCols, gap: gridGap }}>
          {v.items.map((e, i) => (
            <ElectionTicketCard key={e.id} election={e} variant={mobile ? 'compact' : 'full'} archived={!e.featured}
              className="bi" style={{ animationDelay: `${(Math.min(i, 8) * 0.06).toFixed(2)}s` }} />
          ))}
        </div>
      )}
      {!loading && n === 0 && (
        <div key={`e${gen}`} className="bi" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: mobile ? '40px 12px' : '80px 24px', textAlign: 'center' }}>
          <span style={{ fontSize: 15, color: C.text2 }}>{v.searching ? `Aucune élection pour « ${qd} ». Essayez un autre mot.` : 'Aucune élection pour ces filtres.'}</span>
          <button type="button" className="chip" onClick={reset} style={{ height: 44, padding: '0 18px', borderRadius: 999, font: `600 14px ${FONT_UI}`, cursor: 'pointer' }}>Réinitialiser</button>
        </div>
      )}
    </>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 55 }}>
      <button type="button" className={`libscrim${out}`} onClick={onClose} aria-label="Fermer la recherche" tabIndex={-1}
        style={{ position: 'absolute', inset: 0, border: 0, background: 'rgba(226,232,246,.72)', WebkitBackdropFilter: 'blur(8px)', backdropFilter: 'blur(8px)', cursor: 'pointer' }} />
      {mobile ? (
        <section ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="mlib-t" className={`libsheet${out}`}
          style={{ position: 'absolute', left: 0, right: 0, top: 8, bottom: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '26px 26px 0 0', background: C.surface2, color: C.ink, boxShadow: '0 -30px 60px -20px rgba(8,17,46,.35)', fontFamily: FONT_UI }}>
          <div style={{ flex: 'none', display: 'grid', placeItems: 'center', padding: '10px 0 0' }}><span style={{ width: 40, height: 5, borderRadius: 99, background: C.fieldBorder }} /></div>
          <header style={{ flex: 'none', padding: '10px 18px 14px', display: 'flex', flexDirection: 'column', gap: 12, borderBottom: `1px solid ${C.line2b}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <h2 id="mlib-t" style={{ margin: 0, fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>Toutes les élections</h2>
              {closeBtn}
            </div>
            {field}
            <div className="ohp-noscroll" style={{ overflowX: 'auto', margin: '0 -18px', padding: '0 18px', scrollbarWidth: 'none' }}>{tabs}</div>
            {chips}
          </header>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 18px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>{body}</div>
        </section>
      ) : (
        <section ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="lib-t" className={`libsheet${out}`}
          style={{ position: 'absolute', left: 12, right: 12, top: 12, bottom: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '28px 28px 0 0', background: C.surface2, color: C.ink, boxShadow: '0 -30px 80px -30px rgba(8,17,46,.35), 0 0 0 1px rgba(11,21,51,.06)', fontFamily: FONT_UI }}>
          <header style={{ flex: 'none', borderBottom: `1px solid ${C.line2b}` }}>
            <div style={{ maxWidth: 1320, margin: '0 auto', padding: '28px 32px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <h2 id="lib-t" style={{ margin: 0, fontFamily: FONT_DISPLAY, fontSize: 26, fontWeight: 800, letterSpacing: '-0.025em' }}>Toutes les élections</h2>
                  <p style={{ margin: 0, fontSize: 14.5, color: C.text3 }}>Chaque scrutin publié sur o'Hitu. Ouvrez-en un pour consulter ses résultats.</p>
                </div>
                {closeBtn}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                {tabs}
                <div style={{ width: 'min(380px, 100%)' }}>{field}</div>
              </div>
              {chips}
            </div>
          </header>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
            <div style={{ maxWidth: 1320, margin: '0 auto', padding: '22px 32px 56px', display: 'flex', flexDirection: 'column', gap: 18 }}>{body}</div>
          </div>
        </section>
      )}
    </div>
  );
};
