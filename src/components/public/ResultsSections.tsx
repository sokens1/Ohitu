/**
 * Page résultats (DESIGN_SPEC §3.2, §3.10–3.14, §4.2) — Resultats.html (1440) / ResultatsMobile.html (390).
 * Valeurs inline reprises des maquettes ; animations/hover via les classes `.ohp-r` de src/styles/ohitu-public.css.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { C, FONT_DISPLAY, FONT_UI, OHITU_LOGO, STATUS } from '@/lib/public/tokens';
import { frInt, frPct1, frPct2, plural } from '@/lib/public/format';
import { seatDotSize, type DetailGroupVM, type EtabVM, type ResultsVM, type UnionVM } from '@/lib/public/resultsVM';
import { usePrefersReducedMotion } from './a11y';
import {
  IcArrow, IcArrowDown, IcBallot, IcCalendar, IcCheck, IcChevD, IcChevL, IcChevR, IcDownload, IcEtab, IcEtabDoor, IcEye,
  IcGrid, IcHome, IcInfo, IcLayers, IcLink, IcList, IcPercent, IcSeat, IcShare, IcStar, IcTrend, IcTrophy, IcTrophyS, IcUser, IcUsers,
} from './primitives';

const jak: React.CSSProperties = { fontFamily: FONT_DISPLAY };

/** Logos de marque (repris de l'icône WhatsApp existante du projet ; « f » Facebook sur disque bleu). */
const BrandWhatsApp: React.FC<{ size: number }> = ({ size }) => (
  <svg aria-hidden="true" viewBox="0 0 32 32" width={size} height={size} style={{ flex: 'none' }}>
    <path d="M27.5 16c0 6.352-5.148 11.5-11.5 11.5-2.012 0-3.904-.516-5.548-1.42L4.5 27.5l1.47-5.8A11.42 11.42 0 0 1 4.5 16C4.5 9.648 9.648 4.5 16 4.5S27.5 9.648 27.5 16Z" fill={C.whatsapp} />
    <path d="M13.9 10.7c-.2-.45-.41-.46-.6-.47-.16-.01-.34-.01-.52-.01s-.48.07-.73.35c-.25.28-.96.94-.96 2.3 0 1.36.98 2.67 1.12 2.86.14.19 1.9 3.04 4.73 4.14 2.34.92 2.82.74 3.33.69.51-.05 1.64-.67 1.870-1.32.23-.65.23-1.21.16-1.32-.07-.11-.25-.18-.52-.32-.27-.14-1.64-.81-1.9-.91-.25-.09-.44-.14-.63.14-.19.28-.73.91-.9 1.09-.16.19-.33.21-.61.07-.27-.14-1.14-.42-2.18-1.34-.8-.71-1.34-1.580-1.5-1.86-.16-.28-.02-.43.12-.57.12-.12.28-.33.42-.5.14-.16.19-.28.28-.47.09-.19.05-.35-.02-.49-.07-.14-.62-1.53-.86-2.08Z" fill="#fff" />
  </svg>
);
const BrandFacebook: React.FC<{ size: number }> = ({ size }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} style={{ flex: 'none' }}>
    <circle cx="12" cy="12" r="11" fill={C.facebook} />
    <path d="M15.5 8H14c-.6 0-1 .4-1 1v1.6h2.4l-.35 2.4H13V19h-2.6v-6H8.6v-2.4h1.8V8.8C10.4 6.9 11.5 6 13.3 6h2.2Z" fill="#fff" />
  </svg>
);
const W = 1240;
const seatWord = (n: number) => (n > 1 ? 'sièges' : 'siège');

/* ------------------------------------------------------------- Count-up §5.2 */
/** 0 → 1 en 1,5 s, `ease = 1 − (1 − t)^3` ; immédiat si mouvement réduit. */
export const useEase = (ms = 1500) => {
  const reduced = usePrefersReducedMotion();
  const [e, setE] = useState(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { setE(1); return; }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setE(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reduced, ms]);
  return e;
};

/** Nombre qui compte (composant isolé pour ne pas re-rendre toute la page à chaque frame). */
const Num: React.FC<{ v: number | null | undefined; fmt?: (n: number) => string }> = ({ v, fmt = frInt }) => {
  const e = useEase();
  return <>{v == null ? '—' : fmt(v * e)}</>;
};

/* ------------------------------------------------------------- Logo syndicat */
export const UnionAvatar: React.FC<{ u: Pick<UnionVM, 'name' | 'logo' | 'color' | 'on'>; size: number; radius: number | string; shadow?: string; style?: React.CSSProperties; alt?: string }> = ({ u, size, radius, shadow, style, alt = '' }) =>
  u.logo
    ? <img src={u.logo} alt={alt} style={{ flex: 'none', width: size, height: size, borderRadius: radius, objectFit: 'cover', display: 'block', boxShadow: shadow, background: C.surface, ...style }} />
    : <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} style={{ flex: 'none', width: size, height: size, borderRadius: radius, boxShadow: shadow, background: u.color, color: u.on, display: 'grid', placeItems: 'center', ...jak, fontWeight: 800, fontSize: Math.round(size * 0.34), ...style }}>{u.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?'}</span>;

/* -------------------------------------------------------------- Navigation §3.2 */
export const ResultsNav: React.FC<{ mobile: boolean; onShare: () => void }> = ({ mobile, onShare }) => {
  if (mobile) {
    return (
      <header style={{ position: 'sticky', top: 0, zIndex: 20, height: 64, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.86)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderBottom: `1px solid ${C.line}`, boxSizing: 'border-box' }}>
        <Link to="/" aria-label="Retour à l'accueil" style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', color: C.ink }}><IcChevL size={22} /></Link>
        <img src={OHITU_LOGO} alt="" style={{ width: 30, height: 30, borderRadius: '50%' }} />
        <span style={{ flex: 1, ...jak, fontWeight: 800, fontSize: 18 }}>o'Hitu</span>
        <button type="button" onClick={onShare} aria-label="Partager les résultats" style={{ width: 44, height: 44, border: 0, borderRadius: 12, background: C.muted, color: C.blue600, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IcShare size={19} /></button>
      </header>
    );
  }
  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 20, background: 'rgba(255,255,255,.82)', backdropFilter: 'saturate(1.6) blur(14px)', WebkitBackdropFilter: 'saturate(1.6) blur(14px)', borderBottom: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: W, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: C.ink }}>
          <img src={OHITU_LOGO} alt="" style={{ width: 38, height: 38, borderRadius: '50%', boxShadow: `0 0 0 1px ${C.line}` }} />
          <span style={{ ...jak, fontWeight: 800, fontSize: 22, letterSpacing: '-0.02em' }}>o'Hitu</span>
        </Link>
        <nav aria-label="Navigation principale" style={{ display: 'flex', gap: 4, flexWrap: 'wrap', fontSize: 14.5, fontWeight: 500 }}>
          <a className="navlink navon" href="#top" aria-current="page" style={{ padding: '9px 14px', borderRadius: 10 }}>Résultats</a>
          <a className="navlink" href="#candidats" style={{ padding: '9px 14px', borderRadius: 10 }}>Candidats</a>
          <a className="navlink" href="#centres" style={{ padding: '9px 14px', borderRadius: 10 }}>Centres / Bureaux</a>
        </nav>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="btns" to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: '0 16px', borderRadius: 12, fontSize: 14.5, fontWeight: 600, textDecoration: 'none' }}><IcHome size={18} />Accueil</Link>
        </div>
      </div>
    </header>
  );
};

/* ------------------------------------------------------------------- Hero §4.2 */
const splitTitle = (title: string, org?: string, year?: string): [string, string | null] => {
  if (org && year) {
    const suffix = `${org} ${year}`;
    if (title.toLowerCase().endsWith(suffix.toLowerCase())) return [title.slice(0, title.length - suffix.length).trimEnd(), title.slice(title.length - suffix.length)];
  }
  return [title, null];
};

const StatusChip: React.FC<{ vm: ResultsVM; mobile: boolean }> = ({ vm, mobile }) => {
  const st = STATUS[vm.meta.status];
  const pulse = vm.meta.status === 'done' ? 'pulse' : vm.meta.status === 'live' ? 'pulseG' : undefined;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: mobile ? 7 : 8, padding: mobile ? '5px 10px' : '6px 12px', borderRadius: 999, background: st.chipBg, border: `1px solid ${st.chipBorder}`, color: st.chipText, fontSize: mobile ? 12.5 : 13, fontWeight: 600 }}>
      <span className={pulse} style={{ width: 7, height: 7, borderRadius: '50%', background: st.dot }} />{st.label}
    </span>
  );
};

