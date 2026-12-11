/**
 * ElectionTicketCard (§3.8) — carte « bulletin » : zone haute (calendrier, organisation, tampon, titre),
 * jauge demi-cercle des voix, légende, ligne prédécoupée avec encoches (mask), talon.
 * Variantes : `full` (Main.html), `compact` (AccueilMobile.html, 2 par ligne / carrousel), `mini` (vitrine connexion).
 * L'ombre (`filter: drop-shadow`) et le hover sont portés par `.tixshadow` (le mask couperait l'ombre).
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { C, FONT_DISPLAY, STATUS, STATUS_ARCHIVED, STATUS_LATEST } from '@/lib/public/tokens';
import { frInt, frPctCard } from '@/lib/public/format';
import type { PublicElection } from '@/lib/public/publicElections';
import { CalendarTile, IcArrow, IcBuilding, StatusStamp, VoteGauge, type GaugeSeg } from './primitives';

export interface TicketVM {
  segs: GaugeSeg[];
  gaugeValue: string; gaugeSub: string; gaugeAria: string;
  legend: { n: string; p: string; c: string }[];
  legend2: { n: string; p: string; c: string }[];
  legendNote: string; legendShort: string;
  stubValue: string; stubLabel: string; stubShort: string;
  cta: string;
  band: string; ink: string; wash: string; washMini: string;
  calendar: { top: string; day: string; year: string };
}

/** Vue « bulletin » d'une élection (équivalent de `deco()` dans reference/logic/accueil-desktop.js). */
export function ticketVM(e: PublicElection, archived = false): TicketVM {
  const leader = e.unions[0];
  const named: GaugeSeg[] = e.unions.map((u) => ({ n: u.name, w: u.pct, c: u.color }));
  const segs: GaugeSeg[] = e.status === 'live' ? [{ n: '', w: 100, c: C.green300, live: true }]
    : e.status === 'soon' ? [] : named;
  const legend = named.slice(0, 3).map((s) => ({ n: s.n, p: frPctCard(s.w), c: s.c }));
  if (named.length > 3) legend.push({ n: `+${named.length - 3}`, p: '', c: C.others });
  const legend2 = named.slice(0, 2).map((s) => ({ n: s.n, p: frPctCard(s.w), c: s.c }));
  if (named.length > 2) legend2.push({ n: `+${named.length - 2}`, p: '', c: C.others });
  const hasRes = e.status === 'done' && !!leader;
  const showLegend = e.status === 'done' && named.length > 0;

  const gaugeValue = e.status === 'live' ? 'En cours' : e.status === 'soon' ? 'Bientôt' : leader ? frPctCard(leader.pct) : '—';
  const gaugeSub = e.status === 'live' ? 'dépouillement' : e.status === 'soon' ? (e.date ?? '—') : leader ? `${leader.name} en tête` : 'Résultats à venir';
  const legendNote = e.status === 'live' ? 'Résultats en cours de dépouillement'
    : e.status === 'soon' ? 'Le vote n’a pas encore commencé' : 'Résultats non encore publiés';
  const legendShort = e.status === 'live' ? 'Dépouillement en cours' : e.status === 'soon' ? 'Vote pas encore ouvert' : legendNote;

  let stubValue = '—';
  let stubLabel = e.isPro ? 'sièges en lice' : 'résultats à venir';
  let stubShort = stubLabel;
  if (hasRes && e.isPro && e.seatsTotal) {
    const w = leader.seats > 1 ? 'sièges' : 'siège';
    stubValue = `${leader.seats}/${e.seatsTotal}`;
    stubLabel = `${w} pour ${leader.name}`;
    stubShort = `${w} · ${leader.name}`;
  } else if (hasRes) {
    stubValue = frInt(leader.votes);
    stubLabel = `voix pour ${leader.name}`;
    stubShort = `voix · ${leader.name}`;
  } else if (e.status === 'done') {
    stubLabel = e.isPro ? 'sièges attribués' : 'résultats à venir';
    stubShort = stubLabel;
  } else if (e.seatsTotal) {
    stubValue = String(e.seatsTotal);
  }

  const st = STATUS[e.status];
  const band = archived ? STATUS_ARCHIVED.band : e.isLatest ? STATUS_LATEST.band : st.band;
  const ink = archived ? STATUS_ARCHIVED.ink : e.isLatest ? STATUS_LATEST.ink : st.ink;
  const washC = e.isLatest ? STATUS_LATEST.wash : st.wash;
  const tourN = e.tour?.startsWith('2') ? '2' : '1';
  return {
    segs, gaugeValue, gaugeSub,
    gaugeAria: named.length && e.status === 'done'
      ? `Répartition des voix : ${named.map((s) => `${s.n} ${frPctCard(s.w)}`).join(', ')}`
      : `${gaugeValue} ${gaugeSub}`,
    legend: showLegend ? legend : [], legend2: showLegend ? legend2 : [],
    legendNote, legendShort, stubValue, stubLabel, stubShort,
    cta: e.status === 'live' ? 'Suivre' : e.status === 'soon' ? 'Candidats' : 'Résultats',
    band, ink,
    wash: `linear-gradient(180deg, ${washC}, rgba(255,255,255,0))`,
    washMini: `linear-gradient(180deg, ${washC}, ${C.surface})`,
    calendar: e.calendar ?? { top: 'Tour', day: e.tour ? tourN : '—', year: '—' },
  };
}

