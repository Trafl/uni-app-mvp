export type MidiaIdentificada = {
  id: string;
  largura: number;
  altura: number;
  caminho_miniatura?: string | null;
  enviado_por?: string | null;
};

export type TentativaCriacaoMidia =
  | { tipo: 'criada'; midia: MidiaIdentificada }
  | { tipo: 'duplicada' };

export async function criarOuReutilizarMidia(
  buscar: () => Promise<MidiaIdentificada | null>,
  criar: () => Promise<TentativaCriacaoMidia>,
): Promise<{ midia: MidiaIdentificada; reutilizada: boolean }> {
  const existente = await buscar();
  if (existente) return { midia: existente, reutilizada: true };

  const tentativa = await criar();
  if (tentativa.tipo === 'criada') {
    return { midia: tentativa.midia, reutilizada: false };
  }

  const concorrente = await buscar();
  if (concorrente) return { midia: concorrente, reutilizada: true };

  throw new Error('O hash já existe, mas a mídia não foi encontrada.');
}