const Provisional: React.FC<{ text: string; mobile: boolean; className?: string }> = ({ text, mobile, className }) => (
  <p className={className} style={{ margin: 0, display: 'flex', gap: mobile ? 8 : 10, alignItems: 'flex-start', fontSize: mobile ? 12.5 : 13.5, lineHeight: mobile ? 1.45 : 1.5, color: C.warnText, background: C.warnBg, border: `1px solid ${C.warnBorder}`, padding: mobile ? '10px 12px' : '12px 14px', borderRadius: 12, maxWidth: mobile ? undefined : 540 }}>
    <IcInfo size={mobile ? 16 : 18} stroke={C.warnIcon} style={{ flex: 'none', marginTop: 1 }} />{text}
  </p>
);

interface HeroProps { vm: ResultsVM; mobile: boolean; onShare: () => void; onExport?: () => void }

export const ResultsHero: React.FC<HeroProps> = ({ vm, mobile, onShare, onExport }) => {
  const m = vm.meta;
  const [head, tail] = splitTitle(m.title, m.org, m.calendar?.year);
  const crumbs = [m.org ? `Élections ${m.org}${m.calendar?.year ? ` ${m.calendar.year}` : ''}` : 'Élections', m.tour || m.kind || m.title];
  const metaChips: { ic?: React.ReactNode; t: string }[] = [
    { ic: <IcCalendar size={mobile ? 15 : 17} stroke={C.blue600} />, t: m.date || m.tour || '—' },
    ...(vm.etabs.length && vm.etabs[0].id !== '_none' ? [{ ic: <IcEtab size={17} stroke={C.blue600} />, t: plural(vm.etabs.length, 'établissement', 'établissements') }] : []),
    ...(vm.isPro && vm.allColleges.length ? [{ ic: <IcLayers size={17} stroke={C.blue600} />, t: plural(vm.allColleges.length, 'collège', 'collèges') }] : []),
    ...(vm.unions.length ? [{ ic: <IcUser size={17} stroke={C.blue600} />, t: plural(vm.unions.length, vm.noun.one, vm.noun.many) }] : []),
    ...(vm.isPro && vm.seatsTotal ? [{ ic: <IcSeat size={17} stroke={C.blue600} />, t: `${vm.seatsTotal} ${vm.seatsTotal > 1 ? 'sièges en lice' : 'siège en lice'}` }] : []),
  ];
  const h1 = (
    <h1 className={mobile ? 'fu d1' : 'fu d2'} style={mobile
      ? { margin: 0, ...jak, fontSize: 30, lineHeight: 1.08, letterSpacing: '-0.03em', fontWeight: 800, overflowWrap: 'anywhere' }
      : { margin: 0, ...jak, fontSize: 'clamp(36px, 4.2vw, 56px)', lineHeight: 1.05, letterSpacing: '-0.035em', fontWeight: 800, textWrap: 'balance', overflowWrap: 'anywhere' } as React.CSSProperties}>
      {head}{tail && <> <span style={{ color: C.blue600 }}>{tail}</span></>}
    </h1>
  );
  const lead = <p className={mobile ? 'fu d2' : 'fu d3'} style={{ margin: 0, fontSize: mobile ? 15.5 : 18, lineHeight: mobile ? 1.5 : 1.55, color: C.text2, maxWidth: mobile ? undefined : 540 }}>Consultez les résultats, mis à jour pour cette élection.</p>;
  const verdict = vm.hasResults ? <Verdict vm={vm} mobile={mobile} /> : <NoResults vm={vm} mobile={mobile} />;

  if (mobile) {
    return (
      <section id="top" style={{ position: 'relative', overflow: 'hidden', padding: '24px 20px 28px', display: 'flex', flexDirection: 'column', gap: 16, background: `linear-gradient(180deg, ${C.heroWash}, ${C.bg})`, isolation: 'isolate' }}>
        <div className="dots" aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, WebkitMaskImage: 'linear-gradient(180deg, #000, transparent 90%)', maskImage: 'linear-gradient(180deg, #000, transparent 90%)', backgroundSize: '20px 20px' }} />
        <div className="fu" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <StatusChip vm={vm} mobile />
          {(m.tour || m.kind) && <span style={{ padding: '5px 10px', borderRadius: 999, background: C.surface, border: `1px solid ${C.line}`, color: C.text2, fontSize: 12.5, fontWeight: 600 }}>{m.tour || m.kind}</span>}
        </div>
        {h1}{lead}
        <div className="fu d3" style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -20px', padding: '0 20px 4px', scrollbarWidth: 'none' }}>
          {metaChips.map((c, i) => (
            <span key={i} style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 11px', borderRadius: 10, background: C.surface, border: `1px solid ${C.line}`, fontSize: 13, fontWeight: 500 }}>{i === 0 && c.ic}{c.t}</span>
          ))}
        </div>
        {onExport && (
          <button type="button" className="btns fu d3" onClick={onExport} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 12, font: `600 14.5px ${FONT_UI}`, cursor: 'pointer' }}><IcDownload size={17} />Télécharger les résultats (PDF)</button>
        )}
        {verdict}
        {vm.hasResults && <Provisional text={vm.provisional} mobile className="fu d5" />}
      </section>
    );
  }

  return (
    <section id="top" style={{ position: 'relative', overflow: 'hidden', background: `linear-gradient(180deg, ${C.heroWash} 0%, ${C.bg} 100%)`, isolation: 'isolate' }}>
      <div className="dots" aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, WebkitMaskImage: 'linear-gradient(180deg, #000 0%, transparent 85%)', maskImage: 'linear-gradient(180deg, #000 0%, transparent 85%)' }} />
      <div style={{ maxWidth: W, margin: '0 auto', padding: '56px 24px 72px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(480px, 100%), 1fr))', gap: 48, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
          <nav className="fu" aria-label="Fil d'Ariane" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: C.text3, flexWrap: 'wrap' }}>
            <Link to="/" style={{ color: C.text3, textDecoration: 'none' }}>Accueil</Link>
            <IcChevR size={14} strokeWidth={2} />
            <span>{crumbs[0]}</span>
            <IcChevR size={14} strokeWidth={2} />
            <span aria-current="page" style={{ color: C.ink, fontWeight: 600 }}>{crumbs[1]}</span>
          </nav>
          <div className="fu d1" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <StatusChip vm={vm} mobile={false} />
            <span style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 12px', borderRadius: 999, background: C.surface, border: `1px solid ${C.line}`, color: C.text2, fontSize: 13, fontWeight: 600 }}>{vm.isPro ? 'Élection professionnelle' : (m.kind || 'Élection')}</span>
          </div>
          {h1}{lead}
          <ul className="fu d4" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {metaChips.map((c, i) => (
              <li key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderRadius: 12, background: C.surface, border: `1px solid ${C.line}`, fontSize: 14, fontWeight: 500 }}>{c.ic}{c.t}</li>
            ))}
          </ul>
          <div className="fu d5" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {vm.hasResults && (
              <a className="btnp" href="#candidats" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, height: 52, padding: '0 22px', borderRadius: 14, fontSize: 15.5, fontWeight: 600 }}>Voir les résultats<IcArrowDown size={18} /></a>
            )}
            <button type="button" className="btns" onClick={onShare} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, height: 52, padding: '0 20px', borderRadius: 14, font: `600 15.5px ${FONT_UI}`, cursor: 'pointer' }}><IcShare size={18} />Partager</button>
            {onExport && (
              <button type="button" className="btns" onClick={onExport} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, height: 52, padding: '0 20px', borderRadius: 14, font: `600 15.5px ${FONT_UI}`, cursor: 'pointer' }}><IcDownload size={18} />Télécharger (PDF)</button>
            )}
          </div>
          {vm.hasResults && <Provisional text={vm.provisional} mobile={false} className="fu d6" />}
        </div>
        {verdict}
      </div>
    </section>
  );
};

/* --------------------------------------------------------------- Verdict §3.10 */
const MAXTOP = 6;

