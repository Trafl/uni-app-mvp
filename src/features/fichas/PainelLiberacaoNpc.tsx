import { useEffect, useState } from 'react';
import {
  buscarLiberacaoNpc,
  definirFlagNpc,
  definirVisibilidadeItem,
  definirVisibilidadeTexto,
  type FlagPersonagemNpc,
  type ItemVisibilidade,
  type LiberacaoNpc,
  type TextoVisibilidade,
} from './liberacaoNpc';

type Props = {
  personagemId: string;
};

export function PainelLiberacaoNpc({ personagemId }: Props) {
  const [dados, setDados] = useState<LiberacaoNpc | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarLiberacaoNpc(personagemId)
      .then((liberacao) => {
        if (ativo) setDados(liberacao);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  async function alternar(chave: string, acao: () => Promise<void>) {
    setErro(null);
    setOcupado(chave);
    try {
      await acao();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setOcupado(null);
    }
  }

  const CHAVE_DADOS: Record<FlagPersonagemNpc, 'nome' | 'corAmeaca' | 'atributos'> = {
    liberado_ao_jogador: 'nome',
    nivel_ameaca_liberado: 'corAmeaca',
    atributos_liberados_ao_jogador: 'atributos',
  };

  function alternarFlag(campo: FlagPersonagemNpc, atual: boolean) {
    void alternar(campo, async () => {
      await definirFlagNpc(personagemId, campo, !atual);
      setDados((d) => (d ? { ...d, [CHAVE_DADOS[campo]]: !atual } : d));
    });
  }

  function alternarItem(tabela: 'campos_cabecalho' | 'secoes', item: ItemVisibilidade) {
    void alternar(`${tabela}-${item.id}`, async () => {
      await definirVisibilidadeItem(tabela, item.id, !item.visivel);
      setDados((d) =>
        d
          ? {
              ...d,
              [tabela === 'campos_cabecalho' ? 'campos' : 'secoes']: (
                tabela === 'campos_cabecalho' ? d.campos : d.secoes
              ).map((i) => (i.id === item.id ? { ...i, visivel: !i.visivel } : i)),
            }
          : d,
      );
    });
  }

  function alternarTexto(texto: TextoVisibilidade) {
    void alternar(`texto-${texto.tipo}`, async () => {
      await definirVisibilidadeTexto(personagemId, texto.tipo, !texto.visivel);
      setDados((d) =>
        d
          ? { ...d, textos: d.textos.map((t) => (t.tipo === texto.tipo ? { ...t, visivel: !t.visivel } : t)) }
          : d,
      );
    });
  }

  if (!dados) {
    return (
      <section className="liberacao-npc">
        <h2>Liberação ao jogador</h2>
        {erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}
      </section>
    );
  }

  const flags: { campo: FlagPersonagemNpc; rotulo: string; valor: boolean }[] = [
    { campo: 'liberado_ao_jogador', rotulo: 'Nome da ficha', valor: dados.nome },
    { campo: 'nivel_ameaca_liberado', rotulo: 'Cor de ameaça', valor: dados.corAmeaca },
    { campo: 'atributos_liberados_ao_jogador', rotulo: 'Atributos', valor: dados.atributos },
  ];

  return (
    <section className="liberacao-npc">
      <h2>Liberação ao jogador</h2>
      <p className="liberacao-npc__dica">Marque o que o jogador pode ver deste NPC.</p>
      {erro && <p role="alert">{erro}</p>}
      <fieldset className="liberacao-npc__grupo">
        <legend>Ficha</legend>
        {flags.map((flag) => (
          <label key={flag.campo} className="liberacao-npc__item">
            <input
              type="checkbox"
              checked={flag.valor}
              disabled={ocupado === flag.campo}
              onChange={() => alternarFlag(flag.campo, flag.valor)}
            />
            {flag.rotulo}
          </label>
        ))}
      </fieldset>
      {dados.campos.length > 0 && (
        <fieldset className="liberacao-npc__grupo">
          <legend>Campos do cabeçalho</legend>
          {dados.campos.map((campo) => (
            <label key={campo.id} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={campo.visivel}
                disabled={ocupado === `campos_cabecalho-${campo.id}`}
                onChange={() => alternarItem('campos_cabecalho', campo)}
              />
              {campo.rotulo}
            </label>
          ))}
        </fieldset>
      )}
      {dados.secoes.length > 0 && (
        <fieldset className="liberacao-npc__grupo">
          <legend>Seções (inclui as entradas)</legend>
          {dados.secoes.map((secao) => (
            <label key={secao.id} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={secao.visivel}
                disabled={ocupado === `secoes-${secao.id}`}
                onChange={() => alternarItem('secoes', secao)}
              />
              {secao.rotulo}
            </label>
          ))}
        </fieldset>
      )}
      {dados.textos.length > 0 && (
        <fieldset className="liberacao-npc__grupo">
          <legend>Textos</legend>
          {dados.textos.map((texto) => (
            <label key={texto.tipo} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={texto.visivel}
                disabled={ocupado === `texto-${texto.tipo}`}
                onChange={() => alternarTexto(texto)}
              />
              {texto.rotulo}
            </label>
          ))}
        </fieldset>
      )}
      <p className="liberacao-npc__dica">Ícone e retrato são liberados individualmente nos cartões de imagem abaixo.</p>
    </section>
  );
}
