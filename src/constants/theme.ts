/**
 * Backwards-compatible theme exports.
 *
 * The source of truth for UI tokens is `src/theme/tokens.ts`.
 * This file exists to avoid large refactors (many imports reference `@/constants/theme`).
 */
export { Colors, Typography, Spacing, BorderRadius, Shadows, Animation, Gradients } from '../theme';