const Verdict: React.FC<{ vm: ResultsVM; mobile: boolean }> = ({ vm, mobile }) => {
  const w = vm.leader!;
  const m = vm.meta;
  const done = m.status === 'done';
  const top = vm.unions.length <= MAXTOP ? vm.unions : vm.unions.slice(0, MAXTOP - 1);
  const rest = vm.unions.length <= MAXTOP ? [] : vm.unions.slice(MAXTOP - 1);
  const othersLabel = `+ ${rest.length} autres · ${frPct1(rest.reduce((s, u) => s + u.pct, 0))}`;
  const barAria = `Répartition des voix : ${vm.unions.map((u) => `${u.name} ${frPct2(u.pct)}`).join(', ')}`;
  const orgLogo = m.orgLogo
    ? <img src={m.orgLogo} alt={mobile ? `Organisé par ${m.org}` : (m.org || '')} style={{ height: mobile ? 28 : 34, width: 'auto' }} />
    : m.org ? <strong style={{ color: C.ink, fontSize: mobile ? 13 : 14 }}>{m.org}</strong> : null;
  const label = done ? 'Verdict · dépouillement terminé' : 'Tendance · dépouillement en cours';
  const ring = w.winner ? `0 0 0 ${mobile ? 3 : 4}px #fff, 0 0 0 ${mobile ? 5 : 6}px ${C.gold}${mobile ? '' : ', 0 18px 30px -14px rgba(176,122,0,.6)'}` : `0 0 0 ${mobile ? 3 : 4}px #fff, 0 0 0 ${mobile ? 5 : 6}px ${C.fieldBorder}`;
  const score = vm.isPro && vm.seatsTotal
    ? <><strong className="num" style={{ color: C.ink }}>{w.seats} {seatWord(w.seats)} sur {vm.seatsTotal}</strong> · <span className="num">{mobile ? frPct1(w.pct) : frPct2(w.pct)}</span>{mobile ? '' : ' des voix'}</>
    : <><strong className="num" style={{ color: C.ink }}>{frInt(w.votes)} voix</strong> · <span className="num">{mobile ? frPct1(w.pct) : frPct2(w.pct)}</span>{mobile ? '' : ' des voix'}</>;

  const bar = (
    <div role="img" aria-label={barAria} style={{ display: 'flex', height: mobile ? 32 : 40, borderRadius: mobile ? 10 : 12, overflow: 'hidden', background: C.track, gap: 2 }}>
      {vm.unions.map((u) => (
        <div key={u.id} className="grow" style={{ width: `${u.pct}%`, minWidth: 4, background: u.color, color: u.on, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', whiteSpace: 'nowrap', ...jak, fontWeight: 800, fontSize: mobile ? 12.5 : 14 }}>
          <span className="num">{u.pct >= 12 ? frPct1(u.pct) : ''}</span>
        </div>
      ))}
    </div>
  );
  const legendRight = (u: UnionVM) => (vm.isPro ? `${frPct1(u.pct)} · ${u.seats} s.` : frPct1(u.pct));

  return (
    <article className={mobile ? 'card fu d4' : 'card fu d3'} aria-label="Verdict de l'élection" style={{ borderRadius: mobile ? 24 : 28, padding: mobile ? 20 : 28, display: 'flex', flexDirection: 'column', gap: mobile ? 18 : 22, position: 'relative', overflow: 'hidden', minWidth: 0, marginTop: mobile ? 6 : undefined }}>
      <div aria-hidden="true" style={mobile
        ? { position: 'absolute', top: -90, right: -90, width: 220, height: 220, borderRadius: '50%', background: `radial-gradient(circle, ${C.goldHaloM}, rgba(245,180,0,0) 70%)` }
        : { position: 'absolute', top: -120, right: -120, width: 320, height: 320, borderRadius: '50%', background: `radial-gradient(circle, ${C.goldHalo}, rgba(245,180,0,0) 70%)` }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: mobile ? 8 : 12, flexWrap: mobile ? undefined : 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: mobile ? 7 : 8, fontSize: mobile ? 11.5 : 12.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: C.text3 }}>
          <span className="pulseG" style={{ width: mobile ? 7 : 8, height: mobile ? 7 : 8, borderRadius: '50%', background: C.green500 }} />{mobile ? (done ? 'Verdict' : 'Tendance') : label}
        </span>
        {orgLogo && (mobile ? orgLogo : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 13, color: C.text3 }}>Organisé par{orgLogo}</span>)}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: mobile ? 16 : 20, minWidth: 0 }}>
        <div style={{ position: 'relative', flex: 'none' }}>
          <UnionAvatar u={w} size={mobile ? 68 : 88} radius={mobile ? 19 : 24} shadow={ring} alt={`Logo ${w.name}`} />
          {w.winner && (
            <span className="pop" style={{ position: 'absolute', right: mobile ? -8 : -10, bottom: mobile ? -8 : -10, width: mobile ? 30 : 36, height: mobile ? 30 : 36, borderRadius: '50%', background: C.gold, border: '3px solid #fff', display: 'grid', placeItems: 'center', color: C.goldDeep }}>
              {mobile ? <IcTrophyS size={15} /> : <IcTrophy size={18} />}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 5 : 6, minWidth: 0 }}>
          <span className="shine" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: mobile ? '3px 9px' : '4px 10px', borderRadius: 999, backgroundColor: C.goldBg, color: C.goldText, fontSize: mobile ? 11 : 12, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase' }}>En tête</span>
          <span style={{ ...jak, fontSize: mobile ? 28 : 36, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, overflowWrap: 'anywhere' }}>{w.name}</span>
          <span className={mobile ? 'num' : undefined} style={{ fontSize: mobile ? 13.5 : 15, color: C.text2 }}>{!mobile && (w.winner ? 'remporte ' : 'en tête avec ')}{score}</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {!mobile && <span style={{ fontSize: 13, fontWeight: 600, color: C.text2 }}>Répartition des voix exprimées</span>}
        {bar}
        {mobile ? (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {top.map((u) => (
              <li key={u.id} style={{ display: 'grid', gridTemplateColumns: '10px minmax(0, 1fr) auto auto', gap: 8, alignItems: 'center', fontSize: 13.5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: u.color }} />
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</strong>
                <span className="num" style={{ color: C.text2 }}>{frPct1(u.pct)}</span>
                <span className="num" style={{ minWidth: 62, textAlign: 'right', fontWeight: 700 }}>{vm.isPro ? `${u.seats} ${seatWord(u.seats)}` : `${frInt(u.votes)} voix`}</span>
              </li>
            ))}
            {rest.length > 0 && <li style={{ fontSize: 13, color: C.text3, paddingLeft: 18 }}>{othersLabel}</li>}
          </ul>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(200px, 100%), 1fr))', gap: '8px 16px' }}>
            {top.map((u) => (
              <li key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, minWidth: 0 }}>
                <span style={{ flex: 'none', width: 10, height: 10, borderRadius: 3, background: u.color }} />
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{u.name}</strong>
                <span className="num" style={{ marginLeft: 'auto', color: C.text2, whiteSpace: 'nowrap' }}>{legendRight(u)}</span>
              </li>
            ))}
            {rest.length > 0 && <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: C.text2 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: C.others }} />{othersLabel}</li>}
          </ul>
        )}
      </div>

      {!mobile && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, paddingTop: 20, borderTop: `1px solid ${C.line2}` }}>
          {[
            vm.isPro ? { l: 'Sièges attribués', v: vm.seatsTotal ? String(vm.seatsTotal) : '—' } : { l: 'Suffrages exprimés', v: frInt(vm.exprimes) },
            { l: `${vm.noun.Many} en lice`, v: String(vm.unions.length) },
            { l: 'Participation', v: null as string | null },
          ].map((s) => (
            <div key={s.l} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12.5, color: C.text3 }}>{s.l}</span>
              <span className="num" style={{ ...jak, fontWeight: 800, fontSize: 22 }}>{s.v ?? <Num v={vm.part} fmt={frPct2} />}</span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
};

const NoResults: React.FC<{ vm: ResultsVM; mobile: boolean }> = ({ vm, mobile }) => {
  const soon = vm.meta.status === 'soon';
  return (
    <article className="card fu d3" aria-label="Résultats" style={{ borderRadius: mobile ? 24 : 28, padding: mobile ? 22 : 32, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14, minWidth: 0 }}>
      <span style={{ width: 54, height: 54, borderRadius: 16, background: C.tintBlue, color: C.blue600, display: 'grid', placeItems: 'center' }}>{soon ? <IcCalendar size={26} /> : <IcBallot size={26} />}</span>
      <h2 style={{ margin: 0, ...jak, fontSize: mobile ? 22 : 26, fontWeight: 800, letterSpacing: '-0.02em' }}>{soon ? 'Bientôt' : 'Résultats à venir'}</h2>
      <p style={{ margin: 0, fontSize: mobile ? 14.5 : 15.5, lineHeight: 1.55, color: C.text2 }}>
        {soon
          ? `Le vote n'a pas encore commencé${vm.meta.date ? ` : rendez-vous le ${vm.meta.date}` : ''}.`
          : 'Les résultats de ce scrutin ne sont pas encore publiés. Revenez un peu plus tard.'}
      </p>
    </article>
  );
};

