import { supabase } from '../../shared/supabase';
import { buscarImagensItens, type ImagemItem } from './imagensItem';
import { buscarEfeitosDosItens, type EfeitoItem } from './efeitosItem';
import { gravarMaximos } from '../fichas/divisaoVinculo';
import { descartarLeiturasFicha } from '../fichas/leiturasFicha';

// Itens (spec 6): ID aleatório de 10 caracteres, gerado no cliente e
// validado no banco (itens.id: text check '^[A-Za-z0-9]{10}$', primary key).

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function gerarIdItem(): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let id = '';
  for (const byte of bytes) {
    id += ALFABETO[byte % ALFABETO.length];
  }
  return id;
}

export type CategoriaItem = 'item' | 'equipamento';

export type NovoItem = {
  nome: string;
  descricaoMd?: string;
  categoria: CategoriaItem;
  dadoArma?: string;
  // Atributo do dano da arma (F15.2); só em equipamento.
  atributoDano?: string;
  bonus?: string;
  // Ausente = armazém (só o mestre cria assim; o RLS bloqueia jogador).
  personagemId?: string;
};

// Criação (spec 6.2): jogador informa a própria ficha e o item nasce ativo;
// mestre deixa sem personagem e o item vai para o armazém.
export async function criarItem(novo: NovoItem): Promise<string> {
  const { data, error } = await supabase
    .from('itens')
    .insert({
      id: gerarIdItem(),
      nome: novo.nome,
      descricao_md: novo.descricaoMd ?? '',
      categoria: novo.categoria,
      dado_arma: novo.categoria === 'equipamento' ? novo.dadoArma || null : null,
      atributo_dano: novo.categoria === 'equipamento' ? novo.atributoDano || null : null,
      bonus: novo.categoria === 'equipamento' ? novo.bonus ?? '' : '',
      personagem_id: novo.personagemId ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

// Reivindicação (spec 6.3): o jogador digita o ID e o item sai do armazém
// para a ficha em uma única operação no banco — duas reivindicações do mesmo
// item deixam só uma vencedora.
export async function reivindicarItem(itemId: string, personagemId: string): Promise<void> {
  const { error } = await supabase.rpc('reivindicar_item', {
    p_item: itemId.trim(),
    p_personagem: personagemId,
  });
  if (error) throw error;
}

// Transferência entre PCs (spec 6.4): direta, sem confirmação do recebedor.
// O banco valida a permissão na origem e exige PC ativo no destino.
// O item chega ativo e pode mudar o máximo que o destino divide com um familiar
// (F17.10), e a ficha dele não está aberta para gravar isso. Quem não edita o
// destino não consegue: a conta se acerta quando a ficha dele abrir.
const acertarDivisao = (destinoId: string) => gravarMaximos(destinoId).catch(() => {});

export async function transferirItem(itemId: string, destinoId: string): Promise<void> {
  const { error } = await supabase.rpc('transferir_item', {
    p_item: itemId,
    p_destino: destinoId,
  });
  if (error) throw error;
  await acertarDivisao(destinoId);
}

// Retirada (spec 6.5): só o mestre; o item volta ao armazém.
export async function retirarItem(itemId: string): Promise<void> {
  const { error } = await supabase.rpc('retirar_item', { p_item: itemId });
  if (error) throw error;
}

// "Apagar" do jogador (F17.5): o item sai da própria ficha e volta ao armazém.
// O banco só aceita do dono, com a ficha ativa. Pega de volta pelo ID.
export async function devolverItem(itemId: string): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.rpc('devolver_item', { p_item: itemId });
  if (error) throw error;
}

// Apagar de vez (F17.5): só o mestre, e só o que está no armazém. O filtro
// protege o item que um jogador pegou enquanto a tela do mestre estava aberta.
// Os efeitos vão junto; a imagem continua na biblioteca.
export async function apagarItemDeVez(itemId: string): Promise<void> {
  const { data, error } = await supabase
    .from('itens')
    .delete()
    .eq('id', itemId)
    .is('personagem_id', null)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Este item não está mais no armazém.');
}

// Entrega do mestre: item do armazém ou de NPC vai para um PC ativo ou para
// um NPC (loot, spec 6.7) e passa a seguir as regras do destino — em PC ou
// NPC a flag "visível ao jogador" fica desligada até o mestre ligar.
export async function entregarItem(itemId: string, destinoId: string): Promise<void> {
  const { error } = await supabase.rpc('entregar_item', {
    p_item: itemId,
    p_destino: destinoId,
  });
  if (error) throw error;
  await acertarDivisao(destinoId);
}

// Ativar/desativar (spec 6.6): update direto — o RLS já limita ao dono da
// ficha ativa e ao mestre. Item inativo continua na ficha, só não atua.
export async function definirAtivoItem(itemId: string, ativo: boolean): Promise<void> {
  const { data, error } = await supabase
    .from('itens')
    .update({ ativo })
    .eq('id', itemId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar este item.');
}

// Flag "visível ao jogador" (spec 6.7): só o mestre, e o banco só aceita em
// item de NPC (trigger validar_visivel_item).
export async function definirVisivelItem(itemId: string, visivel: boolean): Promise<void> {
  const { data, error } = await supabase
    .from('itens')
    .update({ visivel_ao_jogador: visivel })
    .eq('id', itemId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão para alterar este item.');
}

export type PcDestino = {
  id: string;
  nome: string;
};

// PCs ativos que podem receber item: todos os PCs são visíveis pelo nome
// (RLS de personagens). O app tira o PC de origem da lista.
export async function listarPcsDestino(excluirId?: string): Promise<PcDestino[]> {
  let query = supabase
    .from('personagens')
    .select('id, nome')
    .eq('tipo', 'PC')
    .eq('ativo', true)
    .order('nome');
  if (excluirId) query = query.neq('id', excluirId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

// Destinos da entrega do mestre: PCs ativos e NPCs (todos visíveis para ele).
export async function listarDestinosEntrega(): Promise<(PcDestino & { tipo: 'PC' | 'NPC' })[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, tipo')
    .or('and(tipo.eq.PC,ativo.eq.true),tipo.eq.NPC')
    .order('nome');
  if (error) throw error;
  return (data ?? []).map((p) => ({ id: p.id, nome: p.nome, tipo: p.tipo as 'PC' | 'NPC' }));
}

export type ItemArmazem = {
  id: string;
  nome: string;
  categoria: CategoriaItem;
  dado_arma: string | null;
  atributo_dano: string | null;
  bonus: string;
  ativo: boolean;
  imagem: ImagemItem | null;
  efeitos: EfeitoItem[];
};

// Armazém: itens sem dono. A policy de leitura só devolve tudo para o mestre;
// o jogador não tem acesso a esta lista.
export async function buscarItensArmazem(): Promise<ItemArmazem[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, categoria, dado_arma, atributo_dano, bonus, ativo, midia_id')
    .is('personagem_id', null)
    .order('nome')
    .order('id');
  if (error) throw error;
  const itens = (data ?? []).map((item) => ({
    id: item.id,
    nome: item.nome,
    categoria: (item.categoria === 'equipamento' ? 'equipamento' : 'item') as CategoriaItem,
    dado_arma: item.dado_arma,
    atributo_dano: item.atributo_dano,
    bonus: item.bonus,
    ativo: item.ativo,
    midia_id: item.midia_id,
  }));
  const equipamentos = itens.filter((item) => item.categoria === 'equipamento').map((item) => item.id);
  const [imagens, efeitos] = await Promise.all([buscarImagensItens(itens), buscarEfeitosDosItens(equipamentos)]);
  return itens.map((item) => ({
    ...item,
    imagem: imagens.get(item.id) ?? null,
    efeitos: efeitos.get(item.id) ?? [],
  }));
}
