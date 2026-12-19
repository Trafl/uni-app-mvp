import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Config local do Supabase e login por senha para os E2E (F2.19/F2R.12).
// A tela só oferece Google; a sessão é obtida no GoTrue e injetada no
// localStorage do supabase-js. Requer o usuário de teste com senha em
// auth.users (criado via /auth/v1/signup local; a senha nunca é versionada).

export function envLocal(nome: string): string | undefined {
  if (process.env[nome]) return process.env[nome];
  try {
    const linha = readFileSync(join(process.cwd(), '.env.local'), 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${nome}=`));
    return linha?.slice(nome.length + 1).trim();
  } catch {
    return undefined;
  }
}

export const SUPABASE_URL = envLocal('VITE_SUPABASE_URL');
export const CHAVE_PUBLICA = envLocal('VITE_SUPABASE_PUBLISHABLE_KEY');
// Senha local dos usuários de teste (padrão; troque por UNI_E2E_SENHA no .env.local).
export const SENHA_E2E = envLocal('UNI_E2E_SENHA') ?? 'uni-e2e-local';

export function chaveSessao(): string {
  // Mesma chave que o supabase-js usa por padrão para esta URL.
  return `sb-${new URL(SUPABASE_URL!).hostname.split('.')[0]}-auth-token`;
}

export async function sessaoLocal(email: string): Promise<Record<string, unknown>> {
  const resposta = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: SENHA_E2E }),
  });
  if (!resposta.ok) {
    throw new Error(`Login de teste falhou para ${email} (${resposta.status}).`);
  }
  return resposta.json() as Promise<Record<string, unknown>>;
}

export function headersRest(token: string): Record<string, string> {
  return {
    apikey: CHAVE_PUBLICA!,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Devolve o PC ativo do dono (e-mail) ou cria um com o nome dado, usando o
 * próprio token do dono (política: PC próprio ativo). Há no máximo um PC ativo
 * por dono (índice pc_ativo_unico), então reaproveitar evita colisões.
 */
export async function garantirPcAtivo(email: string, nome: string): Promise<string> {
  const token = String((await sessaoLocal(email)).access_token);
  const existentes = (await (
    await fetch(
      `${SUPABASE_URL}/rest/v1/personagens?dono_email=eq.${encodeURIComponent(email)}&tipo=eq.PC&ativo=eq.true&select=id&limit=1`,
      { headers: headersRest(token) },
    )
  ).json()) as { id: string }[];
  if (existentes[0]) return existentes[0].id;

  const criacao = await fetch(`${SUPABASE_URL}/rest/v1/personagens`, {
    method: 'POST',
    headers: { ...headersRest(token), Prefer: 'return=representation' },
    body: JSON.stringify({ tipo: 'PC', nome, dono_email: email, ativo: true }),
  });
  const corpo = await criacao.text();
  if (!criacao.ok) throw new Error(`Não foi possível criar PC ativo para ${email}: ${corpo}`);
  const [criado] = JSON.parse(corpo) as { id: string }[];
  return criado.id;
}
