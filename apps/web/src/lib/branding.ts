export const FALLBACK_PORTAL_NAME = 'Liseth Valladares';
export const FALLBACK_PORTAL_SLOGAN = 'Asesoría inmobiliaria en San Cristóbal, Táchira y Venezuela';
export const FALLBACK_PORTAL_LEGAL = 'Liseth Valladares · Asesora Inmobiliaria · San Cristóbal, Táchira, Venezuela';
export const FALLBACK_ABOUT_TEXT =
  'Asesoría inmobiliaria en San Cristóbal, Táchira y Venezuela. Compra, venta y alquiler de quintas, apartamentos, townhouses y locales con atención directa.';

export const COLOR_PRESETS = [
  { id: 'c21', label: 'Dorado y negro (Century 21)', primary: '#BEAF87', secondary: '#121212' },
  { id: 'oro', label: 'Dorado oscuro', primary: '#746649', secondary: '#121212' },
  { id: 'fucsia', label: 'Fucsia y morado', primary: '#E11D8A', secondary: '#6D28D9' },
  { id: 'verde', label: 'Verde', primary: '#1f6f5c', secondary: '#16543f' },
] as const;

export const DEFAULT_PRIMARY_COLOR = COLOR_PRESETS[0].primary;
export const DEFAULT_SECONDARY_COLOR = COLOR_PRESETS[0].secondary;
