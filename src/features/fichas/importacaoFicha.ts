import { supabase } from '../../shared/supabase';
import type { Json } from '../../tipos/database';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from './atributos';
import { LIMITE_RACA, normalizarRaca } from './raca';

// Importação de ficha por JSON (sempre cria ficha nova). O mestre importa PC
// (atrelado ao e-mail de um jogador) ou NPC; o jogador sem PC ativo importa
// só o próprio PC.
// O formato é o "unipolaris-ficha" versão 1, descrito no playbook
// public/playbook-importacao-ficha.md. Este módulo confere o JSON antes de
// enviar, para mostrar todos os problemas de uma vez, em português. O banco
// (importar_ficha) confere de novo e desfaz tudo se algo falhar.

export const FORMATO_FICHA = 'unipolaris-ficha';
export const VERSAO_FORMATO = 1;

export const DADOS = ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100'] as const;
export const CAMPOS_BONUS_IMPORTACAO = [
  'hp',
  'estamina',
  'pm',
  'carga',
  'velocidade',
  'reducao_fisica',
  'reducao_magica',
  'acoes_rapidas',
  'acoes_turno',
] as const;
// Alvos dos efeitos de equipamento (F15.4): atributos, passivos e dano.
export const ALVOS_EFEITO_IMPORTACAO = [...CODIGOS_ATRIBUTO, ...CAMPOS_BONUS_IMPORTACAO, 'dano'] as const;
export const CAMINHOS = [
  'manipulacao',
  'retencao',
  'liberacao',
  'ressonancia',
  'conversao',
  'vibracao',
  'retorno',
  'espaco',
  'tempo',
  'probabilidade',
  'vitalidade',
  'axioma',
] as const;

export type ResumoImportacao = {
  tipo: 'PC' | 'NPC';
  nome: string;
  donoEmail: string | null;
  contagens: { rotulo: string; quantidade: number }[];
};

export type ResultadoValidacao =
  | { ok: true; ficha: Record<string, unknown>; resumo: ResumoImportacao }
  | { ok: false; erros: string[] };

type Objeto = Record<string, unknown>;

const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehInteiro = (v: unknown) => typeof v === 'number' && Number.isInteger(v);
const ehNumero = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const ehTexto = (v: unknown) => typeof v === 'string';
const ehBooleano = (v: unknown) => typeof v === 'boolean';
const ehEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Tira a cerca de código que as IAs costumam pôr em volta do JSON.
export function extrairJson(texto: string): string {
  const limpo = texto.trim();
  const cerca = limpo.match(/^```(?:json)?\s*\n([\s\S]*?)\n?```$/i);
  return (cerca ? cerca[1] : limpo).trim();
}

// emailJogador: quem importa é esse jogador. Aí só vale PC, o dono é ele e
// notas do mestre não entram.
export type OpcoesValidacao = { emailJogador?: string };

