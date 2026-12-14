import { supabase } from '../../shared/supabase';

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

export type ItemArmazem = {
  id: string;
  nome: string;
  categoria: CategoriaItem;
  dado_arma: string | null;
  bonus: string;
};

// Armazém: itens sem dono. A policy de leitura só devolve tudo para o mestre;
// o jogador não tem acesso a esta lista.
export async function buscarItensArmazem(): Promise<ItemArmazem[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, categoria, dado_arma, bonus')
    .is('personagem_id', null)
    .order('nome')
    .order('id');
  if (error) throw error;
  return (data ?? []).map((item) => ({
    ...item,
    categoria: item.categoria === 'equipamento' ? 'equipamento' : 'item',
  }));
}
