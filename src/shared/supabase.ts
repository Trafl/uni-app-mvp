import { createClient } from '@supabase/supabase-js';
import type { Database } from '../tipos/database';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Sem as variáveis, o app mostra uma mensagem de configuração (ver App.tsx).
export const configuracaoSupabaseOk = Boolean(url && chave);

// Só a publishable key vai no navegador. A secret key nunca entra aqui.
export const supabase = createClient<Database>(url ?? 'http://localhost', chave ?? 'chave-ausente', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
