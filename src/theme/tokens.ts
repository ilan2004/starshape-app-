/**
 * Starshape UI tokens
 * Single source of truth for colors, typography, spacing, radii, shadows, and gradients.
 *
 * Notes:
 * - Keep existing token names stable where possible to avoid large refactors.
 * - Add new tokens as the design evolves.
 */
/**
 * Color palette
 */
export const Colors = {
  // Brand / primary - Orange gradient theme
  primaryPurple: '#FF7A59', // coral orange
  primaryBlue: '#FF6B4A', // deep coral accent
  primaryPink: '#FFB84D', // warm orange

  // App backgrounds (light theme with gradient inspiration)
  background: '#FAFAFA', // clean white
  cardBackground: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#FEFEFE',

  // Text
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',

  // Status
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',

  // Borders / dividers
  border: '#E6E8F0',
  borderFocus: '#FDBA74',
  divider: 'rgba(17, 24, 39, 0.08)',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.5)',

  // Gradients (from provided image - orange to pink)
  gradientStart: '#FBBF24', // warm yellow/orange
  gradientMid: '#FB923C', // soft orange
  gradientEnd: '#FB7185', // coral pink

  // Header gradient (enhanced orange tones from image)
  headerGlowStart: 'rgba(255, 184, 77, 0.9)', // bright warm orange
  headerGlowMid: 'rgba(255, 122, 89, 0.7)', // coral orange
  headerGlowEnd: 'rgba(255, 107, 74, 0.5)', // deep coral

  /**
   * Light theme palette
   * Used on the main in-app experience (dashboard, time, rulebook, tabs).
   * Clean, modern aesthetic with white and soft gradients.
   */
  spaceBackground: '#FFFFFF', // clean white
  spaceBackgroundAlt: '#FAFAFA', // soft off-white
  paper: '#FDFBF7', // warm paper text for rulebook
  spaceCard: 'rgba(255, 255, 255, 0.98)', // white card with transparency
  spaceCardSoft: 'rgba(255, 255, 255, 0.92)',
  spaceBorder: 'rgba(229, 231, 235, 0.6)',

  spaceTextBright: '#1F2937',
  spaceTextMuted: '#6B7280',

  spaceOrbitRing: 'rgba(255, 122, 89, 0.2)',
  spaceOrbitDot: '#FBBF24',

  spaceAccentPurple: '#FF7A59',
  spaceAccentPink: '#EC4899',
  spaceAccentOrange: '#FB923C',
} as const;

/**
 * Typography scale
 */
export const Typography = {
  // Font sizes
  fontSize: {
    caption: 12,
    body: 14,
    small: 16,
    medium: 20,
    large: 24,

    // New tokens (non-breaking additions)
    headingXL: 32,
    headingL: 28,
    headingM: 18,
  },

  // Font weights
  fontWeight: {
    regular: '400' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },

  // Line heights (multipliers)
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },

  // Font families
  fontFamily: {
    serif: 'Lora_400Regular',
    serifItalic: 'Lora_400Regular_Italic',
    serifBold: 'Lora_600SemiBold',
  },
};

/**
 * Spacing system (based on 4px unit)
 */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Border radius values
 */
export const BorderRadius = {
  small: 10,
  medium: 14,
  large: 18,
  pill: 999,
  round: 9999,
} as const;

/**
 * Shadow definitions (soft, light theme)
 */
export const Shadows = {
  card: {
    shadowColor: '#FF7A59',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  button: {
    shadowColor: '#FF7A59',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  floatingBar: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;

/**
 * Animation timing
 */
export const Animation = {
  fast: 200,
  normal: 300,
  slow: 500,
} as const;

/**
 * Gradient definitions
 */
export const Gradients = {
  primary: {
    // Orange gradient for buttons (from image)
    colors: ['#FFB84D', '#FF7A59'] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  headerGlow: {
    // Enhanced orange gradient for headers (from image)
    colors: ['rgba(255, 184, 77, 0.9)', 'rgba(255, 122, 89, 0.7)', 'rgba(255, 107, 74, 0.5)'] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  background: {
    // Soft gradient background matching the image
    colors: ['#FEF3C7', '#FED7AA', '#FECACA'] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  /**
   * Header gradient for main screens.
   * Enhanced orange gradient that provides visual interest.
   */
  spaceHeader: {
    // Enhanced orange gradient for headers
    colors: [
      'rgba(255, 184, 77, 0.9)',
      'rgba(255, 122, 89, 0.7)',
      'rgba(255, 107, 74, 0.5)',
    ] as const,
    start: { x: 0.1, y: 0 },
    end: { x: 0.9, y: 1 },
  },
  spacePlanet: {
    colors: ['#FDBA74', '#FB7185'] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  /**
   * Subtle top light gradient - soft orange glow from the top
   * that fades into the background
   */
  topLightGlow: {
    colors: [
      'rgba(255, 184, 77, 0.25)', // subtle orange at top
      'rgba(255, 122, 89, 0.15)', // mid fade
      'rgba(255, 255, 255, 0)', // fully transparent
    ] as const,
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
  },
  /**
   * Intensified top light glow - more vibrant orange
   */
  topLightGlowIntense: {
    colors: [
      'rgba(255, 184, 77, 0.35)', // slightly softer orange at top
      'rgba(255, 122, 89, 0.20)', // slightly softer mid fade
      'rgba(255, 255, 255, 0)', // fully transparent
    ] as const,
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
  },
  /**
   * Center ambient glow - subtle wash in the middle of the screen
   */
  centerAmbientGlow: {
    colors: [
      'rgba(255, 255, 255, 0)', // transparent top
      'rgba(255, 122, 89, 0.12)', // subtle orange middle
      'rgba(255, 255, 255, 0)', // transparent bottom
    ] as const,
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
  },
  /**
   * Working state circle gradient (reference: Orbit celestial body).
   * Vibrant orange at top, hot pink in the middle, magenta at bottom.
   */
  workingState: {
    colors: ['#FF9F43', '#FB7185', '#D946EF'] as const,
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
  },
  /**
   * Orange gradient for buttons and interactive elements.
   */
  orangeButton: {
    colors: ['#FFB84D', '#FF7A59'] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  /**
   * Orange glow for cards (core projects, stats, add rule, etc.).
   * Use for card background and border styling.
   */
  orangeGlowCard: {
    colors: [
      'rgba(255, 122, 89, 0.15)',
      'rgba(255, 184, 77, 0.08)',
    ] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
} as const;

