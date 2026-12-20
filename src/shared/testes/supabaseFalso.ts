// Cliente Supabase falso para testes unitários (F12.1). Cada `from(tabela)`
// devolve uma consulta encadeável que registra os métodos chamados e, ao ser
// aguardada, resolve com a próxima resposta configurada para a tabela. `rpc`
// registra o nome e os parâmetros. Sem resposta configurada: { data: null, error: null }.

export type Chamada = { metodo: string; args: unknown[] };
export type Consulta = { tabela: string; chamadas: Chamada[] };
export type ChamadaRpc = { nome: string; args: unknown };
export type Resposta = { data?: unknown; error?: unknown };

export function criarSupabaseFalso() {
  const consultas: Consulta[] = [];
  const rpcs: ChamadaRpc[] = [];
  const respostas = new Map<string, Resposta[]>();
  const respostasRpc = new Map<string, Resposta[]>();

  function proxima(mapa: Map<string, Resposta[]>, chave: string): Resposta {
    const fila = mapa.get(chave);
    const resposta = fila?.shift() ?? {};
    return { data: resposta.data ?? null, error: resposta.error ?? null };
  }

  function from(tabela: string) {
    const consulta: Consulta = { tabela, chamadas: [] };
    consultas.push(consulta);
    const resultado = proxima(respostas, tabela);
    const encadeavel: unknown = new Proxy(
      {},
      {
        get(_alvo, propriedade) {
          if (propriedade === 'then') {
            return (ok: (v: Resposta) => unknown, falha: (e: unknown) => unknown) =>
              Promise.resolve(resultado).then(ok, falha);
          }
          return (...args: unknown[]) => {
            consulta.chamadas.push({ metodo: String(propriedade), args });
            return encadeavel;
          };
        },
      },
    );
    return encadeavel;
  }

  function rpc(nome: string, args?: unknown) {
    rpcs.push({ nome, args });
    return Promise.resolve(proxima(respostasRpc, nome));
  }

  return {
    cliente: { from, rpc },
    consultas,
    rpcs,
    /** Enfileira respostas para as próximas consultas a `tabela`. */
    responder(tabela: string, ...lista: Resposta[]) {
      respostas.set(tabela, [...(respostas.get(tabela) ?? []), ...lista]);
    },
    /** Enfileira respostas para as próximas chamadas da RPC `nome`. */
    responderRpc(nome: string, ...lista: Resposta[]) {
      respostasRpc.set(nome, [...(respostasRpc.get(nome) ?? []), ...lista]);
    },
    /** Métodos chamados numa consulta, como [método, ...args]. */
    passos(consulta: Consulta) {
      return consulta.chamadas.map((c) => [c.metodo, ...c.args]);
    },
  };
}

export type SupabaseFalso = ReturnType<typeof criarSupabaseFalso>;
