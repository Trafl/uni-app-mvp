import type { BrowserContext } from '@playwright/test';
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

  const criacao = await fetch(`${SUPABASE_URL}/rest/v1/personagens?select=id,nome`, {
    method: 'POST',
    headers: { ...headersRest(token), Prefer: 'return=representation' },
    body: JSON.stringify({ tipo: 'PC', nome, dono_email: email, ativo: true }),
  });
  const corpo = await criacao.text();
  if (!criacao.ok) throw new Error(`Não foi possível criar PC ativo para ${email}: ${corpo}`);
  const [criado] = JSON.parse(corpo) as { id: string }[];
  return criado.id;
}

/**
 * Apaga personagens de teste pelo filtro do PostgREST (ex.: "nome=like.E2E*").
 * PC só se apaga depois de arquivado (F17.1), e com itens o banco recusa:
 * apague os itens antes. Precisa do token do mestre.
 */
export async function apagarPersonagens(filtro: string, headers: Record<string, string>): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/personagens?${filtro}&tipo=eq.PC&ativo=eq.true`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ ativo: false }),
  });
  await fetch(`${SUPABASE_URL}/rest/v1/personagens?${filtro}`, { method: 'DELETE', headers });
}

// PNG 1×1 usado como imagem e miniatura nos uploads de teste.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/**
 * Envia uma imagem pela Edge Function validar-upload-imagem (único caminho de
 * upload) e devolve o id da mídia. No Supabase local, o isolate da função às
 * vezes trava ao subir e só cai no limite do runtime; sem prazo o teste
 * ficaria parado até o timeout, sem mensagem. Cada tentativa tem 20 s e há
 * uma nova tentativa antes de falhar.
 */
export async function enviarImagemTeste(token: string, nome: string, arquivo: string): Promise<string> {
  const tentativas = 2;
  let ultimoErro = '';
  for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
    const formulario = new FormData();
    formulario.append('file', new Blob([PNG_1X1], { type: 'image/png' }), `${arquivo}.png`);
    formulario.append('thumbnail', new Blob([PNG_1X1], { type: 'image/png' }), `${arquivo}-mini.png`);
    formulario.append('nome', nome);
    formulario.append('etiquetas', JSON.stringify(['e2e']));
    formulario.append('tipo', 'ilustracao');
    try {
      const envio = await fetch(`${SUPABASE_URL}/functions/v1/validar-upload-imagem`, {
        method: 'POST',
        headers: { apikey: CHAVE_PUBLICA!, Authorization: `Bearer ${token}` },
        body: formulario,
        signal: AbortSignal.timeout(20_000),
      });
      const corpo = await envio.text();
      if (envio.ok) return (JSON.parse(corpo) as { id: string }).id;
      ultimoErro = `${envio.status} ${corpo}`;
      // Erro de validação não melhora com nova tentativa.
      if (envio.status < 500) break;
    } catch (erro) {
      ultimoErro = erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro);
    }
  }
  throw new Error(`validar-upload-imagem falhou (${ultimoErro}).`);
}

/**
 * Garante uma conta de teste com a senha local em auth.users (F12.3). No
 * Supabase local o cadastro por e-mail confirma sozinho; conta já existente
 * devolve erro, que é ignorado. O e-mail precisa estar em
 * usuarios_autorizados: a trigger de auth.users recusa os demais (F1.1).
 */
export async function garantirUsuarioTeste(email: string): Promise<void> {
  const resposta = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: SENHA_E2E }),
  });
  if (!resposta.ok && resposta.status !== 422 && resposta.status !== 400) {
    throw new Error(`Cadastro de teste falhou para ${email} (${resposta.status}).`);
  }
}

/**
 * O servidor guarda as mensagens do chat por 12 horas (F21.2): sem isto, o que uma rodada
 * anterior deixou aparece junto com as desta. As mensagens ao vivo não mudam.
 */
export async function semMensagensGuardadas(contexto: BrowserContext): Promise<void> {
  await contexto.route('**/rest/v1/mensagens_chat?*', (rota) =>
    rota.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: [] }),
  );
}
