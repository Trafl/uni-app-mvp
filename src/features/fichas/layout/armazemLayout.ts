import Dexie, { type Table } from 'dexie';
import { supabase } from '../../../shared/supabase';
import type { Json } from '../../../tipos/database';
import type { SubAbaId } from '../widgets/registro';
import {
  criarSincronizador,
  type ArmazemLocal,
  type BancoLayout,
  type ItemFila,
  type RegistroLayout,
} from './sincronizarLayout';

// UI.6 — implementações reais do armazém (Dexie) e do banco (Supabase).
// O cache é só cópia: a fonte é preferencias_layout. localStorage não é usado.

type LinhaCache = RegistroLayout & { chave: string };
type LinhaFila = ItemFila & { chave: string };

function chaveDe(r: { email: string; personagemId: string; aba: SubAbaId }): string {
  return `${r.email}|${r.personagemId}|${r.aba}`;
}

class BancoLayoutLocal extends Dexie {
  cache!: Table<LinhaCache, string>;
  fila!: Table<LinhaFila, string>;

  constructor() {
    super('layout-ficha');
    this.version(1).stores({
      cache: 'chave, [email+personagemId]',
      fila: 'chave, email',
    });
  }
}

let dexie: BancoLayoutLocal | null = null;
function db(): BancoLayoutLocal {
  dexie ??= new BancoLayoutLocal();
  return dexie;
}

const armazemDexie: ArmazemLocal = {
  async lerCache(email, personagemId) {
    const linhas = await db().cache.where('[email+personagemId]').equals([email, personagemId]).toArray();
    return linhas.map(({ chave: _c, ...r }) => r);
  },
  async gravarCache(registro) {
    await db().cache.put({ ...registro, chave: chaveDe(registro) });
  },
  async lerFila(email) {
    const linhas = await db().fila.where('email').equals(email).toArray();
    return linhas.map(({ chave: _c, ...r }) => r);
  },
  async enfileirar(registro) {
    const chave = chaveDe(registro);
    return db().transaction('rw', db().fila, async () => {
      const anterior = await db().fila.get(chave);
      const item: ItemFila = { ...registro, versao: (anterior?.versao ?? 0) + 1 };
      await db().fila.put({ ...item, chave });
      return item;
    });
  },
  async tirarDaFila(item) {
    const chave = chaveDe(item);
    await db().transaction('rw', db().fila, async () => {
      const atual = await db().fila.get(chave);
      if (atual && atual.versao === item.versao) await db().fila.delete(chave);
    });
  },
};

const bancoSupabase: BancoLayout = {
  async ler(email, personagemId) {
    const { data, error } = await supabase
      .from('preferencias_layout')
      .select('aba, layout')
      .eq('usuario_email', email)
      .eq('personagem_id', personagemId);
    if (error) throw error;
    return (data ?? []).map((l) => ({ aba: l.aba as SubAbaId, layout: l.layout }));
  },
  async gravar({ email, personagemId, aba, layout }) {
    const { error } = await supabase.from('preferencias_layout').upsert({
      usuario_email: email,
      personagem_id: personagemId,
      aba,
      // Só id, ordem, tamanho e recolhido: nunca dado da ficha.
      layout: layout.map(({ id, ordem, tamanho, recolhido }) => ({ id, ordem, tamanho, recolhido })) as Json[],
    });
    if (error) throw error;
  },
  async apagar({ email, personagemId, aba }) {
    const { error } = await supabase
      .from('preferencias_layout')
      .delete()
      .eq('usuario_email', email)
      .eq('personagem_id', personagemId)
      .eq('aba', aba);
    if (error) throw error;
  },
};

export const sincronizadorLayout = criarSincronizador(armazemDexie, bancoSupabase);
