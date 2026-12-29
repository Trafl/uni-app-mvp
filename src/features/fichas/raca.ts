// Raça da ficha (F17.4): texto livre em ficha_sistema.raca, até 40 letras.
// Nulo = sem raça.

export const LIMITE_RACA = 40;

// Espaços repetidos viram um só; texto em branco é "sem raça".
export function normalizarRaca(texto: string): string | null {
  return texto.replace(/\s+/g, ' ').trim() || null;
}

// "Raça", "raca", "RAÇA:" e "Raças": as mesmas grafias que a migração
// 20270102000000_raca_ficha.sql reconhece no cabeçalho livre.
function ehChaveRaca(chave: string): boolean {
  const letras = chave.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase();
  return letras === 'raca' || letras === 'racas';
}

// O campo "Raça" do cabeçalho livre ficou guardado depois da cópia. Nas
// leituras ele some quando a ficha já mostra a raça no campo próprio. O texto
// acima do limite, que não foi copiado, continua aparecendo inteiro.
export function semRacaRepetida<T extends { chave: string; valor: string | null }>(
  cabecalho: T[],
  raca: string | null | undefined,
): T[] {
  if (!raca) return cabecalho;
  return cabecalho.filter(
    ({ chave, valor }) =>
      !ehChaveRaca(chave) || [...(normalizarRaca(valor ?? '') ?? '')].length > LIMITE_RACA,
  );
}
