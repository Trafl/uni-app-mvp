// O que foi digitado e ainda não foi salvo nas maestrias e perícias (spec 5.9).
// Guarda só os campos mudados, por linha: o resto da linha continua vindo do
// banco. Fica também no armazenamento da aba do navegador, para
// resistir à troca de sub-aba e ao recarregar; sai ao fechar o app ou a conta.

export type Mudancas<R> = Record<string, Partial<R>>;

const PREFIXO = 'unipolaris:rascunhos:';

export function chaveRascunhos(lista: 'maestrias' | 'pericias', personagemId: string): string {
  return `${PREFIXO}${lista}:${personagemId}`;
}

/** Junta a mudança e tira o que voltou a ser igual ao salvo. */
export function juntarMudanca<R extends object>(
  todas: Mudancas<R>,
  id: string,
  salvo: R,
  mudanca: Partial<R>,
): Mudancas<R> {
  const { [id]: anterior, ...outras } = todas;
  const campos = Object.entries({ ...anterior, ...mudanca }).filter(
    ([campo, valor]) => salvo[campo as keyof R] !== valor,
  );
  if (campos.length === 0) return outras;
  return { ...outras, [id]: Object.fromEntries(campos) as Partial<R> };
}

/** Depois de salvar: sai o que foi gravado e fica o que se digitou enquanto gravava. */
export function tirarGravado<R extends object>(todas: Mudancas<R>, id: string, gravado: R): Mudancas<R> {
  return id in todas ? juntarMudanca(todas, id, gravado, {}) : todas;
}

export function semMudancas<R>(todas: Mudancas<R>, id: string): Mudancas<R> {
  const { [id]: _fora, ...outras } = todas;
  return outras;
}

export function lerRascunhos<R>(chave: string): Mudancas<R> {
  try {
    const valor: unknown = JSON.parse(window.sessionStorage.getItem(chave) ?? '{}');
    return valor && typeof valor === 'object' ? (valor as Mudancas<R>) : {};
  } catch {
    return {};
  }
}

export function guardarRascunhos<R>(chave: string, mudancas: Mudancas<R>): void {
  try {
    if (Object.keys(mudancas).length === 0) window.sessionStorage.removeItem(chave);
    else window.sessionStorage.setItem(chave, JSON.stringify(mudancas));
  } catch {
    // Sem armazenamento, o texto continua na memória enquanto a sub-aba está aberta.
  }
}

/** Ao sair da conta: o texto não fica para quem entrar depois. */
export function limparRascunhos(): void {
  try {
    for (const chave of Object.keys(window.sessionStorage)) {
      if (chave.startsWith(PREFIXO)) window.sessionStorage.removeItem(chave);
    }
  } catch {
    // Sem armazenamento, não há o que limpar.
  }
}
