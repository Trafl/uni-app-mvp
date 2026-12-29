import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LISTA_INICIAL } from '../../shared/ListaPaginada';
import { FaccaoAberta } from './FaccaoAberta';
import {
  contagemDaFaccao,
  CORES_PRONTAS,
  corEscuraDemais,
  estiloDaCor,
  faccaoDescoberta,
  montarConteudos,
  montarFaccoes,
  situacaoDoMembro,
  type DadosFaccoes,
} from './faccoes';

const CRIADO = '2026-12-29T00:00:00Z';
const faccao = (id: string, nome: string) => ({ id, nome, cor: '#f2c14e', descricao: '', midia_id: null, criado_em: CRIADO });
const ligacao = (faccao_id: string, alvo: { no_id?: string; personagem_id?: string }, secreta = false) => ({
  id: `${faccao_id}-${alvo.no_id ?? alvo.personagem_id}`,
  faccao_id,
  no_id: null,
  personagem_id: null,
  secreta,
  criado_em: CRIADO,
  ...alvo,
});
const pessoa = (id: string, tipo: 'PC' | 'NPC', ativo: boolean, liberado: boolean) => ({
  id,
  nome: id,
  tipo,
  ativo,
  liberado_ao_jogador: liberado,
});

const DADOS: DadosFaccoes = {
  faccoes: [faccao('mao', 'Mão Cinzenta'), faccao('conselho', 'Conselho')],
  ligacoes: [
    ligacao('conselho', { personagem_id: 'Lyra' }, true),
    ligacao('conselho', { no_id: 'traicao' }),
    ligacao('conselho', { no_id: 'pacto' }),
    ligacao('mao', { personagem_id: 'Aster' }),
  ],
  nos: [
    { id: 'thessa', titulo: 'Thessa', pai_id: null, tipo: 'pasta' },
    { id: 'brenn', titulo: 'Brenn', pai_id: 'thessa', tipo: 'pasta' },
    { id: 'traicao', titulo: 'Traição', pai_id: 'thessa', tipo: 'documento' },
    { id: 'pacto', titulo: 'Pacto', pai_id: 'brenn', tipo: 'documento' },
  ],
  personagens: [pessoa('Lyra', 'PC', true, false), pessoa('Finada', 'PC', false, false), pessoa('Aster', 'NPC', true, false)],
  liberacoes: [
    { no_id: 'brenn', personagem_id: 'Lyra', modo: 'recursivo' },
    { no_id: 'traicao', personagem_id: 'Finada', modo: 'so_no' },
  ],
};

describe('facções (F20.1)', () => {
  const conteudos = montarConteudos(DADOS);
  const [conselho, mao] = montarFaccoes(DADOS, conteudos);

  it('junta os assuntos e depois os personagens, em ordem de nome', () => {
    expect(conselho.nome).toBe('Conselho');
    expect(conselho.membros.map((m) => m.nome)).toEqual(['Pacto', 'Traição', 'Lyra']);
    expect(contagemDaFaccao(conselho.membros)).toBe('2 assuntos · 1 personagem');
    expect(contagemDaFaccao(mao.membros)).toBe('0 assuntos · 1 personagem');
  });

  it('pastas não entram, e o detalhe do documento é o caminho das pastas', () => {
    expect(conteudos.map((c) => c.id)).not.toContain('brenn');
    expect(conselho.membros[0].detalhe).toBe('Thessa > Brenn');
    expect(conteudos.find((c) => c.id === 'Finada')?.detalhe).toBe('PC · Morto');
  });

  it('diz ao mestre o que já está liberado; liberar só ao PC morto não conta', () => {
    expect(conselho.membros.map(situacaoDoMembro)).toEqual(['Já liberado', 'Não liberado', 'Nome visível a todos']);
    expect(situacaoDoMembro(mao.membros[0])).toBe('Não liberado');
  });

  it('a facção só aparece aos jogadores por uma ligação não secreta com algo liberado', () => {
    expect(faccaoDescoberta(conselho.membros)).toBe(true);
    expect(faccaoDescoberta(mao.membros)).toBe(false);
    // Sobra só a Lyra, visível a todos, mas em segredo.
    expect(faccaoDescoberta(conselho.membros.slice(1))).toBe(false);
  });

  it('a cor escura clareia só no desenho; as prontas aparecem como são', () => {
    expect(corEscuraDemais('#101010')).toBe(true);
    expect(estiloDaCor('#101010')).not.toEqual({ '--cor-faccao': '#101010' });
    for (const { cor } of CORES_PRONTAS) expect(corEscuraDemais(cor), cor).toBe(false);
  });

  it('o jogador não vê os controles do mestre', () => {
    const base = { faccao: conselho, lista: LISTA_INICIAL, onMudarLista() {}, onVoltar() {}, onAbrir() {} };
    const jogador = renderToStaticMarkup(<FaccaoAberta {...base} />);
    expect(jogador).toContain('>Assuntos</h3>');
    expect(jogador).toContain('>Personagens</h3>');
    expect(jogador).not.toMatch(/secreta|Tirar|Editar|Apagar|liberado|Adicionar/i);
    const semEfeito = async () => {};
    const mestre = renderToStaticMarkup(
      <FaccaoAberta
        {...base}
        mestre={{ conteudos, onEditar() {}, onApagar() {}, onAdicionar: semEfeito, onSegredo: semEfeito, onTirar: semEfeito }}
      />,
    );
    expect(mestre).toContain('aria-label="Tirar Pacto de Conselho"');
    expect(mestre.match(/role="switch"/g)).toHaveLength(3);
  });
});
