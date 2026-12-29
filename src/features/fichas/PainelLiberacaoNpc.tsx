import { useEffect, useState } from 'react';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import './Personagens.css';
import {
  buscarLiberacaoNpc,
  definirFlagNpc,
  definirVisibilidadeItem,
  definirVisibilidadeLinha,
  definirVisibilidadeTexto,
  type FlagPersonagemNpc,
  type ItemVisibilidade,
  type LiberacaoNpc,
  type TabelaLinhaVisivel,
  type TextoVisibilidade,
} from './liberacaoNpc';

type Props = {
  personagemId: string;
};

export function PainelLiberacaoNpc({ personagemId }: Props) {
  const [dados, setDados] = useState<LiberacaoNpc | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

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
  }, [personagemId, tentativa]);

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

  function alternarLinha(tabela: TabelaLinhaVisivel, chave: 'maestrias' | 'pericias', item: ItemVisibilidade) {
    void alternar(`${tabela}-${item.id}`, async () => {
      await definirVisibilidadeLinha(tabela, item.id, !item.visivel);
      setDados((d) =>
        d
          ? {
              ...d,
              [chave]: d[chave].map((i) => (i.id === item.id ? { ...i, visivel: !i.visivel } : i)),
            }
          : d,
      );
    });
  }

  if (!dados) {
    return (
      <section className="liberacao-npc">
        <h2>
          <IconePixel nome="cadeado-aberto" tamanho={20} />
          Liberação ao jogador
        </h2>
        {erro ? (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível carregar a liberação: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); setTentativa((valor) => valor + 1); } }]}
          />
        ) : (
          <EstadoCarregando mensagem="Carregando..." />
        )}
      </section>
    );
  }

  const flags: { campo: FlagPersonagemNpc; rotulo: string; valor: boolean }[] = [
    { campo: 'liberado_ao_jogador', rotulo: 'Nome da ficha', valor: dados.nome },
    { campo: 'nivel_ameaca_liberado', rotulo: 'Nível de ameaça', valor: dados.corAmeaca },
    { campo: 'atributos_liberados_ao_jogador', rotulo: 'Atributos', valor: dados.atributos },
  ];

  return (
    <section className="liberacao-npc">
      <h2>
          <IconePixel nome="cadeado-aberto" tamanho={20} />
          Liberação ao jogador
        </h2>
      <p className="liberacao-npc__dica">Marque o que o jogador pode ver deste NPC.</p>
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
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
      {dados.maestrias.length > 0 && (
        <fieldset className="liberacao-npc__grupo">
          <legend>Maestrias (por item)</legend>
          {dados.maestrias.map((maestria) => (
            <label key={maestria.id} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={maestria.visivel}
                disabled={ocupado === `maestrias_personagem-${maestria.id}`}
                onChange={() => alternarLinha('maestrias_personagem', 'maestrias', maestria)}
              />
              {maestria.rotulo}
            </label>
          ))}
        </fieldset>
      )}
      {dados.pericias.length > 0 && (
        <fieldset className="liberacao-npc__grupo">
          <legend>Perícias (por item)</legend>
          {dados.pericias.map((pericia) => (
            <label key={pericia.id} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={pericia.visivel}
                disabled={ocupado === `pericias_personagem-${pericia.id}`}
                onChange={() => alternarLinha('pericias_personagem', 'pericias', pericia)}
              />
              {pericia.rotulo}
            </label>
          ))}
        </fieldset>
      )}
      <p className="liberacao-npc__dica">Raça, recursos, passivos, energia e bônus seguem a marcação "Atributos". Maestrias e perícias têm marcação própria em cada item.</p>
      <p className="liberacao-npc__dica">Ícone e retrato são liberados individualmente nos cartões de imagem abaixo.</p>
    </section>
  );
}
