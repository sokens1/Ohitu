/**
 * Primitives des écrans publics : icônes, CalendarTile (§3.7), StatusStamp (§3.6),
 * jauge demi-cercle des voix (§3.8.2) et pilule réseau (§5.5).
 * Valeurs reprises des maquettes reference/screens (Main.html, AccueilMobile.html).
 */
import React from 'react';
import { C, FONT_DISPLAY, STATUS, type ElectionStatus } from '@/lib/public/tokens';
import { useNetworkQuality } from '@/hooks/useNetworkQuality';

/* ------------------------------------------------------------------ Icônes */
type IconProps = { size?: number; width?: number; height?: number; stroke?: string; strokeWidth?: number; style?: React.CSSProperties; className?: string };
const svgBase = (p: IconProps, d: React.ReactNode, vb = '0 0 24 24') => (
  <svg aria-hidden="true" viewBox={vb} width={p.width ?? p.size ?? 18} height={p.height ?? p.size ?? 18} fill="none"
    stroke={p.stroke ?? 'currentColor'} strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round" style={p.style} className={p.className}>{d}</svg>
);
export const IcSearch = (p: IconProps) => svgBase(p, <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>);
export const IcLock = (p: IconProps) => svgBase(p, <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>);
export const IcArrow = (p: IconProps) => svgBase({ strokeWidth: 2.4, ...p }, <path d="M5 12h14M13 5l7 7-7 7" />);
export const IcClose = (p: IconProps) => svgBase({ strokeWidth: 2.2, ...p }, <path d="M6 6l12 12M18 6L6 18" />);
export const IcCalendar = (p: IconProps) => svgBase(p, <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>);
export const IcCheck = (p: IconProps) => svgBase({ strokeWidth: 3, ...p }, <path d="M5 12l5 5 9-10" />);
export const IcChat = (p: IconProps) => svgBase(p, <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />);
export const IcMail = (p: IconProps) => svgBase(p, <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>);
export const IcPhone = (p: IconProps) => svgBase(p, <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />);
export const IcEye = (p: IconProps) => svgBase(p, <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
export const IcEyeOff = (p: IconProps) => svgBase(p, <><path d="M3 3l18 18" /><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.9 0 3.6-.6 5-1.4" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>);
export const IcBuilding = (p: IconProps) => svgBase(p, <><rect x="3" y="10" width="18" height="11" rx="2" /><path d="M8 10V4h8v6M10 7h4" /></>);
// Page résultats (Resultats.html / ResultatsMobile.html / FicheSyndicat.html)
export const IcBallot = (p: IconProps) => svgBase(p, <><rect x="3" y="10" width="18" height="11" rx="2" /><path d="M8 10V5h8v5" /></>);
export const IcChevL = (p: IconProps) => svgBase({ strokeWidth: 2.2, ...p }, <path d="M15 6l-6 6 6 6" />);
export const IcChevR = (p: IconProps) => svgBase({ strokeWidth: 2.2, ...p }, <path d="M9 6l6 6-6 6" />);
export const IcChevD = (p: IconProps) => svgBase(p, <path d="M6 9l6 6 6-6" />);
export const IcShare = (p: IconProps) => svgBase(p, <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></>);
export const IcHome = (p: IconProps) => svgBase(p, <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9z" />);
export const IcInfo = (p: IconProps) => svgBase(p, <><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v5h1" /></>);
export const IcTrophy = (p: IconProps) => svgBase({ strokeWidth: 2.2, ...p }, <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>);
export const IcTrophyS = (p: IconProps) => svgBase({ strokeWidth: 2.4, ...p }, <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />);
const STAR = 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z';
export const IcStar: React.FC<{ size?: number; fill?: string; stroke?: string; strokeWidth?: number }> = ({ size = 14, fill, stroke, strokeWidth }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke={stroke ?? 'none'} strokeWidth={strokeWidth} strokeLinejoin="round"><path d={STAR} /></svg>
);
export const IcLayers = (p: IconProps) => svgBase(p, <><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></>);
export const IcUser = (p: IconProps) => svgBase(p, <><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1" /><circle cx="9" cy="8" r="4" /></>);
export const IcUsers = (p: IconProps) => svgBase(p, <><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1" /><circle cx="9" cy="8" r="4" /><path d="M22 20v-1a4 4 0 0 0-3-3.9M16 4.1a4 4 0 0 1 0 7.8" /></>);
export const IcSeat = (p: IconProps) => svgBase(p, <><path d="M5 21V10a7 7 0 0 1 14 0v11" /><path d="M3 21h18" /></>);
export const IcEtab = (p: IconProps) => svgBase(p, <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1" /></>);
export const IcEtabDoor = (p: IconProps) => svgBase(p, <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3" /></>);
export const IcTrend = (p: IconProps) => svgBase(p, <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>);
export const IcPercent = (p: IconProps) => svgBase(p, <><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /><path d="M19 5L5 19" /></>);
export const IcGrid = (p: IconProps) => svgBase(p, <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
export const IcList = (p: IconProps) => svgBase(p, <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />);
export const IcLink = (p: IconProps) => svgBase(p, <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>);
export const IcArrowDown = (p: IconProps) => svgBase({ strokeWidth: 2.2, ...p }, <path d="M12 5v14M5 13l7 7 7-7" />);
export const IcDownload = (p: IconProps) => svgBase(p, <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></>);

/* ------------------------------------------------------------- CalendarTile */
export type TileSize = 'lg' | 'md' | 'sm';
const TILE = {
  lg: { w: 60, h: 74, gap: 24, month: 10, day: 26, year: 10.5 },
  md: { w: 46, h: 58, gap: 18, month: 8.5, day: 20, year: 9 },
  sm: { w: 40, h: 52, gap: 16, month: 7.5, day: 17, year: 8 },
} as const;

export interface CalendarTileProps {
  top: string; day: string; year: string;
  band: string; ink: string; size?: TileSize;
}

/** Agenda épuré : liseré de statut, deux anneaux de reliure, mois / jour / année. */
export const CalendarTile: React.FC<CalendarTileProps> = ({ top, day, year, band, ink, size = 'lg' }) => {
  const t = TILE[size];
  return (
    <span className="caltile" style={{ flex: 'none', position: 'relative', width: t.w, height: t.h, borderRadius: 13, background: C.surface, boxShadow: `0 0 0 1px ${C.lineChip}, 0 10px 18px -12px rgba(11,31,92,.45)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: 9, right: 9, height: 3, borderRadius: '0 0 3px 3px', background: band }} />
      <span aria-hidden="true" style={{ position: 'absolute', top: -4, left: `calc(50% - ${(t.gap + 4) / 2}px)`, width: 4, height: 9, borderRadius: 3, background: C.calRing, boxShadow: `${t.gap}px 0 0 ${C.calRing}` }} />
      <span style={{ fontSize: t.month, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', color: ink, lineHeight: 1, marginTop: 3 }}>{top}</span>
      <span style={{ fontFamily: FONT_DISPLAY, fontSize: t.day, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.05, color: C.ink }}>{day}</span>
      <span style={{ marginTop: 2, padding: '2px 5px 0', borderTop: `1px solid ${C.line2b}`, fontSize: t.year, fontWeight: 600, letterSpacing: '.02em', color: C.text3, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{year}</span>
    </span>
  );
};

/* -------------------------------------------------------------- StatusStamp */
const STAMP = {
  lg: { pad: '5px 10px', r: 8, fs: 11, ls: '.08em', dot: 6, gap: 6 },
  md: { pad: '3px 6px', r: 6, fs: 8.5, ls: '.06em', dot: 5, gap: 4 },
  sm: { pad: '3px 7px', r: 6, fs: 9, ls: '.08em', dot: 5, gap: 4 },
} as const;

/** Tampon de statut incliné de 3° (§3.6). En taille sm (vitrine connexion) la rotation est fixe. */
export const StatusStamp: React.FC<{ status: ElectionStatus; size?: TileSize }> = ({ status, size = 'lg' }) => {
  const s = STATUS[status];
  const k = STAMP[size];
  return (
    <span className={size === 'sm' ? undefined : 'stamp'} style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', gap: k.gap, padding: k.pad, borderRadius: k.r, border: `1.5px solid ${s.dot}`, color: s.chipText, background: C.surface, fontSize: k.fs, fontWeight: 800, letterSpacing: k.ls, textTransform: 'uppercase', transform: size === 'sm' ? 'rotate(3deg)' : undefined }}>
      <span className={s.pulse ? 'livedot' : undefined} style={{ width: k.dot, height: k.dot, borderRadius: '50%', background: s.dot }} />
      {s.label}
    </span>
  );
};

/* ------------------------------------------------------------- Jauge voix */
export const GAUGE_PATH = 'M20 110 A90 90 0 0 1 200 110';
export const GAUGE_LEN = 282.74; // π·90

export interface GaugeSeg { n: string; w: number; c: string; live?: boolean }

const GAUGE = {
  lg: { w: 232, h: 128, v: 26, sub: 11.5, subMax: 150, mt: 8 },
  md: { w: 136, h: 76, v: 16, sub: 9.5, subMax: 120, mt: 6 },
  sm: { w: 150, h: 82, v: 17, sub: 9.5, subMax: 140, mt: 4 },
} as const;

/** Jauge demi-cercle : un arc par syndicat (ordre = rang), piste pointillée sans données. */
export const VoteGauge: React.FC<{ segs: GaugeSeg[]; value: string; sub: string; aria: string; size?: TileSize; animate?: boolean }> = ({ segs, value, sub, aria, size = 'lg', animate = true }) => {
  const g = GAUGE[size];
  const empty = segs.length === 0;
  let cum = 0;
  const arcs = segs.map((s, k) => {
    const len = (s.w / 100) * GAUGE_LEN;
    const o = { c: s.c, dash: `${Math.max(len - 2.5, 0.1).toFixed(1)} ${GAUGE_LEN}`, off: (-cum).toFixed(1), delay: (0.2 + k * 0.14).toFixed(2), live: !!s.live };
    cum += len;
    return o;
  });
  return (
    <span style={{ position: 'relative', alignSelf: 'center', width: g.w, height: g.h, marginTop: g.mt, display: 'block' }}>
      <svg aria-hidden="true" viewBox="0 0 220 120" width={g.w} height={g.h} style={{ position: 'absolute', inset: 0 }}>
        <path d={GAUGE_PATH} fill="none" stroke={empty ? C.trackEmpty : C.track} strokeWidth={20} strokeDasharray={empty ? '3 7' : undefined} />
      </svg>
      {arcs.map((a, i) => (
        <svg key={i} aria-hidden="true" viewBox="0 0 220 120" width={g.w} height={g.h} style={{ position: 'absolute', inset: 0 }}>
          <path className={animate ? `arc${a.live ? ' pulse2' : ''}` : undefined} d={GAUGE_PATH} fill="none" stroke={a.c} strokeWidth={20}
            style={{ strokeDasharray: a.dash, strokeDashoffset: a.off as unknown as number, animationDelay: animate ? `${a.delay}s` : undefined }} />
        </svg>
      ))}
      <span role="img" aria-label={aria} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size === 'lg' ? 1 : 0, textAlign: 'center' }}>
        <span className="num" style={{ fontFamily: FONT_DISPLAY, fontSize: g.v, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</span>
        <span style={{ fontSize: g.sub, fontWeight: 600, color: C.text3, maxWidth: g.subMax, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</span>
      </span>
    </span>
  );
};

/* ------------------------------------------------------------ Pilule réseau */
/** Reprend la détection existante (useNetworkQuality) : libellé 2G/3G/4G et barres selon la qualité. */
export const useNetworkLabel = () => {
  const n = useNetworkQuality();
  const bars = { excellent: 4, good: 3, fair: 2, poor: 1, offline: 0 }[n.quality];
  const label = !n.isOnline ? 'Hors ligne'
    : n.effectiveType ? n.effectiveType.replace('slow-', '').toUpperCase()
    : ({ excellent: '4G', good: '4G', fair: '3G', poor: '2G', offline: '' } as const)[n.quality];
  const good = n.isOnline && (n.quality === 'excellent' || n.quality === 'good');
  return { label, bars, good };
};

/**
 * Couleurs portées par les classes `.net` (3G et moins) / `.net-good` (4G) :
 * dans la nav d'accueil elles suivent l'état transparent (navy) ↔ pilule (clair) ;
 * ailleurs, `light` force la variante claire (§2.5). Voir src/styles/ohitu-public-ext.css.
 */
export const NetworkPill: React.FC<{ compact?: boolean; light?: boolean }> = ({ compact, light }) => {
  const { label, bars, good } = useNetworkLabel();
  return (
    <span role="status" aria-live="polite" aria-label={compact ? `Réseau ${label}` : undefined}
      className={`${good ? 'net-good' : 'net'}${light ? ' net-light' : ''}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? 5 : 8, padding: compact ? '5px 9px' : '7px 12px', borderRadius: 999, fontSize: compact ? 11.5 : 12.5, fontWeight: 600, whiteSpace: 'nowrap' }}>
      <svg aria-hidden="true" viewBox="0 0 20 16" width={compact ? 13 : 16} height={compact ? 10 : 13}>
        {[[0, 11, 5], [5.5, 7.5, 8.5], [11, 4, 12], [16.5, 0, 16]].map(([x, y, h], i) => (
          <rect key={i} x={x} y={y} width="3.5" height={h} rx="1" style={{ fill: i < bars ? 'var(--net-on)' : 'var(--net-off)' }} />
        ))}
      </svg>
      {compact ? label : `Réseau ${label}`}
    </span>
  );
};
