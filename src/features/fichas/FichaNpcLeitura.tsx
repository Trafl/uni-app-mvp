import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { formatarInteiro } from './calculo';
import {
  BonusNpc,
  EnergiaNpc,
  MaestriasNpc,
  PassivosNpc,
  PericiasNpc,
  RecursosNpc,
} from './BlocosNpcLeitura';
import {
  buscarFichaNpcLeitura,
  rotuloTextoFicha,
  type FichaNpcLeitura,
} from './npcsJogador';
import { CorAmeacaChip } from './CorAmeaca';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { TotalAtributo } from './OrigensBonus';
import './Personagens.css';
import { AbaItensFicha, buscarItensFicha, type ItemFicha } from './AbaItensFicha';

type Props = {
  personagem: { id: string; nome: string };
  onVoltar: () => void;
  rotuloVoltar?: string;
  /** No lugar do retrato e do nome; aparece antes de a ficha carregar. */
  cabecalho?: ReactNode;
  /** Ficha de familiar (spec 5.14): todos os itens, com os desativados, e a galáxia. */
  completa?: boolean;
  /** Sobe quando a ficha muda pelo cabeçalho. */
  recarga?: number;
};

export function FichaNpcLeitura({
  personagem,
  onVoltar,
  rotuloVoltar = 'Voltar para a lista',
  cabecalho,
  completa = false,
  recarga,
}: Props) {
  const voltarRef = useRef<HTMLButtonElement>(null);
  const [dados, setDados] = useState<FichaNpcLeitura | null>(null);
  const [itens, setItens] = useState<ItemFicha[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarFichaNpcLeitura(personagem.id)
      .then((ficha) => {
        if (ativo) setDados(ficha);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    // O RLS só devolve itens de NPC marcados como visíveis (spec 6.7).
    buscarItensFicha(personagem.id)
      .then((lista) => {
        if (ativo) setItens(completa ? lista : lista.filter((item) => item.ativo));
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [personagem.id, tentativa, recarga]);

  // A ficha do familiar troca a tela inteira: começa do alto, com o foco na volta.
  useEffect(() => {
    if (!cabecalho) return;
    window.scrollTo({ top: 0 });
    voltarRef.current?.focus({ preventScroll: true });
    // Só ao abrir.
  }, []);

  return (
    <section className="aba-fichas ficha-npc-leitura">
      <button ref={voltarRef} type="button" className="botao--secundario familiar__voltar" onClick={onVoltar}>
        {rotuloVoltar}
      </button>
      {cabecalho}
      {erro && (
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar a ficha: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); setTentativa((valor) => valor + 1); } }]}
        />
      )}
      {!dados && !erro && <EstadoCarregando mensagem="Carregando ficha..." />}
      {dados && (
        <>
          {!cabecalho && (
            <section className="ficha-resumo ficha-resumo--com-imagem">
              <ImagemFichaOuPadrao personagemId={personagem.id} papel="retrato" />
              <div>
                <h2>Ficha</h2>
                <h3>
                  {personagem.nome} <CorAmeacaChip alvoId={personagem.id} nome={personagem.nome} />
                </h3>
              </div>
            </section>
          )}

          {dados.atributos.length > 0 && (
            <section className="editor-atributos ficha-npc-leitura__secao">
              <h2>Atributos</h2>
              {dados.visao && (
                <p className="texto-suave">
                  Poder total: <strong>{formatarInteiro(dados.visao.passivos.poderTotal)}</strong>
                </p>
              )}
              <div className="atributos-grade">
                {dados.atributos.map((atributo) => (
                  <div
                    key={atributo.codigo}
                    className={`atributo-card${atributo.principal ? ' atributo-card--principal' : ''}`}
                  >
                    <span className="atributo-card__codigo">{atributo.codigo}</span>
                    <p className="atributo-card__valor">
                      {atributo.valor}
                      {atributo.dado && <small> {atributo.dado}</small>}
                    </p>
                    <TotalAtributo atributo={dados.visao?.atributos.find((a) => a.codigo === atributo.codigo)} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {dados.sistema && dados.visao && (
            <>
              <RecursosNpc sistema={dados.sistema} visao={dados.visao} />
              <PassivosNpc visao={dados.visao} />
              <EnergiaNpc sistema={dados.sistema} visao={dados.visao} caminhos={dados.caminhos} comGalaxia={completa} />
              <BonusNpc bonus={dados.bonus} />
            </>
          )}
          <MaestriasNpc maestrias={dados.maestrias} />
          <PericiasNpc pericias={dados.pericias} />

          {completa && itens.length > 0 && <AbaItensFicha personagemId={personagem.id} />}
          {!completa && itens.length > 0 && (
            <section className="ficha-npc-leitura__secao">
              <h2>Itens</h2>
              <ul className="aba-itens__lista">
                {itens.map((item) => (
                  <li key={item.id} className="aba-itens__item">
                    <h4>
                      {item.imagem?.url && (
                        <img className="item-imagem" src={item.imagem.url} alt={item.imagem.nome} />
                      )}
                      {item.nome}
                    </h4>
                    {item.categoria === 'equipamento' && (item.dado_arma || item.bonus.trim() !== '') && (
                      <p className="aba-itens__detalhes">
                        {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
                        {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
                      </p>
                    )}
                    {item.descricao_md.trim() !== '' && (
                      <MarkdownTexto>{item.descricao_md}</MarkdownTexto>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {dados.cabecalho.length > 0 && (
            <section className="ficha-npc-leitura__secao">
              <h2>Cabeçalho</h2>
              <dl className="ficha-npc-leitura__campos">
                {dados.cabecalho.map((campo, indice) => (
                  <div key={`${campo.chave}-${indice}`} className="ficha-npc-leitura__campo">
                    <dt>{campo.chave}</dt>
                    <dd>{campo.valor ?? '—'}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {dados.secoes.map((secao) => (
            <section key={secao.nome} className="ficha-npc-leitura__secao">
              <h2>{secao.nome}</h2>
              {secao.entradas.map((entrada) => (
                <article key={entrada.titulo} className="entrada-leitura">
                  <h3>{entrada.titulo}</h3>
                  {entrada.campos.length > 0 && (
                    <dl className="ficha-npc-leitura__campos">
                      {entrada.campos.map((campo, indice) => (
                        <div key={`${campo.chave}-${indice}`} className="ficha-npc-leitura__campo">
                          <dt>{campo.chave}</dt>
                          <dd>{campo.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {entrada.descricaoMd && <MarkdownTexto>{entrada.descricaoMd}</MarkdownTexto>}
                </article>
              ))}
            </section>
          ))}

          {dados.textos.map((texto) => (
            <section key={texto.tipo} className="ficha-npc-leitura__secao">
              <h2>{rotuloTextoFicha(texto.tipo)}</h2>
              <MarkdownTexto>{texto.textoMd}</MarkdownTexto>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