export function validarFichaImportada(texto: string, opcoes: OpcoesValidacao = {}): ResultadoValidacao {
  const fonte = extrairJson(texto);
  if (!fonte) return { ok: false, erros: ['Cole o JSON da ficha.'] };

  let dados: unknown;
  try {
    dados = JSON.parse(fonte);
  } catch {
    return { ok: false, erros: ['O texto não é um JSON válido. Copie o bloco inteiro que a IA gerou.'] };
  }
  if (!ehObjeto(dados)) return { ok: false, erros: ['O JSON precisa ser um objeto { ... } com a ficha.'] };

  const erros: string[] = [];
  const erro = (msg: string) => erros.push(msg);

  if (dados.formato !== FORMATO_FICHA || dados.versao !== VERSAO_FORMATO) {
    erro(`O JSON precisa ter "formato": "${FORMATO_FICHA}" e "versao": ${VERSAO_FORMATO}.`);
  }
  if (dados.tipo !== 'PC' && dados.tipo !== 'NPC') erro('O "tipo" precisa ser "PC" ou "NPC".');
  const nome = ehTexto(dados.nome) ? dados.nome.trim() : '';
  if (!nome) erro('A ficha precisa de um "nome".');
  let donoEmail: string | null = null;
  const emailJogador = opcoes.emailJogador?.trim().toLowerCase();
  if (emailJogador && dados.tipo === 'NPC') erro('Você só pode importar o seu próprio PC. NPC é importado pelo mestre.');
  if (emailJogador && ehTexto(dados.notas_mestre) && dados.notas_mestre.trim())
    erro('Notas do mestre só o mestre importa: tire o campo "notas_mestre".');
  if (dados.tipo === 'PC') {
    donoEmail = ehTexto(dados.dono_email) ? dados.dono_email.trim().toLowerCase() : '';
    if (emailJogador) {
      if (donoEmail && donoEmail !== emailJogador)
        erro(`Este PC está no e-mail ${donoEmail}. Você só pode importar o seu próprio PC (${emailJogador}).`);
      donoEmail = emailJogador;
    }
    if (!donoEmail) erro('Ficha de PC precisa do "dono_email" do jogador.');
    else if (!ehEmail(donoEmail)) erro(`"dono_email" não parece um e-mail: ${donoEmail}.`);
  }

  const conhecidas = new Set([
    'formato', 'versao', 'tipo', 'nome', 'dono_email', 'sistema', 'atributos', 'bonus', 'maestrias',
    'pericias', 'caminhos', 'cabecalho', 'secoes', 'anotacoes', 'notas_mestre', 'itens', 'duvidas',
  ]);
  for (const chave of Object.keys(dados)) {
    if (!conhecidas.has(chave)) erro(`Chave desconhecida no JSON: "${chave}".`);
  }
  if (Array.isArray(dados.duvidas) && dados.duvidas.length > 0) {
    erro('O JSON ainda tem "duvidas" sem resposta. Responda à IA e peça o JSON final.');
  }

  validarSistema(dados.sistema, erro);
  validarAtributos(dados.atributos, erro);

  const bonus = lista(dados.bonus, 'bonus', erro);
  bonus.forEach((b, i) => {
    const onde = `bonus[${i + 1}]`;
    if (!ehObjeto(b)) return erro(`${onde} precisa ser um objeto.`);
    if (!CAMPOS_BONUS_IMPORTACAO.includes(b.campo as never))
      erro(`${onde}: "campo" precisa ser um de ${CAMPOS_BONUS_IMPORTACAO.join(', ')}.`);
    if (!ehNumero(b.valor)) erro(`${onde}: "valor" precisa ser número.`);
    opcional(b, 'nota', ehTexto, `${onde}: "nota" precisa ser texto.`, erro);
  });

  const maestrias = lista(dados.maestrias, 'maestrias', erro);
  const porAtributo = new Map<string, number>();
  maestrias.forEach((m, i) => {
    const onde = `maestrias[${i + 1}]`;
    if (!ehObjeto(m)) return erro(`${onde} precisa ser um objeto.`);
    if (!ehTexto(m.nome) || !m.nome.trim()) erro(`${onde}: falta o "nome".`);
    if (!CODIGOS_ATRIBUTO.includes(m.atributo as CodigoAtributo))
      erro(`${onde}: "atributo" precisa ser um de ${CODIGOS_ATRIBUTO.join(', ')}.`);
    else porAtributo.set(m.atributo as string, (porAtributo.get(m.atributo as string) ?? 0) + 1);
    opcional(m, 'tipo', (v) => v === 'aprendizado' || v === 'reset', `${onde}: "tipo" é "aprendizado" ou "reset".`, erro);
    opcional(m, 'raridade', (v) => ['comum', 'rara', 'epica', 'lendaria'].includes(v as string),
      `${onde}: "raridade" é "comum", "rara", "epica" ou "lendaria".`, erro);
    opcional(m, 'nivel', (v) => ehInteiro(v) && (v as number) >= 1 && (v as number) <= 5, `${onde}: "nivel" vai de 1 a 5.`, erro);
    opcional(m, 'pontos', (v) => ehInteiro(v) && (v as number) >= 0, `${onde}: "pontos" é inteiro a partir de 0.`, erro);
    opcional(m, 'acoes_extras', (v) => ehInteiro(v) && (v as number) >= 0 && (v as number) <= 5,
      `${onde}: "acoes_extras" vai de 0 a 5.`, erro);
    if (m.tipo === 'reset' && ehInteiro(m.pontos) && (m.pontos as number) > 0)
      erro(`${onde}: maestria de Reset não tem pontos (use 0).`);
    opcional(m, 'efeito_md', ehTexto, `${onde}: "efeito_md" precisa ser texto.`, erro);
    opcional(m, 'visivel_ao_jogador', ehBooleano, `${onde}: "visivel_ao_jogador" é true ou false.`, erro);
  });
  for (const [atributo, quantidade] of porAtributo) {
    if (quantidade > 5) erro(`${atributo} tem ${quantidade} maestrias; cada atributo comporta no máximo 5.`);
  }

  const pericias = lista(dados.pericias, 'pericias', erro);
  pericias.forEach((p, i) => {
    const onde = `pericias[${i + 1}]`;
    if (!ehObjeto(p)) return erro(`${onde} precisa ser um objeto.`);
    if (!ehTexto(p.nome) || !p.nome.trim()) erro(`${onde}: falta o "nome".`);
    opcional(p, 'nivel', (v) => v === null || (ehInteiro(v) && (v as number) >= 1 && (v as number) <= 5),
      `${onde}: "nivel" vai de 1 a 5 ou fica nulo.`, erro);
    opcional(p, 'atributo', (v) => v === null || v === '' || CODIGOS_ATRIBUTO.includes(v as CodigoAtributo),
      `${onde}: "atributo" precisa ser um de ${CODIGOS_ATRIBUTO.join(', ')} ou ficar vazio.`, erro);
    opcional(p, 'efeito_md', ehTexto, `${onde}: "efeito_md" precisa ser texto.`, erro);
    opcional(p, 'custo', ehTexto, `${onde}: "custo" precisa ser texto.`, erro);
    opcional(p, 'visivel_ao_jogador', ehBooleano, `${onde}: "visivel_ao_jogador" é true ou false.`, erro);
  });

  const caminhos = lista(dados.caminhos, 'caminhos', erro);
  const caminhosVistos = new Set<string>();
  caminhos.forEach((c, i) => {
    const onde = `caminhos[${i + 1}]`;
    if (!ehObjeto(c)) return erro(`${onde} precisa ser um objeto.`);
    if (!CAMINHOS.includes(c.caminho as never)) erro(`${onde}: "caminho" precisa ser um de ${CAMINHOS.join(', ')}.`);
    else if (caminhosVistos.has(c.caminho as string)) erro(`${onde}: o caminho "${c.caminho}" aparece mais de uma vez.`);
    else caminhosVistos.add(c.caminho as string);
    opcional(c, 'nivel_dominio', (v) => ehInteiro(v) && (v as number) >= 0, `${onde}: "nivel_dominio" é inteiro a partir de 0.`, erro);
    opcional(c, 'anotacoes', ehTexto, `${onde}: "anotacoes" precisa ser texto.`, erro);
  });

  const cabecalho = lista(dados.cabecalho, 'cabecalho', erro);
  cabecalho.forEach((c, i) => {
    const onde = `cabecalho[${i + 1}]`;
    if (!ehObjeto(c)) return erro(`${onde} precisa ser um objeto.`);
    if (!ehTexto(c.chave) || !c.chave.trim()) erro(`${onde}: falta a "chave".`);
    opcional(c, 'valor', ehTexto, `${onde}: "valor" precisa ser texto.`, erro);
    opcional(c, 'visivel_ao_jogador', ehBooleano, `${onde}: "visivel_ao_jogador" é true ou false.`, erro);
  });

  const secoes = lista(dados.secoes, 'secoes', erro);
  let totalEntradas = 0;
  secoes.forEach((s, i) => {
    const onde = `secoes[${i + 1}]`;
    if (!ehObjeto(s)) return erro(`${onde} precisa ser um objeto.`);
    if (!ehTexto(s.nome) || !s.nome.trim()) erro(`${onde}: falta o "nome".`);
    opcional(s, 'visivel_ao_jogador', ehBooleano, `${onde}: "visivel_ao_jogador" é true ou false.`, erro);
    const entradas = lista(s.entradas, `${onde}.entradas`, erro);
    totalEntradas += entradas.length;
    entradas.forEach((e, j) => {
      const ondeE = `${onde}.entradas[${j + 1}]`;
      if (!ehObjeto(e)) return erro(`${ondeE} precisa ser um objeto.`);
      if (!ehTexto(e.titulo) || !e.titulo.trim()) erro(`${ondeE}: falta o "titulo".`);
      opcional(e, 'descricao_md', ehTexto, `${ondeE}: "descricao_md" precisa ser texto.`, erro);
      if (e.campos !== undefined) {
        if (!Array.isArray(e.campos) || !e.campos.every((c) => ehObjeto(c) && ehTexto(c.chave) && (c.chave as string).trim() && ehTexto(c.valor)))
          erro(`${ondeE}: "campos" é uma lista de { "chave": texto, "valor": texto }.`);
      }
    });
  });

  if (dados.anotacoes !== undefined) {
    if (!ehObjeto(dados.anotacoes) || !ehTexto(dados.anotacoes.texto_md))
      erro('"anotacoes" precisa ser { "texto_md": texto, "visivel_ao_jogador": true ou false }.');
    else opcional(dados.anotacoes, 'visivel_ao_jogador', ehBooleano, '"anotacoes.visivel_ao_jogador" é true ou false.', erro);
  }
  if (dados.notas_mestre !== undefined && !ehTexto(dados.notas_mestre)) erro('"notas_mestre" precisa ser texto.');

  const itens = lista(dados.itens, 'itens', erro);
  let totalEfeitos = 0;
  itens.forEach((it, i) => {
    const onde = `itens[${i + 1}]`;
    if (!ehObjeto(it)) return erro(`${onde} precisa ser um objeto.`);
    if (!ehTexto(it.nome) || !it.nome.trim()) erro(`${onde}: falta o "nome".`);
    opcional(it, 'categoria', (v) => v === 'item' || v === 'equipamento', `${onde}: "categoria" é "item" ou "equipamento".`, erro);
    opcional(it, 'dado_arma', (v) => v === null || v === '' || DADOS.includes(v as never), `${onde}: "dado_arma" é um de ${DADOS.join(', ')}.`, erro);
    opcional(it, 'bonus', ehTexto, `${onde}: "bonus" precisa ser texto, como "+25%".`, erro);
    if ((it.categoria ?? 'item') === 'item' && ((it.dado_arma ?? '') !== '' || (it.bonus ?? '') !== ''))
      erro(`${onde}: só equipamento tem "dado_arma" e "bonus". Use "categoria": "equipamento" ou tire os dois.`);
    opcional(it, 'atributo_dano', (v) => v === null || v === '' || CODIGOS_ATRIBUTO.includes(v as CodigoAtributo),
      `${onde}: "atributo_dano" é um de ${CODIGOS_ATRIBUTO.join(', ')}.`, erro);
    const efeitos = lista(it.efeitos, `${onde}.efeitos`, erro);
    totalEfeitos += efeitos.length;
    if ((it.categoria ?? 'item') === 'item' && ((it.atributo_dano ?? '') !== '' || efeitos.length > 0))
      erro(`${onde}: só equipamento tem "atributo_dano" e "efeitos". Use "categoria": "equipamento" ou tire os dois.`);
    efeitos.forEach((ef, j) => {
      const ondeEf = `${onde}.efeitos[${j + 1}]`;
      if (!ehObjeto(ef)) return erro(`${ondeEf} precisa ser um objeto.`);
      if (!ALVOS_EFEITO_IMPORTACAO.includes(ef.alvo as never))
        erro(`${ondeEf}: "alvo" é um de ${ALVOS_EFEITO_IMPORTACAO.join(', ')}.`);
      if (ef.tipo !== 'fixo' && ef.tipo !== 'percentual') erro(`${ondeEf}: "tipo" é "fixo" ou "percentual".`);
      if (!ehNumero(ef.valor) || ef.valor === 0) erro(`${ondeEf}: "valor" precisa ser número diferente de zero.`);
      opcional(ef, 'conta_recursos', ehBooleano, `${ondeEf}: "conta_recursos" é true ou false.`, erro);
      if (ef.conta_recursos === true && ef.alvo !== 'CON') erro(`${ondeEf}: "conta_recursos" só vale com "alvo": "CON".`);
    });
    opcional(it, 'descricao_md', ehTexto, `${onde}: "descricao_md" precisa ser texto.`, erro);
    opcional(it, 'ativo', ehBooleano, `${onde}: "ativo" é true ou false.`, erro);
    opcional(it, 'visivel_ao_jogador', ehBooleano, `${onde}: "visivel_ao_jogador" é true ou false.`, erro);
  });

  if (erros.length > 0) return { ok: false, erros };

  const ficha: Objeto = { ...dados, nome };
  delete ficha.duvidas;
  if (donoEmail) ficha.dono_email = donoEmail;
  else delete ficha.dono_email;

  const atributosPreenchidos = ehObjeto(dados.atributos) ? Object.keys(dados.atributos).length : 0;
  const contagens = [
    { rotulo: 'Atributos preenchidos', quantidade: atributosPreenchidos },
    { rotulo: 'Bônus', quantidade: bonus.length },
    { rotulo: 'Maestrias', quantidade: maestrias.length },
    { rotulo: 'Perícias', quantidade: pericias.length },
    { rotulo: 'Caminhos', quantidade: caminhos.length },
    { rotulo: 'Campos do cabeçalho', quantidade: cabecalho.length },
    { rotulo: 'Seções', quantidade: secoes.length },
    { rotulo: 'Entradas', quantidade: totalEntradas },
    { rotulo: 'Itens', quantidade: itens.length },
    { rotulo: 'Efeitos de equipamento', quantidade: totalEfeitos },
  ];
  return {
    ok: true,
    ficha,
    resumo: { tipo: dados.tipo as 'PC' | 'NPC', nome, donoEmail, contagens },
  };
}

