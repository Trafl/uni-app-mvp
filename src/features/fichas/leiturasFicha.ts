// Leituras compartilhadas da ficha (desempenho, UI.10).
//
// O cabeçalho e os painéis do Resumo montam juntos e cada um lê as mesmas
// tabelas (ficha_sistema, bonus_ficha, atributos e maestrias). Quem pede a
// mesma leitura enquanto ela está em andamento recebe a mesma promessa: uma
// requisição em vez de quatro ou cinco.
//
// Não é cache: a entrada sai assim que a resposta chega, então quem recarrega
// depois de salvar sempre busca de novo. Toda gravação nessas tabelas chama
// descartarLeiturasFicha(), para que uma leitura começada antes da gravação
// não seja reaproveitada por quem pede depois dela.

const emAndamento = new Map<string, Promise<unknown>>();

export function compartilharLeitura<T>(chave: string, buscar: () => Promise<T>): Promise<T> {
  const atual = emAndamento.get(chave);
  if (atual) return atual as Promise<T>;
  const promessa = buscar().finally(() => {
    if (emAndamento.get(chave) === promessa) emAndamento.delete(chave);
  });
  emAndamento.set(chave, promessa);
  return promessa;
}

export function descartarLeiturasFicha(): void {
  emAndamento.clear();
}
