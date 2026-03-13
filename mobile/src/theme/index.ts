// CampusAI Design System
export const Colors = {
  // Backgrounds
  bg: '#0f0f18',
  bgCard: '#16161f',
  bgCard2: '#1e1e2b',
  bgInput: '#1a1a26',

  // Borders
  border: '#252535',
  borderLight: '#2e2e42',

  // Brand
  accent: '#7c5cfc',
  accentLight: '#7c5cfc25',
  accentBorder: '#7c5cfc45',
  accent2: '#22d3ee',
  accent2Light: '#22d3ee20',
  accent3: '#f97316',

  // Status
  success: '#22c55e',
  successLight: '#22c55e20',
  warning: '#fbbf24',
  warningLight: '#fbbf2420',
  danger: '#f43f5e',
  dangerLight: '#f43f5e20',
  info: '#3b82f6',
  infoLight: '#3b82f620',
  pink: '#e879f9',
  pinkLight: '#e879f920',

  // Text
  textPrimary: '#f4f4ff',
  textSecondary: '#9999b0',
  textMuted: '#6b6b85',
  textAccent: '#a78bfa',

  // Subject palette
  subjectColors: [
    '#7c5cfc', '#22d3ee', '#22c55e', '#f97316',
    '#f43f5e', '#e879f9', '#fbbf24', '#3b82f6',
  ],
} as const;

export const Fonts = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const FILE_TYPE_META: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  notes:          { label: 'Notes',         color: '#67e8f9', bg: '#22d3ee20', icon: 'document-text-outline' },
  assignment:     { label: 'Assignment',    color: '#a78bfa', bg: '#7c5cfc20', icon: 'clipboard-outline' },
  lab:            { label: 'Lab',           color: '#4ade80', bg: '#22c55e20', icon: 'flask-outline' },
  question_paper: { label: 'Question Paper',color: '#fb923c', bg: '#f9731620', icon: 'help-circle-outline' },
  notice:         { label: 'Notice',        color: '#fbbf24', bg: '#fbbf2420', icon: 'megaphone-outline' },
  other:          { label: 'Other',         color: '#9999b0', bg: '#ffffff15', icon: 'document-outline' },
};