function lista(valor: unknown, nome: string, erro: (m: string) => void): unknown[] {
  if (valor === undefined) return [];
  if (!Array.isArray(valor)) {
    erro(`"${nome}" precisa ser uma lista [ ... ].`);
    return [];
  }
  return valor;
}

function opcional(obj: Objeto, chave: string, teste: (v: unknown) => boolean, msg: string, erro: (m: string) => void) {
  if (obj[chave] !== undefined && !teste(obj[chave])) erro(msg);
}

function validarSistema(sistema: unknown, erro: (m: string) => void) {
  if (sistema === undefined) return;
  if (!ehObjeto(sistema)) return erro('"sistema" precisa ser um objeto { ... }.');
  const inteiro = (chave: string, min: number | null, max: number | null, podeNulo = false) => {
    const v = sistema[chave];
    if (v === undefined || (podeNulo && v === null)) return;
    const faixa = max === null ? `a partir de ${min}` : `de ${min} a ${max}`;
    if (!ehInteiro(v) || (min !== null && (v as number) < min) || (max !== null && (v as number) > max))
      erro(`sistema.${chave}: inteiro ${min === null ? '' : faixa}${podeNulo ? ', ou null para "no máximo"/"não informado"' : ''}.`.replace(' .', '.'));
  };
  const permitidas = new Set([
    'classe_tipo', 'faccao', 'raca', 'nivel', 'resets', 'hp_base', 'estamina_base', 'pm_base', 'hp_atual', 'estamina_atual', 'pm_atual',
    'bonus_sorte', 'pontos_fisicos_reservados', 'nivel_energetico', 'categoria_energia', 'teto_pm', 'excedente_pm',
    'pontos_refinamento', 'polaridade',
  ]);
  for (const chave of Object.keys(sistema)) if (!permitidas.has(chave)) erro(`Chave desconhecida em "sistema": "${chave}".`);
  opcional(sistema, 'classe_tipo', (v) => v === 'fisico' || v === 'magico', 'sistema.classe_tipo é "fisico" ou "magico".', erro);
  opcional(sistema, 'faccao', (v) => v === null || v === 'solar' || v === 'lunar', 'sistema.faccao é "solar", "lunar" ou null.', erro);
  opcional(sistema, 'raca', (v) => v === null || (ehTexto(v) && [...(normalizarRaca(v as string) ?? '')].length <= LIMITE_RACA),
    `sistema.raca é texto de até ${LIMITE_RACA} letras, ou null.`, erro);
  inteiro('nivel', 1, null);
  inteiro('resets', 0, 7);
  inteiro('hp_base', 0, null);
  inteiro('estamina_base', 0, null);
  inteiro('pm_base', 0, null);
  inteiro('hp_atual', null, null, true);
  inteiro('estamina_atual', null, null, true);
  inteiro('pm_atual', 0, null, true);
  inteiro('bonus_sorte', 0, 6);
  inteiro('pontos_fisicos_reservados', 0, null);
  inteiro('nivel_energetico', 0, 5);
  opcional(sistema, 'categoria_energia', (v) => ['D', 'C', 'B', 'A', 'S'].includes(v as string),
    'sistema.categoria_energia é "D", "C", "B", "A" ou "S".', erro);
  // Calculados desde a F17.9: aceitos em JSON antigo, sem efeito na ficha.
  inteiro('teto_pm', null, null, true);
  inteiro('excedente_pm', null, null, true);
  inteiro('pontos_refinamento', 0, null);
  opcional(sistema, 'polaridade', ehTexto, 'sistema.polaridade precisa ser texto.', erro);
}

