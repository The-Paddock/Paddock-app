export const Colors = {
  background: '#0A0A0A',
  surface: '#141414',
  border: '#2A2A2A',
  primary: '#FFFFFF',
  secondary: '#888888',
  gold: '#D4AF37',
  goldHover: '#F0C940',
  error: '#E53935',
  success: '#43A047',
  overlay: 'rgba(0,0,0,0.7)',
} as const;

export const Typography = {
  display: {
    fontFamily: 'BarlowCondensed_700Bold',
    letterSpacing: 2,
  },
  h1: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 36,
    letterSpacing: 1.5,
    color: Colors.primary,
  },
  h2: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 28,
    letterSpacing: 1,
    color: Colors.primary,
  },
  h3: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 20,
    color: Colors.primary,
  },
  body: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Colors.primary,
  },
  bodySmall: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.secondary,
  },
  label: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
    color: Colors.secondary,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const BorderRadius = {
  sm: 8,
  md: 16,
  lg: 24,
  full: 999,
} as const;
