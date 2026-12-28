import { horaCurta } from '../../../supabase/functions/_shared/textosPush';
import { normalizar } from '../../shared/paginacaoLista';
import { instanteDaSessao } from '../notificacoes/sessao';
import type { GuiaSessao } from './guias';

// Regras do guia que não tocam no banco: a lista, o formulário e o estado da
// chave "Avisar os jogadores desta sessão" (F18.1).

/** O que o formulário edita. Data e hora vazias valem "sem data" e "sem hora". */
export type CamposGuia = { titulo: string; data: string; hora: string };

export function camposDoGuia(guia: GuiaSessao): CamposGuia {
  return { titulo: guia.titulo, data: guia.data ?? '', hora: guia.hora ?? '' };
}

export function camposMudaram(campos: CamposGuia, guia: GuiaSessao): boolean {
  const salvos = camposDoGuia(guia);
  return (
    campos.titulo.trim() !== salvos.titulo || campos.data !== salvos.data || campos.hora !== salvos.hora
  );
}

export type ErroCampos = { campo: 'titulo' | 'data'; mensagem: string };

export function conferirCampos({ titulo, data, hora }: CamposGuia): ErroCampos | null {
  if (!titulo.trim()) return { campo: 'titulo', mensagem: 'O título do guia não pode ficar vazio.' };
  if (hora && !data) return { campo: 'data', mensagem: 'Preencha a data para guardar a hora.' };
  return null;
}

/** A sessão do guia, quando tem data e hora. */
export function sessaoDoGuia(guia: GuiaSessao): { titulo: string; data: string; hora: string } | null {
  return guia.data && guia.hora ? { titulo: guia.titulo, data: guia.data, hora: guia.hora } : null;
}

export function sessaoPassou(guia: GuiaSessao, agora = Date.now()): boolean {
  const sessao = sessaoDoGuia(guia);
  return sessao !== null && instanteDaSessao(sessao.data, sessao.hora) <= agora;
}

/** "26/12/2026, às 20h", para a lista. */
export function dataNaLista(guia: GuiaSessao): string {
  if (!guia.data) return '';
  const [ano, mes, dia] = guia.data.split('-');
  return `${dia}/${mes}/${ano}${guia.hora ? `, às ${horaCurta(guia.hora)}` : ''}`;
}

/** Da data mais nova à mais antiga; depois, os sem data, do criado por último ao primeiro. */
export function ordenarGuias(guias: readonly GuiaSessao[]): GuiaSessao[] {
  const chave = (g: GuiaSessao) => `${g.data ?? ''}${g.hora ?? ''}`;
  return [...guias].sort((a, b) => {
    if (chave(a) !== chave(b)) return chave(a) < chave(b) ? 1 : -1;
    return Date.parse(b.criado_em) - Date.parse(a.criado_em);
  });
}

export function filtrarGuias(guias: readonly GuiaSessao[], busca: string): GuiaSessao[] {
  const termo = normalizar(busca);
  return guias.filter((guia) => normalizar(guia.titulo).includes(termo));
}

export type EstadoAviso = {
  ligada: boolean;
  parada: boolean;
  ajuda: string;
  /** A data ou a hora mudou depois do último aviso. */
  mudou: boolean;
};

export function estadoAviso(guia: GuiaSessao, porSalvar: boolean, agora = Date.now()): EstadoAviso {
  const passou = sessaoPassou(guia, agora);
  if (guia.aviso_em) {
    return {
      ligada: true,
      parada: passou,
      ajuda: passou
        ? 'Esta sessão já passou.'
        : 'Ligada: os jogadores veem esta sessão em "Próxima sessão".',
      mudou: !passou && (guia.data !== guia.aviso_data || guia.hora !== guia.aviso_hora),
    };
  }
  let ajuda = 'Manda aos jogadores o título, a data e a hora. O conteúdo do guia não vai.';
  let parada = true;
  if (porSalvar) ajuda = 'Salve as mudanças para poder avisar.';
  else if (!sessaoDoGuia(guia)) ajuda = 'Para avisar, preencha a data e a hora e salve.';
  else if (passou) ajuda = 'Esta sessão já passou.';
  else parada = false;
  return { ligada: false, parada, ajuda, mudou: false };
}