function validarAtributos(atributos: unknown, erro: (m: string) => void) {
  if (atributos === undefined) return;
  if (!ehObjeto(atributos)) return erro('"atributos" precisa ser um objeto { "FOR": { ... }, ... }.');
  for (const [codigo, valor] of Object.entries(atributos)) {
    if (!CODIGOS_ATRIBUTO.includes(codigo as CodigoAtributo)) {
      erro(`Atributo desconhecido: "${codigo}". Use ${CODIGOS_ATRIBUTO.join(', ')}.`);
      continue;
    }
    if (!ehObjeto(valor)) {
      erro(`atributos.${codigo} precisa ser um objeto { "valor": ..., "dado": ... }.`);
      continue;
    }
    opcional(valor, 'valor', ehInteiro, `atributos.${codigo}.valor precisa ser inteiro (pode ser zero ou negativo).`, erro);
    opcional(valor, 'dado', (v) => v === '' || DADOS.includes(v as never), `atributos.${codigo}.dado é um de ${DADOS.join(', ')} ou "".`, erro);
    opcional(valor, 'principal', ehBooleano, `atributos.${codigo}.principal é true ou false.`, erro);
    opcional(valor, 'sacrificio_percentual', (v) => ehNumero(v) && (v as number) >= 0,
      `atributos.${codigo}.sacrificio_percentual é número a partir de 0.`, erro);
  }
}

export async function importarFicha(ficha: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.rpc('importar_ficha', { p_ficha: ficha as Json });
  if (error) throw new Error(error.message);
  return data;
}
