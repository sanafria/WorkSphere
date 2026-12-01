export const colors = {
  surface: '#fbf8f2',
  onSurface: '#252726',
  surfaceSecondary: '#ffffff',
  onSurfaceSecondary: '#252726',
  surfaceTertiary: '#f3ede2',
  onSurfaceTertiary: '#252726',
  surfaceInverse: '#252726',
  onSurfaceInverse: '#fbf8f2',
  brand: '#73000A',
  brandPrimary: '#73000A',
  onBrandPrimary: '#ffffff',
  brandSecondary: '#a5b496',
  onBrandSecondary: '#252726',
  brandTertiary: '#d1d7c9',
  onBrandTertiary: '#252726',
  success: '#a5b496',
  onSuccess: '#252726',
  warning: '#d98324',
  onWarning: '#ffffff',
  error: '#b22222',
  onError: '#ffffff',
  border: '#e2ded4',
  borderStrong: '#c3d0b8',
  divider: '#e2ded4',
  muted: '#646662',
  onBrand: '#ffffff',
  successText: '#3f5a2e',
  warningSoft: '#fbeedd',
  errorSoft: '#fbe9e7',
  brandSoft: '#f4e6e7',
  scrim: 'rgba(37,39,38,0.45)',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
export const fonts = { display: 'Lora', text: 'Manrope' };
export const type = { sm: 12, base: 14, lg: 16, xl: 20, xxl: 24 };

export const useTheme = () => ({ colors, spacing, radius, fonts, type });
