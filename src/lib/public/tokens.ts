/**
 * Design tokens des écrans publics o'Hitu (DESIGN_SPEC §2), côté TypeScript.
 * Miroir de src/styles/ohitu-tokens.css : toute couleur utilisée par les composants publics vient d'ici.
 */

export const C = {
  // 2.1 Marque & neutres
  navy900: '#0B1F5C',
  ink: '#0B1533',
  blue600: '#1F46C8',
  blue700: '#163BB0',
  green400: '#4ADE80',
  green300: '#86EFAC',
  green600: '#16A34A',
  green700: '#15803D',
  green800: '#14532D',
  green900: '#052E16',
  green500: '#22C55E',
  bg: '#F5F7FC',
  bgFrame: '#E6ECF8',
  surface: '#FFFFFF',
  surface2: '#F7F9FD',
  surface2b: '#F8FAFD',
  line: '#E4E9F3',
  line2: '#EDF0F6',
  line2b: '#E6EBF5',
  lineChip: '#E1E7F2',
  fieldBorder: '#D9DFEC',
  fieldBorderHover: '#B8C2D8',
  text2: '#3D4A6B',
  text3: '#5B6785',
  tintBlue: '#EEF2FF',
  track: '#EEF2FA',
  trackEmpty: '#D9E0EE',
  muted: '#F1F4FA',
  calRing: '#B4BFD4',
  others: '#CBD5E1',
  white: '#FFFFFF',

  // 2.4 Or
  gold: '#F5B400',
  goldBg: '#FEF3C7',
  goldText: '#7A4F00',
  goldBorder: '#F5C842',
  goldBandBorder: '#F8E3A3',
  goldBandBg: '#FFFBEB',

  // 2.5 Alertes / réseau
  warnBg: '#FFF8E6',
  warnBorder: '#F5DFA0',
  warnText: '#5B4300',
  warnIcon: '#B07A00',
  net3gText: '#7A5200',
  net3gBar: '#D99A00',
  net3gBarOff: 'rgba(217,154,0,.3)',
  netNavyBar: '#FFD666',
  netNavyBarOff: 'rgba(255,214,102,.35)',
  net4gBg: '#ECFDF3',
  net4gBorder: '#BBF0CF',
  net4gText: '#166534',
  errorDark: '#FCA5A5',
  error: '#DC2626',
  errorBorderSoft: '#FBD0D0',

  // 2.6 Connexion (version claire, demandée en remplacement du thème sombre de la maquette)
  lgBg: '#FFFFFF',
  lgPanel: 'linear-gradient(160deg, #1F46C8 0%, #163BB0 45%, #0B1F5C 100%)',
  lgPanelText: 'rgba(255,255,255,.86)',
  lgPanelText2: 'rgba(255,255,255,.66)',
  lgPanelLine: 'rgba(255,255,255,.14)',
  lgField: '#F7F9FD',
  lgFieldBorder: '#D5DDEE',
  lgLine: '#E3E8F3',
  lgTitle: '#0B1533',
  lgText: '#1B2647',
  lgText2: '#3D4A6B',
  lgText3: '#5B6785',
  lgPlaceholder: '#7A86A8',
  lgDetectBg: '#DCFCE7',
  lgError: '#B91C1C',

  // Skeleton
  skelA: '#E9EEF7',

  // Page résultats & fiche syndicat (Resultats.html / FicheSyndicat.html)
  heroWash: '#EAF0FD',
  goldDeep: '#3D2A00',
  goldHalo: 'rgba(245,180,0,.18)',
  goldHaloM: 'rgba(245,180,0,.2)',
  funnel1: '#9DB2F0',
  funnel2: '#4F74E3',
  orangeTint: '#FFF1E6',
  orangeText: '#B45309',
  orangeDeep: '#92400E',
  depTrack: '#D1F5DE',
  segBg: '#E9EEF8',
  ficheTint: '#F4F7FE',
  ficheGoldTint: '#FFF7DC',
  errorDeep: '#991B1B',
  errorTint: '#FEF2F2',

  // Marques de partage
  whatsapp: '#25D366',
  facebook: '#1877F2',
} as const;

/** 2.2 Statuts d'élection */
export type ElectionStatus = 'live' | 'soon' | 'done';

export const STATUS = {
  live: { label: 'En cours', chipBg: '#ECFDF3', chipText: '#166534', chipBorder: '#BBF0CF', dot: '#16A34A', pulse: true, band: '#16A34A', ink: '#15803D', wash: '#ECFDF3' },
  soon: { label: 'À venir', chipBg: '#EFF6FF', chipText: '#1E40AF', chipBorder: '#BFDBFE', dot: '#3B82F6', pulse: false, band: '#3B82F6', ink: '#1D4ED8', wash: '#EFF6FF' },
  done: { label: 'Terminée', chipBg: '#FEF2F2', chipText: '#991B1B', chipBorder: '#FBD0D0', dot: '#DC2626', pulse: false, band: '#1F46C8', ink: '#1F46C8', wash: '#EEF2FF' },
} as const;

/** Variante « plus récente » (done) et « archivée » (hors sélection) du calendrier. */
export const STATUS_LATEST = { band: '#16A34A', ink: '#15803D', wash: '#E8FBEF' } as const;
export const STATUS_ARCHIVED = { band: '#64748B', ink: '#475569' } as const;

/** 2.3 Palette des syndicats, attribuée par rang (1-indexé), recyclée au-delà de 8. */
export const UNION_PALETTE = [
  { c: '#1F46C8', on: '#FFFFFF', text: '#1F46C8' },
  { c: '#F08A24', on: '#3A1D00', text: '#B45309' },
  { c: '#0D7A70', on: '#FFFFFF', text: '#0D7A70' },
  { c: '#9333EA', on: '#FFFFFF', text: '#7E22CE' },
  { c: '#BE185D', on: '#FFFFFF', text: '#BE185D' },
  { c: '#64748B', on: '#FFFFFF', text: '#475569' },
  { c: '#CA8A04', on: '#3A2A00', text: '#854D0E' },
  { c: '#0284C7', on: '#FFFFFF', text: '#0369A1' },
] as const;

export const rankColor = (rank: number) => UNION_PALETTE[(Math.max(rank, 1) - 1) % UNION_PALETTE.length];

/** 2.7 Typographie */
export const FONT_DISPLAY = "'Plus Jakarta Sans', Inter, sans-serif";
export const FONT_UI = 'Inter, system-ui, sans-serif';

/** Logos */
export const OHITU_LOGO = '/images/public/logos/ohitu.png';

/**
 * Logos des organisations (la table `enterprises` n'a pas de colonne logo).
 * Clé = nom d'organisation normalisé en majuscules. À remplacer par les fichiers officiels.
 */
export const ORG_LOGOS: Record<string, string> = {
  SEEG: '/images/public/logos/seeg.png',
};
