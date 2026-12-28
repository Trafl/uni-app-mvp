// Fonte única dos tokens de cor da spec de interface v1.0 (seção 3.1).
// tokens.css declara os mesmos valores; tokens.test.ts confere os dois.

export const TOKENS_COR = {
  'sol-500': '#F5A623',
  'sol-300': '#FFD27A',
  'sol-700': '#B8560F',
  'lua-500': '#8B6CFF',
  'lua-300': '#C4B5FF',
  'lua-800': '#2A1F55',
  'noite-950': '#0C0A1D',
  'noite-900': '#161233',
  'noite-800': '#211A46',
  texto: '#F4F0FF',
  'texto-suave': '#B7AED6',
  perigo: '#FF6B6B',
  vida: '#E5486B',
  'vida-claro': '#FF9FB3',
  pm: '#74A8FF',
  'pm-claro': '#9EC3FF',
} as const;

export type NomeToken = keyof typeof TOKENS_COR;

// Texto normal (WCAG AA, 4,5:1) sobre os fundos da aplicação.
export const PARES_TEXTO: ReadonlyArray<readonly [NomeToken, NomeToken]> = [
  ['texto', 'noite-950'], ['texto', 'noite-900'],
  ['texto-suave', 'noite-950'], ['texto-suave', 'noite-900'],
  ['sol-300', 'noite-950'], ['sol-300', 'noite-900'],
  ['sol-500', 'noite-950'], ['sol-500', 'noite-900'],
  ['lua-300', 'noite-950'], ['lua-300', 'noite-900'],
  ['perigo', 'noite-950'], ['perigo', 'noite-900'],
  ['vida-claro', 'noite-950'], ['vida-claro', 'noite-900'],
  ['pm-claro', 'noite-950'], ['pm-claro', 'noite-900'],
];

// Componentes e ícones (WCAG 3:1). Lua-500 não serve para texto normal.
export const PARES_COMPONENTE: ReadonlyArray<readonly [NomeToken, NomeToken]> = [
  ['lua-500', 'noite-950'], ['lua-500', 'noite-900'],
  ['vida', 'noite-950'], ['vida', 'noite-900'],
  ['pm', 'noite-950'], ['pm', 'noite-900'],
];
