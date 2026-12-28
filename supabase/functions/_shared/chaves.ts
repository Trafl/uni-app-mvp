// As chaves do projeto dentro das funções. O Supabase vai aposentar as antigas
// (anon e service_role) no começo de 2027. As novas chegam num JSON por nome,
// {"default":"sb_..."}; sem elas, vale a antiga. Sem Deno aqui, para o teste ler.

/** A chave `default`; sem ela, a primeira com outro nome; sem nenhuma nova, a antiga. */
export function escolherChave(novas: string | undefined, antiga: string | undefined): string {
  let porNome: unknown = null;
  try {
    porNome = JSON.parse(novas ?? 'null');
  } catch {
    // Formato inesperado: vale a antiga.
  }
  if (porNome && typeof porNome === 'object') {
    const chaves = porNome as Record<string, unknown>;
    const nova = [chaves.default, ...Object.values(chaves)].find((valor) => typeof valor === 'string' && valor);
    if (typeof nova === 'string') return nova;
  }
  return antiga ?? '';
}

type LerVariavel = (nome: string) => string | undefined;

/** Vai com o login de quem chamou: quem limita é o RLS. */
export const chavePublica = (ler: LerVariavel) =>
  escolherChave(ler('SUPABASE_PUBLISHABLE_KEYS'), ler('SUPABASE_ANON_KEY'));

/** Passa por cima do RLS. Nunca sai do servidor. */
export const chaveSecreta = (ler: LerVariavel) =>
  escolherChave(ler('SUPABASE_SECRET_KEYS'), ler('SUPABASE_SERVICE_ROLE_KEY'));
