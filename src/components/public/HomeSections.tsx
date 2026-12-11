/**
 * Sections de l'accueil (§3.1, §3.9, §3.19, §4.1) — Main.html (desktop) / AccueilMobile.html (mobile).
 * Valeurs inline reprises des maquettes ; animations/hover via les classes de src/styles/ohitu-public.css.
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { C, FONT_DISPLAY, FONT_UI, OHITU_LOGO, STATUS } from '@/lib/public/tokens';
import { frInt, frPct2, frPctCard, plural } from '@/lib/public/format';
import type { PublicElection, PublicUnion } from '@/lib/public/publicElections';
import FloatingChatbot from '@/components/FloatingChatbot';
import { ElectionTicketCard } from './ElectionTicketCard';
import { ElectionsCarousel } from './ElectionsCarousel';
import { IcArrow, IcCalendar, IcChat, IcLock, IcSearch } from './primitives';

const jak: React.CSSProperties = { fontFamily: FONT_DISPLAY };

/* ------------------------------------------------------------------ Loader */
export const PublicLoader: React.FC = () => (
  <div className="loader" aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center', background: C.bg, pointerEvents: 'none' }}>
    <span className="loaderlogo" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <img src={OHITU_LOGO} alt="" style={{ width: 64, height: 64, borderRadius: '50%', boxShadow: '0 0 0 8px rgba(31,70,200,.08)' }} />
      <span style={{ ...jak, fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em', color: C.navy900 }}>o'Hitu</span>
    </span>
  </div>
);

/* ------------------------------------------------------------------ Navbar */
export const useScrolled = (px = 24) => {
  const [s, setS] = useState(false);
  useEffect(() => {
    const on = () => setS((window.scrollY || 0) > px);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [px]);
  return s;
};

/** Masque la navbar quand on descend, la réaffiche dès qu'on remonte (ou en haut de page). */
export const useNavHidden = (threshold = 120) => {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY || 0;
    const on = () => {
      const y = window.scrollY || 0;
      const d = y - last;
      if (y < threshold) setHidden(false);
      else if (d > 6) setHidden(true);
      else if (d < -6) setHidden(false);
      if (Math.abs(d) > 6 || y < threshold) last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return hidden;
};

interface NavProps { mobile: boolean; catalogN: number; onSearch: () => void; onLogin: () => void }

export const PublicNavbar: React.FC<NavProps> = ({ mobile, catalogN, onSearch, onLogin }) => {
  const scrolled = useScrolled(24);
  const hidden = useNavHidden();
  const cls = `navbar ohp-nav${scrolled ? ' navpill' : ''}${hidden ? ' ohp-nav-hidden' : ''}`;
  if (mobile) {
    return (
      <header className={cls} style={{ position: 'fixed', zIndex: 40, top: scrolled ? 8 : 16, left: scrolled ? 8 : 16, right: scrolled ? 8 : 16, height: scrolled ? 54 : 60, padding: '0 8px 0 14px', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 8, boxSizing: 'border-box' }}>
        <a href="#top" className="brand" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flex: 1, minWidth: 0 }}>
          <img src={OHITU_LOGO} alt="" style={{ width: 34, height: 34, borderRadius: '50%', boxShadow: '0 0 0 3px rgba(255,255,255,.14)' }} />
          <span className="ohp-sr">o'Hitu</span>
        </a>
        <button type="button" className="navsearch" onClick={onSearch} aria-label="Rechercher une élection" style={{ flex: 'none', width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <IcSearch size={18} />
        </button>
        <button type="button" className="login" onClick={onLogin} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 44, padding: '0 14px', borderRadius: 12, font: `600 14px ${FONT_UI}`, cursor: 'pointer' }}>
          <IcLock size={16} />Connexion
        </button>
      </header>
    );
  }
  return (
    <header className={cls} style={{ position: 'fixed', zIndex: 40, top: scrolled ? 12 : 24, left: '50%', width: 'min(1240px, calc(100% - 64px))', borderRadius: 22 }}>
      <div style={{ padding: scrolled ? '6px 8px 6px 16px' : '10px 12px 10px 20px', display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
        <a href="#top" className="brand" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
          <img src={OHITU_LOGO} alt="" style={{ width: 40, height: 40, borderRadius: '50%', boxShadow: '0 0 0 3px rgba(255,255,255,.14)' }} />
          <span style={{ ...jak, fontWeight: 800, fontSize: 24, letterSpacing: '-0.02em' }}>o'Hitu</span>
        </a>
        <nav aria-label="Navigation principale" style={{ display: 'flex', gap: 4, flexWrap: 'wrap', fontSize: 14.5, fontWeight: 500 }}>
          <a className="nl" href="#derniere" style={{ padding: '9px 14px', borderRadius: 10 }}>Dernière élection</a>
          <a className="nl" href="#elections" style={{ padding: '9px 14px', borderRadius: 10 }}>Toutes les élections</a>
        </nav>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="navsearch" onClick={onSearch} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, width: 'clamp(220px, 22vw, 320px)', height: 44, padding: '0 8px 0 14px', borderRadius: 12, font: `500 14px ${FONT_UI}`, cursor: 'pointer' }}>
            <IcSearch size={16} /><span style={{ flex: 1, textAlign: 'left' }}>Rechercher une élection</span>
            <span className="num kbdx" style={{ minWidth: 24, height: 26, padding: '0 7px', boxSizing: 'border-box', display: 'inline-grid', placeItems: 'center', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>{catalogN}</span>
          </button>
          <button type="button" className="login" onClick={onLogin} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: '0 18px', borderRadius: 12, font: `600 14.5px ${FONT_UI}`, cursor: 'pointer' }}>
            <IcLock size={17} />Se connecter
          </button>
        </div>
      </div>
    </header>
  );
};

/* ----------------------------------------------------- Carte dernière élection */
const UnionLogo: React.FC<{ u: PublicUnion; size: number; ring: string; radius: number }> = ({ u, size, ring, radius }) =>
  u.logo ? <img src={u.logo} alt={`Logo ${u.name}`} style={{ flex: 'none', width: size, height: size, borderRadius: radius, objectFit: 'contain', background: C.surface, boxShadow: ring }} />
    : <span aria-hidden="true" style={{ flex: 'none', width: size, height: size, borderRadius: radius, boxShadow: ring, background: u.color, color: C.white, display: 'grid', placeItems: 'center', ...jak, fontWeight: 800, fontSize: size * 0.36 }}>{u.name.slice(0, 2).toUpperCase()}</span>;

const seatsWord = (n: number) => (n > 1 ? 'sièges' : 'siège');

export const LatestElectionCard: React.FC<{ e?: PublicElection; mobile: boolean; loading: boolean }> = ({ e, mobile, loading }) => {
  if (!e) {
    return (
      <article className={mobile ? undefined : 'tilt'} style={{ position: 'relative', borderRadius: mobile ? 24 : 28, background: C.surface, color: C.ink, padding: mobile ? 20 : 28, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 50px 100px -40px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.1)' }}>
        {loading
          ? [180, 64, 60, 14, 54].map((h, i) => <div key={i} className="skel" style={{ height: h === 180 ? 18 : h, width: h === 180 ? 180 : '100%', borderRadius: 14 }} />)
          : <p style={{ margin: 0, fontSize: 15, color: C.text3 }}>Aucune élection publiée pour le moment.</p>}
      </article>
    );
  }
  const st = STATUS[e.status];
  const leader = e.unions[0];
  const rows = e.unions.slice(0, 3);
  const rest = e.unions.length - rows.length;
  const maxPct = Math.max(...e.unions.map((u) => u.pct), 1);
  const showSeats = e.isPro && !!e.seatsTotal;
  const pad = mobile ? 18 : 26;
  const orgImg = e.orgLogo
    ? <img src={e.orgLogo} alt={e.org ?? ''} style={{ flex: 'none', width: mobile ? 40 : 46, height: mobile ? 40 : 46, objectFit: 'contain', borderRadius: 12, background: C.bg, padding: 5, boxSizing: 'border-box' }} />
    : null;

  /* 1. En-tête : organisation, statut, titre */
  const head = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {orgImg}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: mobile ? 11 : 11.5, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.blue600 }}>Dernière élection</span>
          {e.date && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: mobile ? 12.5 : 13, color: C.text3 }}><IcCalendar size={13} />{e.date}</span>}
        </div>
        <span style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: st.chipBg, border: `1px solid ${st.chipBorder}`, color: st.chipText, fontSize: 12, fontWeight: 600 }}>
          <span className={st.pulse ? 'livedot' : undefined} style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />{st.label}
        </span>
      </div>
      <h2 style={{ margin: 0, ...jak, fontSize: mobile ? 18 : 21, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25, overflowWrap: 'anywhere' }}>{e.title}</h2>
    </div>
  );

  /* 2. Verdict : bandeau aux couleurs du syndicat en tête */
  const verdict = leader ? (
    <div style={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', display: 'flex', alignItems: 'center', gap: mobile ? 12 : 16, padding: mobile ? '14px 14px' : '18px 20px', borderRadius: mobile ? 16 : 20, background: `linear-gradient(135deg, ${leader.color}, color-mix(in srgb, ${leader.color} 55%, #050B24))`, color: C.white, textShadow: '0 1px 2px rgba(0,0,0,.25)' }}>
      <span aria-hidden="true" style={{ position: 'absolute', zIndex: -1, inset: 0, background: 'repeating-linear-gradient(135deg, rgba(255,255,255,.07) 0 2px, transparent 2px 14px)' }} />
      <span aria-hidden="true" style={{ position: 'absolute', zIndex: -1, left: '52%', bottom: mobile ? -34 : -46, ...jak, fontWeight: 800, fontSize: mobile ? 120 : 160, lineHeight: 1, letterSpacing: '-0.06em', color: 'rgba(255,255,255,.10)' }}>1</span>
      <UnionLogo u={leader} size={mobile ? 46 : 56} radius={mobile ? 13 : 16} ring={`0 0 0 3px rgba(255,255,255,.9), 0 10px 24px -8px rgba(0,0,0,.45)`} />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px 2px 6px', borderRadius: 99, background: C.gold, color: C.goldDeep, fontSize: 10.5, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" /></svg>En tête
        </span>
        <strong style={{ ...jak, fontSize: mobile ? 20 : 24, fontWeight: 800, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{leader.name}</strong>
      </div>
      <div style={{ flex: 'none', textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        {showSeats ? (
          <>
            <span className="num" style={{ ...jak, fontSize: mobile ? 30 : 38, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' }}>{leader.seats}<span style={{ fontSize: mobile ? 15 : 18, opacity: 0.7 }}>/{e.seatsTotal}</span></span>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>{seatsWord(e.seatsTotal!)} remporté{leader.seats > 1 ? 's' : ''}</span>
          </>
        ) : (
          <>
            <span className="num" style={{ ...jak, fontSize: mobile ? 30 : 38, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' }}>{frPctCard(leader.pct)}</span>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>des voix</span>
          </>
        )}
      </div>
    </div>
  ) : (
    <div style={{ padding: mobile ? 14 : 18, borderRadius: mobile ? 16 : 20, background: C.bg, color: C.text3, fontSize: 14, fontWeight: 600 }}>Résultats à venir</div>
  );

  /* 3. Classement : une ligne par syndicat */
  const race = rows.length > 1 && (
    <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 12 }}>
      {rows.map((u, k) => (
        <li key={u.name} style={{ display: 'grid', gridTemplateColumns: mobile ? '18px minmax(0, 76px) 1fr auto' : '20px minmax(0, 96px) 1fr auto', alignItems: 'center', gap: mobile ? 8 : 12 }}>
          <span className="num" style={{ ...jak, fontSize: 13, fontWeight: 800, color: k === 0 ? C.ink : C.text3 }}>{k + 1}</span>
          <strong style={{ fontSize: mobile ? 13 : 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</strong>
          <span style={{ height: mobile ? 8 : 10, borderRadius: 99, background: C.track, overflow: 'hidden' }}>
            <span className={k === 1 ? 'grow2' : 'grow'} style={{ display: 'block', height: '100%', width: `${(u.pct / maxPct) * 100}%`, minWidth: u.pct > 0 ? 6 : 0, borderRadius: 99, background: u.color, animationDelay: k > 1 ? `${(0.5 + 0.2 * k).toFixed(2)}s` : undefined }} />
          </span>
          <span className="num" style={{ fontSize: mobile ? 12.5 : 13.5, whiteSpace: 'nowrap', textAlign: 'right' }}>
            <strong>{frPctCard(u.pct)}</strong>{!mobile && <span style={{ color: C.text3 }}> · {frInt(u.votes)} voix</span>}
          </span>
        </li>
      ))}
      {rest > 0 && <li style={{ fontSize: 12.5, color: C.text3, paddingLeft: mobile ? 26 : 32 }}>+{rest} {rest > 1 ? 'autres' : 'autre'}</li>}
    </ol>
  );

  /* 4. Talon détachable : perforation + chiffres clés + accès */
  const stats = [
    e.participation != null ? { k: 'Participation', v: frPct2(e.participation), c: C.blue600 } : null,
    e.countedPct != null ? { k: 'Dépouillement', v: frPctCard(e.countedPct), c: e.countedPct >= 100 ? C.green600 : C.ink } : null,
  ].filter(Boolean) as { k: string; v: string; c: string }[];
  const notch = (side: 'left' | 'right') => (
    <span aria-hidden="true" style={{ position: 'absolute', top: '50%', [side]: -pad - 11, width: 22, height: 22, marginTop: -11, borderRadius: '50%', background: C.navy900 }} />
  );
  const stub = (
    <>
      <div aria-hidden="true" style={{ position: 'relative', margin: `0 ${-pad}px`, height: 0 }}>
        <div style={{ position: 'relative', margin: `0 ${pad}px`, borderTop: `2px dashed ${C.line}` }}>{notch('left')}{notch('right')}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: mobile ? 12 : 16, flexWrap: mobile ? 'wrap' : 'nowrap' }}>
        {stats.length > 0 && (
          <dl style={{ margin: 0, flex: 1, minWidth: 0, display: 'flex', gap: mobile ? 18 : 22 }}>
            {stats.map((x) => (
              <div key={x.k} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <dt style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: C.text3 }}>{x.k}</dt>
                <dd className="num" style={{ margin: 0, ...jak, fontSize: mobile ? 19 : 21, fontWeight: 800, color: x.c, letterSpacing: '-0.02em' }}>{x.v}</dd>
              </div>
            ))}
          </dl>
        )}
        <Link className="cardcta" to={e.href} style={{ flex: mobile ? '1 1 100%' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, height: mobile ? 50 : 52, padding: '0 6px 0 18px', borderRadius: 15, fontSize: 15, fontWeight: 700, textDecoration: 'none', marginLeft: stats.length ? undefined : 'auto' }}>
          Voir les résultats
          <span className="go" style={{ width: 40, height: 40, borderRadius: 11, display: 'grid', placeItems: 'center' }}><IcArrow size={18} /></span>
        </Link>
      </div>
    </>
  );

  return (
    <article className={mobile ? undefined : 'tilt'} style={{ position: 'relative', borderRadius: mobile ? 24 : 28, background: C.surface, color: C.ink, padding: pad, display: 'flex', flexDirection: 'column', gap: mobile ? 16 : 20, boxShadow: mobile ? '0 40px 80px -36px rgba(0,0,0,.6)' : '0 50px 100px -40px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.1)' }}>
      {head}
      {verdict}
      {race}
      {stub}
    </article>
  );
};

/* -------------------------------------------------------------------- Hero */
interface HeroProps { mobile: boolean; latest?: PublicElection; loading: boolean; onExplore: () => void }

export const HomeHero: React.FC<HeroProps> = ({ mobile, latest, loading, onExplore }) => {
  const hasRes = !!latest && latest.unions.length > 0;
  const year = latest?.calendar?.year;
  const ctaHref = latest?.href ?? '#elections';
  const CtaTag: React.ElementType = latest ? Link : 'a';
  const ctaProps = latest ? { to: ctaHref } : { href: ctaHref };

  const decor = mobile ? (
    <>
      <div className="dots" aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -2 }} />
      <div aria-hidden="true" style={{ position: 'absolute', zIndex: -1, width: 480, height: 480, right: -220, top: -180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(48,94,255,.55), rgba(48,94,255,0) 65%)' }} />
      <svg className="orbit" aria-hidden="true" viewBox="0 0 400 400" style={{ position: 'absolute', zIndex: -1, right: -170, top: 40, width: 360, height: 360, opacity: 0.5 }} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="1.2">
        <circle cx="200" cy="200" r="198" strokeDasharray="2 8" /><circle cx="200" cy="200" r="140" /><circle cx="200" cy="2" r="6" fill={C.green400} stroke="none" />
      </svg>
    </>
  ) : (
    <>
      <div className="dots" aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -2 }} />
      <div aria-hidden="true" style={{ position: 'absolute', zIndex: -1, width: 900, height: 900, right: -300, top: -380, borderRadius: '50%', background: 'radial-gradient(circle, rgba(48,94,255,.5), rgba(48,94,255,0) 65%)' }} />
      <div aria-hidden="true" style={{ position: 'absolute', zIndex: -1, width: 640, height: 640, left: -260, bottom: -340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,.2), rgba(34,197,94,0) 65%)' }} />
      <svg className="orbit" aria-hidden="true" viewBox="0 0 400 400" style={{ position: 'absolute', zIndex: -1, right: '4%', top: 60, width: 620, height: 620, opacity: 0.45 }} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="1">
        <circle cx="200" cy="200" r="198" strokeDasharray="2 8" /><circle cx="200" cy="200" r="150" /><circle cx="200" cy="2" r="4" fill={C.green400} stroke="none" /><circle cx="50" cy="200" r="3" fill={C.white} stroke="none" />
      </svg>
    </>
  );

  const h1 = (
    <h1 className="fu d1" style={mobile
      ? { margin: 0, ...jak, fontWeight: 800, fontSize: 40, lineHeight: 1.04, letterSpacing: '-0.04em', isolation: 'isolate' }
      : { margin: 0, ...jak, fontWeight: 800, fontSize: 'clamp(44px, 5vw, 72px)', lineHeight: 1.02, letterSpacing: '-0.04em', textWrap: 'balance', isolation: 'isolate' } as React.CSSProperties}>
      Expérimentez autrement une <span className="hl" style={{ color: C.green400 }}>élection</span>
    </h1>
  );
  const lead = <p className="fu d2" style={{ margin: 0, fontSize: mobile ? 16.5 : 19, lineHeight: mobile ? 1.5 : 1.55, color: 'rgba(255,255,255,.82)', maxWidth: mobile ? undefined : 520 }}>Sélectionnez une élection pour accéder aux résultats publiés.</p>;
  const ctas = (
    <div className="fu d3" style={mobile ? { display: 'flex', flexDirection: 'column', gap: 10 } : { display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <CtaTag className="cta" {...ctaProps} style={{ display: mobile ? 'flex' : 'inline-flex', alignItems: 'center', justifyContent: mobile ? 'center' : undefined, gap: 10, height: mobile ? 54 : 56, padding: mobile ? undefined : '0 24px', borderRadius: mobile ? 15 : 16, fontSize: 16, fontWeight: 700, textDecoration: 'none' }}>
        Voir la dernière élection<IcArrow size={18} className="arr" />
      </CtaTag>
      <button type="button" className="ghost" onClick={onExplore} style={{ display: mobile ? 'flex' : 'inline-flex', alignItems: 'center', justifyContent: mobile ? 'center' : undefined, gap: 10, height: mobile ? 54 : 56, padding: mobile ? undefined : '0 22px', borderRadius: mobile ? 15 : 16, font: `600 16px ${FONT_UI}`, cursor: 'pointer' }}>
        <IcSearch size={18} />Explorer les élections
      </button>
    </div>
  );
  return (
    <div className="heroshrink ohp-hero-sticky" style={{ position: 'sticky', zIndex: 1, transformOrigin: '50% 0' }}>
      <section id="top" className="wipe late" style={{ position: 'relative', overflow: 'hidden', minHeight: mobile ? 1020 : 840, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: C.navy900, color: C.white, isolation: 'isolate' }}>
        {decor}
        {mobile ? (
          <div style={{ padding: '96px 18px 36px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            {h1}{lead}{ctas}
            <div id="derniere" className="fu d4" style={{ position: 'relative', paddingTop: 18 }}>
              <LatestElectionCard e={latest} mobile loading={loading} />
            </div>
          </div>
        ) : (
          <div style={{ maxWidth: 1240, margin: '0 auto', padding: '128px 24px 72px', width: '100%', boxSizing: 'border-box', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(500px, 100%), 1fr))', gap: 56, alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 26, minWidth: 0 }}>{h1}{lead}{ctas}</div>
            <div id="derniere" className="fu d3" style={{ position: 'relative', minWidth: 0, padding: '24px 0' }}>
              <LatestElectionCard e={latest} mobile={false} loading={loading} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

/* ------------------------------------------------------ Toutes les élections */
const REVEAL = 'Chaque élection, en cours, à venir ou terminée, réunie au même endroit.'.split(' ')
  .map((t, i) => ({ t, to: t === 'élection,' ? C.blue600 : C.ink, a: (4 + i * 2.4).toFixed(1), b: (12 + i * 2.4).toFixed(1) }));

interface ElectionsSectionProps { mobile: boolean; catalogN: number; selection: PublicElection[]; loading: boolean; onExplore: () => void; modalOpen: boolean }

export const ElectionsSection: React.FC<ElectionsSectionProps> = ({ mobile, catalogN, selection, loading, onExplore, modalOpen }) => {
  const title = (
    <h2 id={mobile ? 'mel-t' : 'el-t'} className="revtl" style={mobile
      ? { margin: 0, ...jak, fontSize: 31, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.1 }
      : { margin: 0, maxWidth: 980, ...jak, fontSize: 'clamp(34px, 4vw, 58px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.08, textWrap: 'balance' } as React.CSSProperties}>
      {REVEAL.map((w, i) => (
        <span key={i} className="word" style={{ ['--to' as string]: w.to, animationRange: `cover ${w.a}% cover ${w.b}%` } as React.CSSProperties}>{w.t}</span>
      ))}
    </h2>
  );
  const selLabel = plural(selection.length, 'élection récente', 'élections récentes');
  const selLine = (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: mobile ? 13 : 14, color: C.text2 }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: C.green400 }} />Sélection · <strong style={{ color: C.ink }}>{loading ? '…' : selLabel}</strong>
    </span>
  );

  if (mobile) {
    return (
      <div className="sheet2" style={{ position: 'relative', zIndex: 2, borderRadius: '28px 28px 0 0', background: C.surface2, boxShadow: '0 -30px 60px -30px rgba(8,17,46,.45)' }}>
        <section id="elections" aria-labelledby="mel-t" style={{ padding: '56px 18px 48px', display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{title}</div>
          <button type="button" className="trigger rv" onClick={onExplore} aria-label="Rechercher dans toutes les élections" style={{ height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px 0 16px', borderRadius: 16, font: `500 15.5px ${FONT_UI}`, cursor: 'pointer', textAlign: 'left' }}>
            <IcSearch size={18} stroke={C.text3} /><span style={{ flex: 1, color: C.text3 }}>Rechercher une élection…</span>
            <span className="num" style={{ height: 30, padding: '0 10px', display: 'inline-grid', placeItems: 'center', borderRadius: 9, background: C.tintBlue, color: C.blue600, fontSize: 12.5, fontWeight: 700 }}>{catalogN}</span>
          </button>
          {selLine}
          {loading ? (
            <div aria-hidden="true" style={{ display: 'flex', gap: 12 }}>{[0, 0.12].map((d) => <div key={d} className="skel" style={{ flex: '0 0 164px', height: 330, borderRadius: 18, animationDelay: `${d}s` }} />)}</div>
          ) : selection.length > 0 && <ElectionsCarousel items={selection} paused={modalOpen} />}
          <button type="button" className="cta2" onClick={onExplore} style={{ height: 54, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, font: `700 15.5px ${FONT_UI}`, cursor: 'pointer' }}>
            Explorer toutes les élections<IcArrow size={18} strokeWidth={2.2} />
          </button>
        </section>
      </div>
    );
  }
  return (
    <div className="sheet2" style={{ position: 'relative', zIndex: 2, borderRadius: '36px 36px 0 0', background: C.surface2, boxShadow: '0 -40px 80px -40px rgba(8,17,46,.45)' }}>
      <section id="elections" aria-labelledby="el-t" style={{ maxWidth: 1240, margin: '0 auto', padding: '104px 24px 112px', display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, textAlign: 'center', paddingBottom: 24 }}>{title}</div>
        <div className="rv" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="trigger" onClick={onExplore} aria-label="Rechercher dans toutes les élections" style={{ flex: 1, minWidth: 280, maxWidth: 620, height: 62, display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px 0 20px', borderRadius: 18, font: `500 16px ${FONT_UI}`, cursor: 'pointer', textAlign: 'left' }}>
            <IcSearch size={20} stroke={C.text3} /><span style={{ flex: 1, color: C.text3 }}>Rechercher parmi toutes les élections…</span>
            <span className="num" style={{ height: 34, padding: '0 12px', display: 'inline-grid', placeItems: 'center', borderRadius: 10, background: C.tintBlue, color: C.blue600, fontSize: 13, fontWeight: 700 }}>{plural(catalogN, 'élection', 'élections')}</span>
          </button>
          <button type="button" className="cta2" onClick={onExplore} style={{ height: 62, padding: '0 22px', borderRadius: 18, display: 'inline-flex', alignItems: 'center', gap: 10, font: `700 15.5px ${FONT_UI}`, cursor: 'pointer' }}>
            Explorer tout<IcArrow size={18} strokeWidth={2.2} />
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>{selLine}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(360px, 100%), 1fr))', gap: 22 }}>
          {loading
            ? [0, 0.12, 0.24, 0.36].map((d) => <div key={d} className="skel" aria-hidden="true" style={{ height: 340, borderRadius: 26, animationDelay: `${d}s` }} />)
            : selection.map((e) => <ElectionTicketCard key={e.id} election={e} className="rv" />)}
        </div>
      </section>
    </div>
  );
};

/* -------------------------------------------------------------------- Footer */
interface FooterProps { mobile: boolean; latest?: PublicElection; onLogin: () => void }

export const PublicFooter: React.FC<FooterProps> = ({ mobile, latest, onLogin }) => {
  // Liens vers les routes existantes : résultats de la dernière élection et ses sections (§9).
  const res = latest?.href;
  const links = {
    globaux: res ?? '#elections',
    candidats: res ? `${res}#candidats` : '#elections',
    centres: res ? `${res}#centres` : '#elections',
  };
  const A: React.FC<{ to: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ to, style, children }) =>
    to.startsWith('/') ? <Link className="fl" to={to} style={style}>{children}</Link> : <a className="fl" href={to} style={style}>{children}</a>;
  const wordmark = (
    <div aria-hidden="true" style={mobile
      ? { ...jak, fontWeight: 800, fontSize: 116, lineHeight: 0.8, letterSpacing: '-0.06em', textAlign: 'center', color: 'transparent', background: 'linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,0))', WebkitBackgroundClip: 'text', backgroundClip: 'text', margin: '6px -20px -10px', paddingBottom: 72, userSelect: 'none' }
      : { ...jak, fontWeight: 800, fontSize: 'clamp(120px, 19vw, 280px)', lineHeight: 0.78, letterSpacing: '-0.06em', textAlign: 'center', color: 'transparent', background: 'linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,0))', WebkitBackgroundClip: 'text', backgroundClip: 'text', marginBottom: -18, userSelect: 'none' }}>o'Hitu</div>
  );
  const brand = (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <img src={OHITU_LOGO} alt="" style={{ width: mobile ? 34 : 40, height: mobile ? 34 : 40, borderRadius: '50%' }} />
      <span style={{ ...jak, fontWeight: 800, fontSize: mobile ? 20 : 22 }}>o'Hitu</span>
    </span>
  );
  const desc = <p style={{ margin: 0, fontSize: mobile ? 14 : 15, lineHeight: mobile ? 1.55 : 1.6, color: 'rgba(255,255,255,.78)' }}>Plateforme de gestion du processus électoral alliant accessibilité, sécurité et transparence.</p>;
  const sign = <span style={{ display: mobile ? undefined : 'inline-flex', alignItems: 'center', gap: 8, fontSize: mobile ? 13 : 13.5, lineHeight: mobile ? 1.5 : undefined, color: 'rgba(255,255,255,.78)' }}>Une solution <strong style={{ color: C.white }}>CNX 4.0</strong> · Immeuble La Vénézienne, Libreville, Gabon</span>;

  if (mobile) {
    const ls: React.CSSProperties = { padding: '10px 0', fontSize: 14.5 };
    return (
      <footer style={{ position: 'relative', zIndex: 2, overflow: 'hidden', background: C.navy900, color: C.white, padding: '40px 20px 0', display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{brand}{desc}{sign}</div>
        <nav aria-label="Liens du pied de page" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px 12px' }}>
          <A to="#derniere" style={ls}>Dernière élection</A>
          <A to="#elections" style={ls}>Toutes les élections</A>
          <A to={links.globaux} style={ls}>Résultats globaux</A>
          <A to={links.candidats} style={ls}>Candidats</A>
          <A to={links.centres} style={ls}>Centres / Bureaux</A>
          <button type="button" className="fl" onClick={onLogin} style={{ padding: '10px 0', border: 0, background: 'none', textAlign: 'left', font: `400 14.5px ${FONT_UI}`, cursor: 'pointer' }}>Espace sécurisé</button>
        </nav>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,.14)', fontSize: 12.5, color: 'rgba(255,255,255,.72)' }}>
          <span>© {new Date().getFullYear()} o'Hitu — Tous droits réservés</span>
          <Link className="fl" to="/privacy" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Politique de confidentialité</Link>
        </div>
        {wordmark}
      </footer>
    );
  }
  const h: React.CSSProperties = { margin: '0 0 4px', fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,.72)' };
  return (
    <footer style={{ position: 'relative', zIndex: 2, overflow: 'hidden', background: C.navy900, color: C.white }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '72px 24px 0', display: 'flex', flexDirection: 'column', gap: 48 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, gridColumn: 'span 2', maxWidth: 440 }}>{brand}{desc}{sign}</div>
          <nav aria-labelledby="f-el" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 id="f-el" style={h}>Élections</h2>
            <A to="#derniere" style={{ fontSize: 15 }}>Dernière élection</A>
            <A to="#elections" style={{ fontSize: 15 }}>Toutes les élections</A>
            <A to={links.globaux} style={{ fontSize: 15 }}>Résultats globaux</A>
          </nav>
          <nav aria-labelledby="f-res" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 id="f-res" style={h}>Ressources</h2>
            <A to={links.candidats} style={{ fontSize: 15 }}>Candidats</A>
            <A to={links.centres} style={{ fontSize: 15 }}>Centres / Bureaux</A>
            <button type="button" className="fl" onClick={onLogin} style={{ alignSelf: 'flex-start', padding: 0, border: 0, background: 'none', font: `400 15px ${FONT_UI}`, cursor: 'pointer' }}>Espace sécurisé</button>
          </nav>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 22, borderTop: '1px solid rgba(255,255,255,.14)', fontSize: 13.5, color: 'rgba(255,255,255,.72)' }}>
          <span>© {new Date().getFullYear()} o'Hitu — Tous droits réservés</span>
          <Link className="fl" to="/privacy" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Politique de confidentialité</Link>
        </div>
        {wordmark}
      </div>
    </footer>
  );
};

/* ------------------------------------------------------------------- FAB chat */
/** FAB de la maquette branché sur l'assistant existant (FloatingChatbot). */
export const ChatFab: React.FC<{ mobile: boolean; ringColor?: string; pulseClass?: string }> = ({ mobile, ringColor, pulseClass = 'pulse' }) => (
  <FloatingChatbot
    className="ohp-fab-wrap"
    style={{ position: 'fixed', right: mobile ? 18 : 28, bottom: mobile ? 20 : 28, zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}
    trigger={({ open, toggle }) => (
      <button type="button" className="fab" onClick={toggle} aria-expanded={open} aria-label={open ? 'Fermer le chat' : 'Besoin d’aide ? Ouvrir le chat'}
        style={{ position: 'relative', width: mobile ? 56 : 60, height: mobile ? 56 : 60, border: 0, borderRadius: '50%', color: C.white, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
        <IcChat size={mobile ? 22 : 24} />
        {!open && <span className={pulseClass} style={{ position: 'absolute', top: 2, right: 2, width: mobile ? 13 : 14, height: mobile ? 13 : 14, borderRadius: '50%', background: C.green500, border: `2.5px solid ${ringColor ?? (mobile ? C.navy900 : C.bg)}` }} />}
      </button>
    )}
  />
);
