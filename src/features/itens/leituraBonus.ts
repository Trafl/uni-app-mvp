import type { AlvoEfeito, TipoEfeito } from '../fichas/regras/efeitos';

// Leitura do texto livre do bônus do equipamento (F15.4): sugere efeitos a
// partir de textos como "+300 CON, +10% de HP, +2% redução física". O mestre
// confirma cada sugestão; o texto nunca é apagado, e o que não for lido fica
// listado para ele decidir à mão.

export type EfeitoSugerido = { alvo: AlvoEfeito; tipo: TipoEfeito; valor: number };

export type LeituraBonus = {
  efeitos: EfeitoSugerido[];
  naoLidos: string[];
};

// Sem acento e em minúsculas, para comparar nomes.
function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Nomes aceitos para cada alvo (já normalizados). "Defesa" sozinha vale para os
// dois: entra na redução física e na mágica (spec 5.11).
const NOMES_ALVO: readonly [AlvoEfeito, readonly string[]][] = [
  ['FOR', ['for', 'forca']],
  ['CON', ['con', 'constituicao']],
  ['DES', ['des', 'destreza']],
  ['AGI', ['agi', 'agilidade']],
  ['INT', ['int', 'inteligencia']],
  ['VON', ['von', 'vontade']],
  ['PER', ['per', 'percepcao']],
  ['CAR', ['car', 'carisma']],
  ['hp', ['hp', 'hp maximo', 'vida', 'pv', 'pontos de vida']],
  ['estamina', ['estamina', 'stamina', 'estamina maxima']],
  ['pm', ['pm', 'pm maximo', 'mana', 'pontos de mana']],
  ['carga', ['carga', 'carga maxima']],
  ['velocidade', ['velocidade', 'vel', 'm/s', 'm/s de velocidade']],
  ['reducao_fisica', ['reducao fisica', 'reducao de dano fisico', 'defesa fisica', 'rf']],
  ['reducao_magica', ['reducao magica', 'reducao de dano magico', 'defesa magica', 'rm']],
  ['acoes_rapidas', ['acoes rapidas', 'acao rapida']],
  ['acoes_turno', ['acoes por turno', 'acao por turno', 'acoes no turno']],
  ['dano', ['dano', 'de dano']],
];

const MAPA_ALVO = new Map<string, AlvoEfeito>(
  NOMES_ALVO.flatMap(([alvo, nomes]) => nomes.map((nome) => [nome, alvo] as const)),
);

// Nas reduções o valor já é em pontos percentuais: "+2%" é fixo 2.
const ALVOS_EM_PORCENTO = new Set<AlvoEfeito>(['reducao_fisica', 'reducao_magica']);

const NUMERO = /^([+\-\u2212])?\s*(\d+(?:[.,]\d+)?)\s*(%?)\s*(.*)$/;

function lerPedaco(pedaco: string): EfeitoSugerido[] {
  const casou = NUMERO.exec(pedaco.trim());
  if (!casou) return [];
  const [, sinal, numero, porcento, resto] = casou;
  const nome = normalizar(resto).replace(/^de /, '').replace(/[.!]$/, '');
  const alvo = MAPA_ALVO.get(nome) ?? MAPA_ALVO.get(`de ${nome}`);
  const alvos = nome === 'defesa' ? [...ALVOS_EM_PORCENTO] : alvo ? [alvo] : [];
  const valor = Number.parseFloat(numero.replace(',', '.')) * (sinal === '-' || sinal === '\u2212' ? -1 : 1);
  if (!Number.isFinite(valor) || valor === 0) return [];
  return alvos.map((a) => ({ alvo: a, tipo: porcento && !ALVOS_EM_PORCENTO.has(a) ? 'percentual' : 'fixo', valor }));
}

export function lerBonus(texto: string | null | undefined): LeituraBonus {
  const efeitos: EfeitoSugerido[] = [];
  const naoLidos: string[] = [];
  const pedacos = (texto ?? '')
    .split(/,(?!\d)|[;\n]| e (?=[+\-\u2212]?\s*\d)/)
    .map((p) => p.trim())
    .filter((p) => p !== '');
  for (const pedaco of pedacos) {
    const lidos = lerPedaco(pedaco);
    if (lidos.length > 0) efeitos.push(...lidos);
    else naoLidos.push(pedaco);
  }
  return { efeitos, naoLidos };
}

// A sugestão já existe entre os efeitos do item?
export function jaTemEfeito(
  efeitos: readonly { alvo: AlvoEfeito; tipo: TipoEfeito; valor: number }[],
  sugerido: EfeitoSugerido,
): boolean {
  return efeitos.some((e) => e.alvo === sugerido.alvo && e.tipo === sugerido.tipo && e.valor === sugerido.valor);
}