/* ------------------------------------------------------------ Chiffres clés §3.11 */
export const KeyFigures: React.FC<{ vm: ResultsVM; mobile: boolean }> = ({ vm, mobile }) => {
  const p = vm.part;
  const ringOff = p != null ? (326.73 * (1 - p / 100)).toFixed(2) : '326.73';
  const vtPct = p ?? 0;
  const exPct = vm.inscritsPublished ? Math.min((vm.exprimesKpi / vm.inscritsPublished) * 100, 100) : 0;
  const unitE = vm.isPro ? 'électeurs' : 'inscrits';
  const subE = vm.hasPart ? `Bureaux dépouillés : ${frInt(vm.inscritsPublished)} ${unitE}` : 'Non communiqué';
  const subV = vm.hasPart ? `${frPct2(p)} des inscrits` : 'Non communiqué';
  const subA = vm.hasPart ? `${frInt((vm.inscritsPublished || 0) - (vm.votants || 0))} électeurs n’ont pas voté` : 'Non communiqué';
  const ring = (size: number, fs: number, ls: number) => (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`Participation ${p != null ? frPct2(p) : 'non communiquée'}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="60" cy="60" r="52" fill="none" stroke={C.track} strokeWidth="12" />
        {p != null && <circle className="ring" cx="60" cy="60" r="52" fill="none" stroke={C.blue600} strokeWidth="12" strokeLinecap="round" strokeDasharray="326.73" style={{ strokeDashoffset: ringOff }} />}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: mobile ? 0 : 2 }}>
        <span className="num" style={{ ...jak, fontSize: fs, fontWeight: 800, letterSpacing: mobile ? undefined : '-0.03em' }}><Num v={p} fmt={frPct2} /></span>
        <span style={{ fontSize: ls, color: C.text3 }}>participation</span>
      </div>
    </div>
  );
  const funnelRow = (label: string, v: number | null, w: number, color: string, cls: string) => (
    <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 4 : 6 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: mobile ? undefined : 13.5 }}><span style={{ color: C.text2 }}>{label}</span><strong className="num"><Num v={v} /></strong></span>
      <span style={{ display: 'block', height: mobile ? 8 : 10, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className={cls} style={{ display: 'block', width: `${w}%`, height: '100%', background: color, borderRadius: 99 }} /></span>
    </div>
  );
  const funnel = vm.hasPart ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 14 }}>
      {funnelRow(vm.isPro ? 'Inscrits' : 'Inscrits', vm.inscrits, 100, C.funnel1, 'grow')}
      {funnelRow('Votants', vm.votants, vtPct, C.funnel2, 'grow')}
      {funnelRow('Exprimés', vm.exprimesKpi, exPct, C.blue600, 'grow2')}
    </div>
  ) : mobile ? (
    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: C.text2 }}><strong className="num" style={{ color: C.ink }}>{frInt(vm.exprimesKpi)} exprimés.</strong> Inscrits et votants non encore renseignés.</p>
  ) : (
    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: C.text2, background: C.surface2b, border: `1px dashed ${C.fieldBorder}`, borderRadius: 14, padding: '14px 16px' }}><strong className="num" style={{ color: C.ink }}>{frInt(vm.exprimesKpi)} suffrages exprimés.</strong> Les inscrits et votants de ce tour ne sont pas encore renseignés.</p>
  );
  const tiles = [
    { ic: <IcUsers size={mobile ? 19 : 22} />, bg: C.tintBlue, fg: C.blue600, v: <Num v={vm.inscrits} />, l: mobile ? vm.electorsLabel : (vm.isPro ? 'Électeurs inscrits' : 'Inscrits'), s: subE },
    { ic: <IcBallot size={mobile ? 19 : 22} />, bg: C.net4gBg, fg: C.green700, v: <Num v={vm.votants} />, l: 'Votants', s: subV },
    { ic: <IcTrend size={mobile ? 19 : 22} />, bg: C.tintBlue, fg: C.blue600, v: <Num v={vm.exprimesKpi} />, l: mobile ? 'Exprimés' : 'Suffrages exprimés', s: 'Votes comptabilisés' },
    { ic: <IcPercent size={mobile ? 19 : 22} />, bg: C.orangeTint, fg: C.orangeText, v: <Num v={p != null ? 100 - p : null} fmt={frPct2} />, l: 'Abstention', s: subA },
  ];
  const c = vm.counted;
  const cPct = c && c.total > 0 ? Math.min((c.done / c.total) * 100, 100) : 0;
  const complete = !!c && c.done >= c.total;
  const unitW = (n: number) => (c?.unit === 'siège' ? seatWord(n) : n > 1 ? 'bureaux' : 'bureau');
  const band = c && (
    <article className="rv" style={mobile
      ? { borderRadius: 20, padding: 16, background: complete ? C.net4gBg : C.tintBlue, border: `1px solid ${complete ? C.net4gBorder : C.fieldBorder}`, display: 'flex', flexDirection: 'column', gap: 12 }
      : { borderRadius: 24, padding: '22px 26px', background: complete ? C.net4gBg : C.tintBlue, border: `1px solid ${complete ? C.net4gBorder : C.fieldBorder}`, display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      {(() => {
        const icon = <span style={{ flex: 'none', width: mobile ? 38 : 48, height: mobile ? 38 : 48, borderRadius: '50%', background: complete ? C.green600 : C.blue600, color: C.white, display: 'grid', placeItems: 'center' }}>{complete ? <IcCheck size={mobile ? 20 : 24} strokeWidth={2.6} /> : <IcBallot size={mobile ? 19 : 22} />}</span>;
        const title = <strong style={{ fontSize: mobile ? 15 : 16, color: complete ? C.green800 : C.ink }}>{complete ? 'Dépouillement terminé' : 'Dépouillement en cours'}</strong>;
        const sub = <span className="num" style={{ fontSize: mobile ? 13 : 14, color: complete ? C.net4gText : C.text2 }}>{c.done} sur {c.total} {unitW(c.total)} dépouillés</span>;
        const pct = <span className="num" style={{ ...jak, fontWeight: 800, fontSize: mobile ? 20 : 22, color: complete ? C.green800 : C.blue600 }}>{Math.round(cPct)}{' '}%</span>;
        const track = <div style={{ flex: mobile ? undefined : 1, height: mobile ? 10 : 12, borderRadius: 99, background: complete ? C.depTrack : C.track, overflow: 'hidden' }}><div className="grow" style={{ width: `${cPct}%`, height: '100%', background: complete ? C.green600 : C.blue600, borderRadius: 99 }} /></div>;
        return mobile ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{icon}<span style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>{title}{sub}</span>{pct}</div>
            {track}
          </>
        ) : (
          <>
            {icon}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 200 }}>{title}{sub}</div>
            <div style={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', gap: 14 }}>{track}{pct}</div>
          </>
        );
      })()}
    </article>
  );

  if (mobile) {
    return (
      <section aria-labelledby="mk-t" style={{ padding: '32px 20px 8px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Participation</span><h2 id="mk-t" style={{ margin: 0, ...jak, fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>Chiffres clés</h2></div>
        <article className="card rv" style={{ borderRadius: 22, padding: 18, display: 'flex', gap: 18, alignItems: 'center' }}>
          {ring(112, 19, 11)}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>{funnel}</div>
        </article>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
          {tiles.map((t) => (
            <article key={t.l} className="card rv" style={{ borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
              <span style={{ width: 38, height: 38, borderRadius: 12, background: t.bg, color: t.fg, display: 'grid', placeItems: 'center' }}>{t.ic}</span>
              <span className="num" style={{ ...jak, fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>{t.v}</span>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t.l}</span>
            </article>
          ))}
        </div>
        {band}
      </section>
    );
  }
  return (
    <section aria-labelledby="kpi-t" style={{ maxWidth: W, margin: '0 auto', padding: '72px 24px 24px', display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Participation</span>
        <h2 id="kpi-t" style={{ margin: 0, ...jak, fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em' }}>Chiffres clés du scrutin</h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(460px, 100%), 1fr))', gap: 20 }}>
        <article className="card rv" style={{ borderRadius: 24, padding: 28, display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
          {ring(168, 30, 12.5)}
          <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Du registre aux urnes</h3>
            {funnel}
          </div>
        </article>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
          {tiles.map((t) => (
            <article key={t.l} className="card lift rv" style={{ borderRadius: 24, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
              <span style={{ width: 44, height: 44, borderRadius: 14, background: t.bg, color: t.fg, display: 'grid', placeItems: 'center' }}>{t.ic}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="num" style={{ ...jak, fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{t.v}</span>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{t.l}</span>
                <span style={{ fontSize: 13, color: C.text3 }}>{t.s}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
      {band}
    </section>
  );
};

/* ------------------------------------------------ Résultats par syndicat §3.12–3.13 */
const SeatGrid: React.FC<{ vm: ResultsVM; mobile: boolean }> = ({ vm, mobile }) => {
  const dots: { color: string; delay: string; k: string }[] = [];
  vm.unions.forEach((u) => { for (let s = 0; s < u.seats; s++) dots.push({ color: u.color, delay: (0.4 + dots.length * 0.025).toFixed(3), k: `${u.id}-${s}` }); });
  const size = seatDotSize(dots.length, mobile);
  const aria = `Sièges attribués : ${vm.unions.map((u) => `${u.name} ${u.seats} ${seatWord(u.seats)}`).join(', ')}`;
  return (
    <div role="img" aria-label={aria} style={{ display: 'flex', flexWrap: 'wrap', gap: mobile ? 5 : 6 }}>
      {dots.map((d) => <span key={d.k} className="seat" style={{ width: size, height: size, borderRadius: '50%', background: d.color, animationDelay: `${d.delay}s` }} />)}
    </div>
  );
};

const CollegeChip: React.FC<{ name: string; small?: boolean }> = ({ name, small }) => (
  <span style={{ padding: small ? '2px 8px' : '3px 9px', borderRadius: 999, background: C.tintBlue, color: C.blue600, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{name}</span>
);

interface UnionResultsProps { vm: ResultsVM; mobile: boolean; onOpen: (i: number) => void }

export const UnionResults: React.FC<UnionResultsProps> = ({ vm, mobile, onOpen }) => {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const open = (i: number) => (ev: React.MouseEvent) => { ev.preventDefault(); onOpen(i); };
  const href = (u: UnionVM) => `#${vm.isPro ? 'syndicat' : 'candidat'}-${encodeURIComponent(u.id)}`;
  const title = vm.isPro ? 'Résultats par syndicat' : 'Résultats par candidat';
  const barAria = `Répartition des voix : ${vm.unions.map((u) => `${u.name} ${frPct2(u.pct)}`).join(', ')}`;

  if (mobile) {
    return (
      <section id="candidats" aria-labelledby="ms-t" style={{ padding: '32px 20px 8px', display: 'flex', flexDirection: 'column', gap: 14, scrollMarginTop: 72 }}>
        <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Classement</span>
          <h2 id="ms-t" style={{ margin: 0, ...jak, fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>{title}</h2>
          <p style={{ margin: 0, fontSize: 14, color: C.text2 }}>Touchez un {vm.noun.one} pour voir son détail.</p>
        </div>
        {vm.isPro && vm.seatsAttributed > 0 && (
          <article className="card rv" style={{ borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Sièges attribués</h3><span className="num" style={{ ...jak, fontSize: 20, fontWeight: 800 }}>{vm.seatsTotal || vm.seatsAttributed}</span></div>
            <SeatGrid vm={vm} mobile />
          </article>
        )}
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {vm.unions.map((u, i) => (
            <li key={u.id} className="rv">
              <a href={href(u)} onClick={open(i)} className="card tap" aria-label={`${u.name}, rang ${u.rank} : voir le détail`} style={{ borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 12, textDecoration: 'none', color: C.ink, borderColor: u.winner ? C.goldBorder : C.line, background: u.winner ? `linear-gradient(180deg, ${C.goldBandBg} 0%, #FFFFFF 45%)` : C.surface }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span className="num" style={{ flex: 'none', width: 26, fontSize: 13, fontWeight: 800, color: C.text3, textAlign: 'center' }}>{u.rank}</span>
                  <span style={{ position: 'relative', flex: 'none' }}>
                    <UnionAvatar u={u} size={46} radius={13} shadow={`0 0 0 1px ${C.line}`} />
                    {u.winner && <span style={{ position: 'absolute', right: -5, top: -5, width: 20, height: 20, borderRadius: '50%', background: C.gold, border: '2px solid #fff', display: 'grid', placeItems: 'center' }}><IcStar size={11} fill={C.goldDeep} /></span>}
                  </span>
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong style={{ ...jak, fontSize: 17, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</strong>
                    {u.colleges.length > 0 && <span style={{ fontSize: 12.5, color: C.text3 }}>{plural(u.colleges.length, 'collège', 'collèges')}</span>}
                  </span>
                  <span style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1 }}>
                    {vm.isPro
                      ? <><span className="num" style={{ ...jak, fontSize: 24, fontWeight: 800 }}>{u.seats}</span><span style={{ fontSize: 11.5, color: C.text3, marginTop: 3 }}>{seatWord(u.seats)}</span></>
                      : <><span className="num" style={{ ...jak, fontSize: 20, fontWeight: 800 }}>{frPct1(u.pct)}</span><span style={{ fontSize: 11.5, color: C.text3, marginTop: 3 }}>des voix</span></>}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 38 }}>
                  <span style={{ flex: 1, height: 7, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="grow" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${u.pct}%`, background: u.color }} /></span>
                  <span className="num" style={{ flex: 'none', fontSize: 12.5, fontWeight: 600, color: u.text, whiteSpace: 'nowrap' }}>{frInt(u.votes)} voix · {frPct1(u.pct)}</span>
                </div>
              </a>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section id="candidats" aria-labelledby="syn-t" style={{ maxWidth: W, margin: '0 auto', padding: '72px 24px 24px', display: 'flex', flexDirection: 'column', gap: 28, scrollMarginTop: 80 }}>
      <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Classement</span>
        <h2 id="syn-t" style={{ margin: 0, ...jak, fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em' }}>{title}</h2>
        <p style={{ margin: 0, fontSize: 16, color: C.text2 }}>Découvrez les performances de chaque {vm.noun.one} suite au vote.</p>
      </div>

      <article className="card rv" style={{ borderRadius: 28, padding: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(440px, 100%), 1fr))', gap: 32 }}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <div style={{ position: 'relative', width: 164, height: 164, flex: 'none' }}>
            <svg viewBox="0 0 120 120" width="164" height="164" role="img" aria-label={barAria} style={{ position: 'absolute', inset: 0 }}><circle cx="60" cy="60" r="48" fill="none" stroke={C.track} strokeWidth="18" /></svg>
            {vm.unions.map((u) => (
              <svg key={u.id} aria-hidden="true" viewBox="0 0 120 120" width="164" height="164" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                <circle className="donut" cx="60" cy="60" r="48" fill="none" stroke={u.color} strokeWidth="18" style={{ strokeDasharray: u.dash, strokeDashoffset: u.off }} />
              </svg>
            ))}
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span className="num" style={{ ...jak, fontSize: 26, fontWeight: 800 }}><Num v={vm.exprimes} /></span>
              <span style={{ fontSize: 12, color: C.text3 }}>exprimés</span>
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Répartition des voix</h3>
            {vm.unions.map((u) => (
              <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr) auto auto', gap: 10, alignItems: 'center', fontSize: 14, padding: '6px 0', borderBottom: `1px solid ${C.muted}` }}>
                <span style={{ width: 12, height: 12, borderRadius: 4, background: u.color }} />
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</strong>
                <span className="num" style={{ color: C.text3 }}>{frInt(u.votes)} voix</span>
                <span className="num" style={{ fontWeight: 700, minWidth: 64, textAlign: 'right' }}>{frPct2(u.pct)}</span>
              </div>
            ))}
          </div>
        </div>
        {vm.isPro && vm.seatsAttributed > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}><h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Sièges attribués</h3><span className="num" style={{ ...jak, fontSize: 22, fontWeight: 800 }}>{vm.seatsTotal || vm.seatsAttributed}</span></div>
            <SeatGrid vm={vm} mobile={false} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', fontSize: 13, color: C.text2 }}>
              {vm.unions.map((u) => <span key={u.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: u.color }} />{u.name} <strong className="num" style={{ color: C.ink }}>{u.seats}</strong></span>)}
            </div>
          </div>
        )}
      </article>

      <div className="rv" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, color: C.text2 }}><IcEye size={17} stroke={C.blue600} />Cliquez sur un {vm.noun.one} pour voir les détails</span>
        <div role="group" aria-label="Affichage" style={{ display: 'flex', padding: 4, borderRadius: 14, background: C.segBg, gap: 4 }}>
          {([['grid', 'Grille', <IcGrid key="g" size={17} />], ['list', 'Liste', <IcList key="l" size={17} />]] as const).map(([k, l, ic]) => (
            <button key={k} type="button" className={`seg${view === k ? ' segon' : ''}`} onClick={() => setView(k)} aria-pressed={view === k} style={{ height: 40, padding: '0 16px', border: 0, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 8, font: `600 14px ${FONT_UI}`, cursor: 'pointer' }}>{ic}{l}</button>
          ))}
        </div>
      </div>

      {view === 'grid' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(264px, 100%), 1fr))', gap: 20 }}>
          {vm.unions.map((u, i) => (
            <a key={u.id} href={href(u)} onClick={open(i)} className="card lift scard rv" aria-label={`${u.name}, rang ${u.rank} : voir le détail`} style={{ borderRadius: 24, padding: 22, display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', overflow: 'hidden', minWidth: 0, borderColor: u.winner ? C.goldBorder : C.line, background: u.winner ? `linear-gradient(180deg, ${C.goldBandBg} 0%, #FFFFFF 45%)` : C.surface }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <UnionAvatar u={u} size={60} radius={16} shadow={`0 0 0 1px ${C.line}`} alt={`Logo ${u.name}`} />
                {u.winner
                  ? <span className="shine" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 11px', borderRadius: 999, backgroundColor: C.goldBg, color: C.goldText, fontSize: 12.5, fontWeight: 700 }}><IcStar size={14} fill={C.gold} stroke={C.warnIcon} strokeWidth={1.6} />Gagnant</span>
                  : <span className="num" style={{ fontSize: 13, fontWeight: 700, color: C.text3, padding: '6px 11px', borderRadius: 999, background: C.muted }}>#{u.rank}</span>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                <span style={{ ...jak, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15, overflowWrap: 'anywhere' }}>{u.name}</span>
                {u.colleges.length > 0 && <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{u.colleges.map((c) => <CollegeChip key={c} name={c} />)}</span>}
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {vm.isPro
                  ? <span className="num" style={{ ...jak, fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{u.seats} <span style={{ fontSize: 18 }}>{seatWord(u.seats)}</span></span>
                  : <span className="num" style={{ ...jak, fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{frPct2(u.pct)}</span>}
                <span className="num" style={{ fontSize: 14.5, fontWeight: 600, color: u.text }}>{frInt(u.votes)} voix{vm.isPro ? ` · ${frPct2(u.pct)}` : ''}</span>
                <div style={{ height: 8, borderRadius: 99, background: C.track, overflow: 'hidden' }}><div className="grow" style={{ height: '100%', borderRadius: 99, width: `${u.pct}%`, background: u.color }} /></div>
              </div>
              <span className="more" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, paddingTop: 14, borderTop: `1px solid ${C.line2}` }}>Voir le détail<IcArrow size={16} strokeWidth={2.2} /></span>
            </a>
          ))}
        </div>
      ) : (
        <div className="card" style={{ borderRadius: 24, overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 900, borderCollapse: 'collapse', fontSize: 14.5 }}>
            <thead><tr style={{ textAlign: 'left', color: C.text3, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', background: C.surface2b }}>
              <th scope="col" style={{ padding: '16px 20px', fontWeight: 700 }}>Rang</th>
              <th scope="col" style={{ padding: '16px 12px', fontWeight: 700 }}>{vm.noun.One}</th>
              {vm.isPro && <th scope="col" style={{ padding: '16px 12px', fontWeight: 700 }}>Collèges</th>}
              <th scope="col" style={{ padding: '16px 12px', fontWeight: 700, textAlign: 'right' }}>Voix</th>
              <th scope="col" style={{ padding: '16px 12px', fontWeight: 700, width: 220 }}>Score</th>
              {vm.isPro && <th scope="col" style={{ padding: '16px 12px', fontWeight: 700, textAlign: 'right' }}>Sièges</th>}
              <th scope="col" style={{ padding: '16px 20px', fontWeight: 700, textAlign: 'right' }}>Détail</th>
            </tr></thead>
            <tbody>
              {vm.unions.map((u, i) => (
                <tr key={u.id} className="row" style={{ borderTop: `1px solid ${C.line2}` }}>
                  <td className="num" style={{ padding: '16px 20px', fontWeight: 700, color: C.text3 }}>#{u.rank}</td>
                  <td style={{ padding: '16px 12px' }}><span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><UnionAvatar u={u} size={40} radius={12} shadow={`0 0 0 1px ${C.line}`} /><strong style={{ fontSize: 15.5 }}>{u.name}</strong>{u.winner && <span style={{ padding: '3px 8px', borderRadius: 999, background: C.goldBg, color: C.goldText, fontSize: 12, fontWeight: 700 }}>Gagnant</span>}</span></td>
                  {vm.isPro && <td style={{ padding: '16px 12px', maxWidth: 240 }}><span style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{u.colleges.map((c) => <CollegeChip key={c} name={c} small />)}</span></td>}
                  <td className="num" style={{ padding: '16px 12px', textAlign: 'right', fontWeight: 600 }}>{frInt(u.votes)}</td>
                  <td style={{ padding: '16px 12px' }}><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ flex: 1, height: 8, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="grow" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${u.pct}%`, background: u.color }} /></span><span className="num" style={{ fontWeight: 600, minWidth: 62, textAlign: 'right' }}>{frPct2(u.pct)}</span></span></td>
                  {vm.isPro && <td className="num" style={{ padding: '16px 12px', textAlign: 'right', ...jak, fontWeight: 800, fontSize: 18 }}>{u.seats}</td>}
                  <td style={{ padding: '16px 20px', textAlign: 'right' }}><a href={href(u)} onClick={open(i)} aria-label={`Détail ${u.name}`} style={{ display: 'inline-grid', placeItems: 'center', width: 40, height: 40, borderRadius: 12, background: C.muted, color: C.blue600 }}><IcChevR size={18} /></a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

/* ------------------------------------------------------------ Vue détaillée §3.14 */
const fmtA = (a: number | null) => (a == null ? '—' : frPct2(a));
const dash = (n: number | null | undefined) => (n == null ? '—' : frInt(n));

export const EtabSelect: React.FC<{ id: string; etabs: EtabVM[]; value: string; onChange: (v: string) => void; height: number; radius: number; withIcon?: boolean; padLeft?: number; top: number; label?: string }> = ({ id, etabs, value, onChange, height, radius, withIcon, top }) => (
  <div style={{ position: 'relative' }}>
    {withIcon && <IcEtab size={18} stroke={C.blue600} style={{ position: 'absolute', left: 14, top, pointerEvents: 'none' }} />}
    <select id={id} className="sel" value={value} onChange={(e) => onChange(e.target.value)} disabled={etabs.length < 2}
      style={{ width: '100%', height, padding: withIcon ? '0 44px' : '0 40px 0 14px', borderRadius: radius, font: `600 15px ${FONT_UI}`, color: C.ink, cursor: etabs.length < 2 ? 'default' : 'pointer', textOverflow: 'ellipsis', opacity: 1 }}>
      {etabs.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
    </select>
    <IcChevD size={18} stroke={C.text3} style={{ position: 'absolute', right: 14, top, pointerEvents: 'none' }} />
  </div>
);

const GroupFlags: React.FC<{ g: DetailGroupVM }> = ({ g }) => (
  <>
    {g.quorumFailed && <span style={{ padding: '2px 8px', borderRadius: 999, background: C.errorTint, color: C.errorDeep, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>Quorum non atteint</span>}
    {!g.quorumFailed && g.secondTour && <span style={{ padding: '2px 8px', borderRadius: 999, background: C.orangeTint, color: C.orangeDeep, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>2nd tour</span>}
  </>
);

interface DetailProps { vm: ResultsVM; mobile: boolean; etabId: string; setEtabId: (v: string) => void }

export const DetailView: React.FC<DetailProps> = ({ vm, mobile, etabId, setEtabId }) => {
  const etab = vm.etabs.find((e) => e.id === etabId) || vm.etabs[0];
  const [openKey, setOpenKey] = useState<string | null>(null);
  const firstKey = etab?.groups[0]?.key ?? '';
  const openName = openKey == null ? firstKey : openKey;
  const prevEtab = useRef(etabId);
  useEffect(() => { if (prevEtab.current !== etabId) { prevEtab.current = etabId; setOpenKey(null); } }, [etabId]);
  const expandable = vm.isPro;
  const gn = vm.groupNoun;
  const groupCount = etab ? plural(etab.groups.length, gn.one, gn.many) : '';
  const head = (
    <div className="rv" style={mobile ? { display: 'flex', flexDirection: 'column', gap: 4 } : { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 4 : 8 }}>
        <span style={{ fontSize: mobile ? 12 : 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Analyse</span>
        <h2 id={mobile ? 'md-t' : 'det-t'} style={{ margin: 0, ...jak, fontSize: mobile ? 26 : 36, fontWeight: 800, letterSpacing: '-0.03em' }}>Vue détaillée</h2>
        <p style={{ margin: 0, fontSize: mobile ? 14 : 16, color: C.text2 }}>{mobile ? 'Explorez les résultats par établissement.' : 'Explorez les résultats par établissement pour une analyse approfondie.'}</p>
      </div>
      {!mobile && etab && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 'min(380px, 100%)' }}>
          <label htmlFor="etab" style={{ fontSize: 13, fontWeight: 600, color: C.text2 }}>Établissement</label>
          <EtabSelect id="etab" etabs={vm.etabs} value={etab.id} onChange={setEtabId} height={48} radius={14} withIcon top={15} />
        </div>
      )}
    </div>
  );

  if (!etab) {
    return (
      <section id="centres" aria-labelledby={mobile ? 'md-t' : 'det-t'} style={mobile ? { padding: '32px 20px 40px', display: 'flex', flexDirection: 'column', gap: 16, scrollMarginTop: 72 } : { maxWidth: W, margin: '0 auto', padding: '72px 24px 96px', display: 'flex', flexDirection: 'column', gap: 28, scrollMarginTop: 80 }}>
        {head}
        <p className="card rv" style={{ margin: 0, borderRadius: mobile ? 22 : 28, padding: mobile ? 18 : 28, fontSize: mobile ? 14 : 15, color: C.text2 }}>Le détail par établissement n'est pas encore disponible.</p>
      </section>
    );
  }

  const stats = (keys: ('seats' | 'e' | 'v' | 'x' | 'a')[]) => keys.filter((k) => vm.isPro || k !== 'seats').map((k) => ({
    k,
    l: { seats: vm.isPro ? 'Sièges en lice' : 'Sièges', e: mobile ? vm.electorsLabel : (vm.isPro ? 'Électeurs' : 'Inscrits'), v: 'Votants', x: 'Exprimés', a: 'Abstention' }[k],
    v: k === 'a' ? fmtA(etab.a) : dash(etab[k] as number | null),
  }));

  if (mobile) {
    const ms = stats(['e', 'v', 'x', 'seats', 'a']).map((s) => (s.k === 'seats' ? { ...s, l: 'Sièges' } : s));
    return (
      <section id="centres" aria-labelledby="md-t" style={{ padding: '32px 20px 40px', display: 'flex', flexDirection: 'column', gap: 16, scrollMarginTop: 72 }}>
        {head}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="m-etab" style={{ fontSize: 13, fontWeight: 600, color: C.text2 }}>Établissement</label>
          <EtabSelect id="m-etab" etabs={vm.etabs} value={etab.id} onChange={setEtabId} height={50} radius={14} top={16} />
        </div>
        <article className="card rv" style={{ borderRadius: 22, overflow: 'hidden' }}>
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14, background: `linear-gradient(180deg, ${C.ficheTint}, #fff)` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span style={{ flex: 'none', width: 44, height: 44, borderRadius: 14, background: C.blue600, color: C.white, display: 'grid', placeItems: 'center' }}><IcEtab size={22} /></span>
              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><strong style={{ fontSize: 16, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{etab.name}</strong><span className="num" style={{ fontSize: 13, color: C.text3 }}>{groupCount}</span></span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {ms.map((s, i) => (
                <div key={s.k} style={{ gridColumn: i === ms.length - 1 && ms.length % 3 !== 0 ? `span ${3 - ((ms.length - 1) % 3)}` : undefined, background: C.surface, border: `1px solid ${C.line}`, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 11, color: C.text3 }}>{s.l}</span>
                  <strong className="num" style={{ fontSize: 17, color: s.k === 'a' ? C.orangeText : undefined }}>{s.v}</strong>
                </div>
              ))}
            </div>
          </div>
          {etab.groups.map((g) => {
            const isOpen = expandable && g.key === openName;
            const pid = `mg-${etab.id}-${g.key}`.replace(/[^\w-]/g, '_');
            const inner = (
              <>
                <span style={{ flex: 'none', width: 32, height: 32, borderRadius: 10, background: C.tintBlue, color: C.blue600, display: 'grid', placeItems: 'center' }}>{vm.isPro ? <IcLayers size={16} strokeWidth={2.2} /> : <IcBallot size={16} />}</span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span><GroupFlags g={g} /></span>
                  <span className="num" style={{ fontSize: 12, fontWeight: 500, color: C.text3 }}>
                    {vm.isPro ? `${plural(g.rows.length, vm.noun.one, vm.noun.many)} · ${g.seats ?? '—'} siège(s)` : `${dash(g.v)} votants · ${dash(g.x)} exprimés · abst. ${fmtA(g.a)}`}
                  </span>
                </span>
                {expandable && <IcChevD size={20} strokeWidth={2.2} stroke={C.text3} className={`chev${isOpen ? ' chevon' : ''}`} style={{ flex: 'none' }} />}
              </>
            );
            return (
              <div key={g.key} style={{ borderTop: `1px solid ${C.line2}` }}>
                {expandable ? (
                  <button type="button" onClick={() => setOpenKey(isOpen ? '' : g.key)} aria-expanded={isOpen} aria-controls={pid} style={{ width: '100%', minHeight: 60, padding: '0 18px', border: 0, background: C.surface, display: 'flex', alignItems: 'center', gap: 12, font: `700 15px ${FONT_UI}`, color: C.ink, cursor: 'pointer', textAlign: 'left' }}>{inner}</button>
                ) : (
                  <div style={{ minHeight: 60, padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 12, font: `700 15px ${FONT_UI}`, color: C.ink, boxSizing: 'border-box' }}>{inner}</div>
                )}
                {isOpen && (
                  <div id={pid} className="expand" style={{ padding: '0 18px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {g.rows.length === 0 && <p style={{ margin: 0, fontSize: 13, color: C.text3 }}>Aucun résultat publié pour ce collège.</p>}
                    {g.rows.map((r) => (
                      <div key={r.unionId} style={{ background: C.surface2b, border: `1px solid ${C.line2}`, borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <UnionAvatar u={{ name: r.name, logo: r.logo, color: r.color, on: C.white }} size={32} radius={9} />
                          <strong style={{ flex: 1, minWidth: 0, fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</strong>
                          <span className="num" style={{ flex: 'none', fontSize: 12.5, color: C.text2 }}><strong style={{ color: C.ink }}>{r.seats ?? '—'}</strong> siège(s)</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ flex: 1, height: 7, borderRadius: 99, background: C.line2b, overflow: 'hidden' }}><span className="grow" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${r.pct ?? 0}%`, background: r.color }} /></span>
                          <span className="num" style={{ flex: 'none', fontSize: 12.5, fontWeight: 600 }}>{r.votes == null ? '— voix' : `${frInt(r.votes)} voix · ${frPct2(r.pct)}`}</span>
                        </div>
                        <span style={{ fontSize: 12, color: C.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Délégué : <strong style={{ color: C.ink }}>{r.delegate}</strong>{r.tiebreak && <> · <span style={{ color: C.orangeDeep, fontWeight: 600 }}>{r.tiebreak}</span></>}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </article>
      </section>
    );
  }

  const cols = vm.isPro ? 'minmax(220px, 1.6fr) repeat(5, minmax(100px, 1fr))' : 'minmax(220px, 1.6fr) repeat(4, minmax(100px, 1fr))';
  const ds = stats(['seats', 'e', 'v', 'x', 'a']);
  return (
    <section id="centres" aria-labelledby="det-t" style={{ maxWidth: W, margin: '0 auto', padding: '72px 24px 96px', display: 'flex', flexDirection: 'column', gap: 28, scrollMarginTop: 80 }}>
      {head}
      <article className="card rv" style={{ borderRadius: 28, overflow: 'hidden' }}>
        <div style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 22, background: `linear-gradient(180deg, ${C.ficheTint}, #fff)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ width: 54, height: 54, borderRadius: 16, background: C.blue600, color: C.white, display: 'grid', placeItems: 'center', flex: 'none' }}><IcEtabDoor size={26} /></span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <h3 style={{ margin: 0, ...jak, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', overflowWrap: 'anywhere' }}>{etab.name}</h3>
              <span className="num" style={{ fontSize: 14, color: C.text3 }}>Établissement · {groupCount}</span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 12 }}>
            {ds.map((s) => (
              <div key={s.k} style={{ background: C.surface, border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: C.text3 }}>{s.l}</span>
                <span className="num" style={{ ...jak, fontSize: 24, fontWeight: 800, color: s.k === 'a' ? C.orangeText : undefined }}>{s.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 860 }}>
            <div style={{ display: 'grid', gridTemplateColumns: cols, gap: 12, padding: '14px 28px', background: C.surface2b, borderTop: `1px solid ${C.line2}`, color: C.text3, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
              <span>{gn.One}</span>
              {vm.isPro && <span style={{ textAlign: 'right' }}>Sièges en lice</span>}
              <span style={{ textAlign: 'right' }}>{vm.isPro ? 'Électeurs' : 'Inscrits'}</span><span style={{ textAlign: 'right' }}>Votants</span><span style={{ textAlign: 'right' }}>Exprimés</span><span style={{ textAlign: 'right' }}>Abstention</span>
            </div>
            {etab.groups.map((g) => {
              const isOpen = expandable && g.key === openName;
              const pid = `dg-${etab.id}-${g.key}`.replace(/[^\w-]/g, '_');
              const cells = (
                <>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontWeight: 700, minWidth: 0, flexWrap: 'wrap' }}>
                    {expandable && <span className={`chev${isOpen ? ' chevon' : ''}`} style={{ flex: 'none', width: 28, height: 28, borderRadius: 8, background: C.tintBlue, color: C.blue600, display: 'grid', placeItems: 'center' }}><IcChevD size={16} strokeWidth={2.4} /></span>}
                    {g.name}
                    {vm.isPro && <span className="num" style={{ fontSize: 12, fontWeight: 600, color: C.text3, background: C.muted, padding: '2px 8px', borderRadius: 999 }}>{plural(g.rows.length, vm.noun.one, vm.noun.many)}</span>}
                    <GroupFlags g={g} />
                  </span>
                  {vm.isPro && <span className="num" style={{ textAlign: 'right', fontWeight: 600 }}>{g.seats ?? '—'}</span>}
                  <span className="num" style={{ textAlign: 'right' }}>{dash(g.e)}</span>
                  <span className="num" style={{ textAlign: 'right' }}>{dash(g.v)}</span>
                  <span className="num" style={{ textAlign: 'right' }}>{dash(g.x)}</span>
                  <span style={{ textAlign: 'right' }}><span className="num" style={{ padding: '4px 10px', borderRadius: 999, background: C.orangeTint, color: C.orangeDeep, fontSize: 13, fontWeight: 700 }}>{fmtA(g.a)}</span></span>
                </>
              );
              const rowStyle: React.CSSProperties = { width: '100%', display: 'grid', gridTemplateColumns: cols, gap: 12, alignItems: 'center', minHeight: 64, padding: '0 28px', border: 0, background: 'transparent', font: `500 15px ${FONT_UI}`, color: C.ink, textAlign: 'left', boxSizing: 'border-box' };
              return (
                <div key={g.key} style={{ borderTop: `1px solid ${C.line2}` }}>
                  {expandable
                    ? <button type="button" className="row" onClick={() => setOpenKey(isOpen ? '' : g.key)} aria-expanded={isOpen} aria-controls={pid} style={{ ...rowStyle, cursor: 'pointer' }}>{cells}</button>
                    : <div className="row" style={rowStyle}>{cells}</div>}
                  {isOpen && (
                    <div id={pid} className="expand" style={{ padding: '0 28px 24px' }}>
                      <div style={{ borderRadius: 20, background: C.surface2b, border: `1px solid ${C.line2}`, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {g.rows.length === 0 && <p style={{ margin: 0, fontSize: 14, color: C.text3 }}>Aucun résultat publié pour ce collège.</p>}
                        {g.rows.map((r) => (
                          <div key={r.unionId} style={{ display: 'grid', gridTemplateColumns: '28px minmax(170px, 1.2fr) minmax(200px, 2fr) 96px minmax(150px, 1fr)', gap: 16, alignItems: 'center', background: C.surface, border: `1px solid ${C.line}`, borderRadius: 14, padding: '12px 16px' }}>
                            <span className="num" style={{ fontSize: 13, fontWeight: 700, color: C.text3 }}>#{r.rank || '—'}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                              <UnionAvatar u={{ name: r.name, logo: r.logo, color: r.color, on: C.white }} size={38} radius={11} shadow={`0 0 0 1px ${C.line}`} />
                              <strong style={{ fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</strong>
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <span style={{ flex: 1, height: 8, borderRadius: 99, background: C.track, overflow: 'hidden' }}><span className="grow" style={{ display: 'block', height: '100%', borderRadius: 99, width: `${r.pct ?? 0}%`, background: r.color }} /></span>
                              <span className="num" style={{ fontSize: 14, color: C.text2, minWidth: 120, textAlign: 'right' }}>{r.votes == null ? '— voix' : `${frInt(r.votes)} voix · ${frPct2(r.pct)}`}</span>
                            </span>
                            <span className="num" style={{ fontSize: 14, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                              <span><strong style={{ ...jak, fontSize: 18 }}>{r.seats ?? '—'}</strong> siège(s)</span>
                              {r.tiebreak && <span style={{ fontSize: 11, fontWeight: 700, color: C.orangeDeep }}>{r.tiebreak}</span>}
                            </span>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 13, minWidth: 0 }}>
                              <span style={{ color: C.text3 }}>Délégué</span>
                              <strong style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.delegate}>{r.delegate}</strong>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </article>
    </section>
  );
};

/* ------------------------------------------------------------------- Footer */
interface FooterProps { mobile: boolean; shareUrl: string; shareText: string; onCopy: () => void }

export const ResultsFooter: React.FC<FooterProps> = ({ mobile, shareUrl, shareText, onCopy }) => {
  const links = [
    { t: 'Candidats', href: '#candidats' },
    { t: 'Centres / Bureaux', href: '#centres' },
    { t: 'Résultats globaux', to: '/#elections' },
  ];
  const wa = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const brand = (size: number, fs: number) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><img src={OHITU_LOGO} alt="" style={{ width: size, height: size, borderRadius: '50%' }} /><span style={{ ...jak, fontWeight: 800, fontSize: fs }}>o'Hitu</span></span>
  );
  const desc = (fs: number, lh: number) => <p style={{ margin: 0, fontSize: fs, lineHeight: lh, color: 'rgba(255,255,255,.78)' }}>Plateforme de gestion du processus électoral alliant accessibilité, sécurité et transparence.</p>;
  if (mobile) {
    return (
      <footer style={{ marginTop: 'auto', background: C.navy900, color: C.white, padding: '32px 20px 96px', display: 'flex', flexDirection: 'column', gap: 24, borderRadius: '28px 28px 0 0' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{brand(34, 20)}{desc(14, 1.55)}</div>
        <nav aria-label="Ressources" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {links.map((l) => {
            const st: React.CSSProperties = { padding: '9px 12px', borderRadius: 10, background: 'rgba(255,255,255,.08)', color: C.white, fontSize: 13.5, textDecoration: 'none' };
            return l.to ? <Link key={l.t} to={l.to} style={st}>{l.t}</Link> : <a key={l.t} href={l.href} style={st}>{l.t}</a>;
          })}
          <a href={wa} target="_blank" rel="noopener noreferrer" style={{ padding: '9px 12px', borderRadius: 10, background: 'rgba(255,255,255,.08)', color: C.white, fontSize: 13.5, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 7 }}><BrandWhatsApp size={18} />WhatsApp</a>
          <button type="button" onClick={onCopy} style={{ padding: '9px 12px', borderRadius: 10, border: 0, background: 'rgba(255,255,255,.08)', color: C.white, font: `400 13.5px ${FONT_UI}`, cursor: 'pointer' }}>Copier le lien</button>
        </nav>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: 'rgba(255,255,255,.72)' }}>
          <span>© {new Date().getFullYear()} o'Hitu. Tous droits réservés.</span>
          <Link to="/privacy" style={{ color: 'rgba(255,255,255,.78)', textUnderlineOffset: 3 }}>Politique de confidentialité</Link>
        </div>
      </footer>
    );
  }
  const shareBtn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: '0 14px', borderRadius: 12, fontSize: 14, fontWeight: 600, textDecoration: 'none' };
  return (
    <footer style={{ background: C.navy900, color: C.white, position: 'relative', overflow: 'hidden' }}>
      <div style={{ maxWidth: W, margin: '0 auto', padding: '64px 24px 32px', display: 'flex', flexDirection: 'column', gap: 40 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 380 }}>{brand(40, 22)}{desc(15, 1.6)}</div>
          <nav aria-labelledby="f-res" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 id="f-res" style={{ margin: 0, fontSize: 14, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.72)' }}>Ressources</h2>
            {links.map((l) => (l.to
              ? <Link key={l.t} className="flink" to={l.to} style={{ fontSize: 15 }}>{l.t}</Link>
              : <a key={l.t} className="flink" href={l.href} style={{ fontSize: 15 }}>{l.t}</a>))}
          </nav>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.72)' }}>Partager ces résultats</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a className="share" href={wa} target="_blank" rel="noopener noreferrer" style={shareBtn}><BrandWhatsApp size={22} />WhatsApp</a>
              <a className="share" href={fb} target="_blank" rel="noopener noreferrer" style={shareBtn}><BrandFacebook size={20} />Facebook</a>
              <button type="button" className="share" onClick={onCopy} style={{ ...shareBtn, font: `600 14px ${FONT_UI}`, cursor: 'pointer' }}><IcLink size={18} />Copier le lien</button>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 24, borderTop: '1px solid rgba(255,255,255,.14)', fontSize: 13.5, color: 'rgba(255,255,255,.72)' }}>
          <span>© {new Date().getFullYear()} o'Hitu. Tous droits réservés.</span>
          <Link className="flink" to="/privacy" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Politique de confidentialité</Link>
        </div>
      </div>
    </footer>
  );
};

/* -------------------------------------------------------------------- Toast */
export const CopyToast: React.FC<{ text: string }> = ({ text }) => (
  <div className="toast" role="status" style={{ position: 'fixed', left: '50%', bottom: 32, zIndex: 40, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderRadius: 14, background: C.ink, color: C.white, fontSize: 14.5, fontWeight: 600, boxShadow: '0 20px 40px -16px rgba(11,21,51,.6)', whiteSpace: 'nowrap' }}>
    <IcCheck size={18} stroke={C.green400} strokeWidth={2.6} />{text}
  </div>
);