const OrgLogo: React.FC<{ src?: string; size: number }> = ({ src, size }) =>
  src ? <img src={src} alt="" style={{ flex: 'none', width: size, height: size, objectFit: 'contain', borderRadius: size > 15 ? 5 : 0, background: size > 15 ? C.surface : undefined }} />
    : <span style={{ flex: 'none', color: C.blue600, display: 'inline-grid' }}><IcBuilding size={13} /></span>;

export interface ElectionTicketCardProps {
  election: PublicElection;
  variant?: 'full' | 'compact';
  /** Carte hors de la sélection d'accueil (calendrier gris). */
  archived?: boolean;
  className?: string;
  style?: React.CSSProperties;
  slide?: boolean;
  onNavigate?: () => void;
}

/** Variantes `full` et `compact` : liens cliquables vers la page résultats. */
export const ElectionTicketCard: React.FC<ElectionTicketCardProps> = ({ election: e, variant = 'full', archived, className, style, slide, onNavigate }) => {
  const vm = ticketVM(e, archived);
  const compact = variant === 'compact';
  const radius = compact ? 18 : 24;
  return (
    <Link to={e.href} onClick={onNavigate} className={`ecard${className ? ` ${className}` : ''}`} data-tix="" data-compact={compact ? '' : undefined} data-slide={slide ? '' : undefined}
      aria-label={compact ? e.title : undefined}
      style={{ position: 'relative', display: 'block', textDecoration: 'none', color: C.ink, minWidth: 0, borderRadius: radius, ...style }}>
      <div className="tixshadow" style={{ height: '100%' }}>
        <div className="tixbody" style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', borderRadius: radius, background: C.surface, overflow: 'hidden' }}>
          <span aria-hidden="true" style={{ position: 'absolute', inset: '0 0 auto 0', height: compact ? 120 : 150, background: vm.wash, pointerEvents: 'none' }} />
          {compact ? (
            <div style={{ position: 'relative', padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                <CalendarTile {...vm.calendar} band={vm.band} ink={vm.ink} size="md" />
                <StatusStamp status={e.status} size="md" />
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: C.text2, minWidth: 0 }}>
                {e.orgLogo && <img src={e.orgLogo} alt="" style={{ flex: 'none', width: 14, height: 14, objectFit: 'contain' }} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{[e.org, e.tour ?? e.kind].filter(Boolean).join(' · ') || '—'}</span>
              </span>
              <span style={{ fontFamily: FONT_DISPLAY, fontSize: 14, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '3.75em', overflowWrap: 'anywhere' }}>{e.title}</span>
            </div>
          ) : (
            <div style={{ position: 'relative', padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <CalendarTile {...vm.calendar} band={vm.band} ink={vm.ink} size="lg" />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: C.text2, minWidth: 0 }}>
                      <OrgLogo src={e.orgLogo} size={18} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.org ?? '—'}</span>
                    </span>
                    <span style={{ fontSize: 12, color: C.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.round ?? '—'}</span>
                  </span>
                </div>
                <StatusStamp status={e.status} size="lg" />
              </div>
              <span style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.5em', overflowWrap: 'anywhere' }}>{e.title}</span>
            </div>
          )}

          <VoteGauge segs={vm.segs} value={vm.gaugeValue} sub={vm.gaugeSub} aria={vm.gaugeAria} size={compact ? 'md' : 'lg'} />

          {compact ? (
            <div style={{ minHeight: 22, padding: '6px 10px 10px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '3px 8px', fontSize: 10, color: C.text2 }}>
              {vm.legend2.map((l) => (
                <span key={l.n} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 2, background: l.c }} /><strong style={{ color: C.ink }}>{l.n}</strong>
                </span>
              ))}
              {vm.legend2.length === 0 && <span style={{ color: C.text3, textAlign: 'center' }}>{vm.legendShort}</span>}
            </div>
          ) : (
            <div style={{ minHeight: 30, padding: '12px 20px 14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 12px', fontSize: 12, color: C.text2 }}>
              {vm.legend.map((l) => (
                <span key={l.n} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 8, height: 8, borderRadius: 3, background: l.c }} /><strong style={{ color: C.ink }}>{l.n}</strong><span className="num">{l.p}</span>
                </span>
              ))}
              {vm.legend.length === 0 && <span style={{ color: C.text3 }}>{vm.legendNote}</span>}
            </div>
          )}

          <div aria-hidden="true" style={{ margin: compact ? 'auto 14px 0' : 'auto 24px 0', borderTop: `2px dashed ${C.lineChip}` }} />
          {compact ? (
            <div style={{ height: 58, boxSizing: 'border-box', padding: '0 8px 0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, background: C.surface2b }}>
              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span className="num" style={{ fontFamily: FONT_DISPLAY, fontSize: 16, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{vm.stubValue}</span>
                <span style={{ fontSize: 10, color: C.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{vm.stubShort}</span>
              </span>
              <span className="go" aria-hidden="true" style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', display: 'grid', placeItems: 'center' }}><IcArrow size={15} strokeWidth={2.6} /></span>
            </div>
          ) : (
            <div style={{ height: 78, boxSizing: 'border-box', padding: '0 14px 0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: C.surface2b }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span className="num" style={{ fontFamily: FONT_DISPLAY, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{vm.stubValue}</span>
                <span style={{ fontSize: 12, color: C.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{vm.stubLabel}</span>
              </span>
              <span style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span className="more" style={{ fontSize: 13.5, fontWeight: 700, color: C.blue600 }}>{vm.cta}</span>
                <span className="go" style={{ flex: 'none', width: 42, height: 42, borderRadius: '50%', display: 'grid', placeItems: 'center' }}><IcArrow size={17} /></span>
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

/** Variante `mini` (vitrine de la connexion) : décorative, non cliquable (aria-hidden au niveau parent). */
export const MiniTicket: React.FC<{ election: PublicElection }> = ({ election: e }) => {
  const vm = ticketVM(e);
  return (
    <div className="mtix" style={{ background: C.surface, color: C.ink, borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <span style={{ padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: 8, background: vm.washMini }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <CalendarTile {...vm.calendar} band={vm.band} ink={vm.ink} size="sm" />
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: C.text2, minWidth: 0 }}>
                {e.orgLogo && <img src={e.orgLogo} alt="" style={{ width: 14, height: 14, objectFit: 'contain' }} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.org ?? '—'}</span>
              </span>
              <span style={{ fontSize: 10.5, color: C.text3, whiteSpace: 'nowrap' }}>{e.tour ?? e.kind ?? '—'}</span>
            </span>
          </span>
          <StatusStamp status={e.status} size="sm" />
        </span>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 13.5, fontWeight: 800, lineHeight: 1.25, letterSpacing: '-0.01em', overflowWrap: 'anywhere' }}>{e.title}</span>
      </span>
      <VoteGauge segs={vm.segs} value={vm.gaugeValue} sub={vm.gaugeSub} aria={vm.gaugeAria} size="sm" animate={false} />
      <span style={{ padding: '6px 12px 10px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 8px', fontSize: 10, color: C.text2 }}>
        {vm.legend2.map((l) => (
          <span key={l.n} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 6, height: 6, borderRadius: 2, background: l.c }} /><strong style={{ color: C.ink }}>{l.n}</strong>{l.p}
          </span>
        ))}
        {vm.legend2.length === 0 && <span style={{ color: C.text3 }}>{vm.legendShort}</span>}
      </span>
      <span aria-hidden="true" style={{ margin: '0 16px', borderTop: `2px dashed ${C.lineChip}` }} />
      <span style={{ height: 50, boxSizing: 'border-box', padding: '0 10px 0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: C.surface2b }}>
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 15, fontWeight: 800, lineHeight: 1.1 }}>{vm.stubValue}</span>
          <span style={{ fontSize: 10, color: C.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{vm.stubLabel}</span>
        </span>
        <span style={{ flex: 'none', width: 28, height: 28, borderRadius: '50%', background: C.tintBlue, color: C.blue600, display: 'grid', placeItems: 'center' }}><IcArrow size={13} strokeWidth={2.6} /></span>
      </span>
    </div>
  );
};

/** Légende sous une carte mini (« Dernière élection · 12 août 2026 », « 1er tour · 4 syndicats · 41 sièges »). */
export const miniCaption = (e: PublicElection): string => {
  if (e.isLatest) return `Dernière élection${e.date ? ` · ${e.date}` : ''}`;
  const parts = [e.tour ?? e.kind];
  if (e.unions.length) parts.push(`${e.unions.length} ${e.isPro ? (e.unions.length > 1 ? 'syndicats' : 'syndicat') : (e.unions.length > 1 ? 'candidats' : 'candidat')}`);
  if (e.seatsTotal) parts.push(`${e.seatsTotal} ${e.seatsTotal > 1 ? 'sièges' : 'siège'}`);
  else if (e.date) parts.push(e.date);
  return parts.filter(Boolean).join(' · ');
};
