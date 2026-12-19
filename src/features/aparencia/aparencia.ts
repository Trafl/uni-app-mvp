import { supabase } from '../../shared/supabase';

// Aparência por usuário (UI.9, spec de interface 3.2 e 3.4): era visual e modo
// sóbrio, guardados em preferencias_usuario. A era vira o atributo data-era do
// <html> e o modo sóbrio vira data-sobrio="true"; tokens.css troca os slots de
// ornamento por esses atributos, sem tocar nos componentes.

export const ERAS = ['medieval', 'cosmico'] as const;
export type Era = (typeof ERAS)[number];

export const ROTULO_ERA: Record<Era, string> = {
  medieval: 'Medieval',
  cosmico: 'Cósmica',
};

export type Aparencia = { era: Era; modoSobrio: boolean };

export const APARENCIA_PADRAO: Aparencia = { era: 'medieval', modoSobrio: false };

// Cópia local, para aplicar a aparência antes do login e sem piscar ao abrir.
const CHAVE_LOCAL = 'unipolaris:aparencia';

export function normalizarAparencia(bruto: unknown): Aparencia {
  if (!bruto || typeof bruto !== 'object') return APARENCIA_PADRAO;
  const dados = bruto as Record<string, unknown>;
  const era = ERAS.includes(dados.era as Era) ? (dados.era as Era) : APARENCIA_PADRAO.era;
  const sobrio = dados.modoSobrio ?? dados.modo_sobrio;
  return { era, modoSobrio: sobrio === true };
}

export function aplicarAparencia(aparencia: Aparencia, raiz: HTMLElement = document.documentElement): void {
  raiz.dataset.era = aparencia.era;
  if (aparencia.modoSobrio) raiz.dataset.sobrio = 'true';
  else delete raiz.dataset.sobrio;
  try {
    window.localStorage.setItem(CHAVE_LOCAL, JSON.stringify(aparencia));
  } catch {
    // Sem armazenamento local (modo privado): a aparência vale só nesta sessão.
  }
}

export function lerAparenciaLocal(): Aparencia {
  try {
    const texto = window.localStorage.getItem(CHAVE_LOCAL);
    return normalizarAparencia(texto ? JSON.parse(texto) : null);
  } catch {
    return APARENCIA_PADRAO;
  }
}

export async function buscarAparencia(email: string): Promise<Aparencia> {
  const { data, error } = await supabase
    .from('preferencias_usuario')
    .select('era, modo_sobrio')
    .eq('email', email)
    .maybeSingle();
  if (error) throw error;
  return normalizarAparencia(data);
}

// Upsert: a linha de preferências pode ainda não existir. Só as colunas de
// aparência vão no envio; as outras preferências ficam como estão.
export async function salvarAparencia(email: string, aparencia: Aparencia): Promise<void> {
  const { error } = await supabase
    .from('preferencias_usuario')
    .upsert(
      { email, era: aparencia.era, modo_sobrio: aparencia.modoSobrio },
      { onConflict: 'email' },
    );
  if (error) throw error;
}
