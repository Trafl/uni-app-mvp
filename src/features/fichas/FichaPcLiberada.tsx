import { useEffect, useState } from 'react';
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
import { AbaItensFicha } from './AbaItensFicha';
import {
  buscarFichaNpcLeitura,
  rotuloTextoFicha,
  type FichaNpcLeitura,
} from './npcsJogador';
import { listarLiberacoesParaMim } from './liberacaoPc';
import { CorAmeacaChip } from './CorAmeaca';
import { CabecalhoFicha } from './CabecalhoFicha';
import { AbaFamiliares } from './AbaFamiliares';
import { FichaFamiliarLeitura } from './FichaFamiliarLeitura';
import type { Familiar } from './familiares';
import { useVinculosFicha } from './useVinculosFicha';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { TotalAtributo } from './OrigensBonus';
import './Personagens.css';
import { supabase } from '../../shared/supabase';

type Props = {
  personagem: { id: string; nome: string };
  onVoltar: () => void;
  emailVisitante?: string;
  rotuloVoltar?: string;
};

// Visão de leitura de uma ficha de PC liberada pelo dono (spec 5.10).
// O RLS só devolve as partes marcadas em liberacoes_pc; o que não foi liberado
// simplesmente não vem do banco e não é renderizado.
export function FichaPcLiberada({
  personagem,
  onVoltar,
  emailVisitante,
  rotuloVoltar = 'Voltar para as relações',
}: Props) {
  const [dados, setDados] = useState<FichaNpcLeitura | null>(null);
  const [itensLiberados, setItensLiberados] = useState(false);
  const [proprio, setProprio] = useState(false);
  const [arquivada, setArquivada] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  // O jogador continua lendo os familiares do PC que morreu (spec 5.14).
  const { familiares, ligadoA, recarregar } = useVinculosFicha(personagem.id);
  const [familiarAberto, setFamiliarAberto] = useState<Familiar | null>(null);
  const [ultimoAberto, setUltimoAberto] = useState<string>();

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaNpcLeitura(personagem.id),
      listarLiberacoesParaMim(),
      supabase.from('personagens').select('ativo, dono_email').eq('id', personagem.id).single(),
    ])
      .then(([ficha, liberacoes, registro]) => {
        if (!ativo) return;
        setDados(ficha);
        // Itens aparecem pela parte 'itens', quando a ficha está arquivada
        // (a arquivada é inteira para todos os jogadores) ou para o dono.
        const estaArquivada = registro.data ? !registro.data.ativo : false;
        const ehDono =
          !!registro.data?.dono_email &&
          registro.data.dono_email === emailVisitante?.toLowerCase();
        setProprio(ehDono);
        setArquivada(estaArquivada);
        setItensLiberados(
          estaArquivada ||
            ehDono ||
            liberacoes.some((l) => l.personagemId === personagem.id && l.partes.itens),
        );
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagem.id, emailVisitante, tentativa]);

  if (familiarAberto) {
    return (
      <FichaFamiliarLeitura
        familiar={familiarAberto}
        dono={{ nome: personagem.nome, vivo: !arquivada }}
        onVoltar={() => setFamiliarAberto(null)}
      />
    );
  }

  return (
    <section className="aba-fichas ficha-npc-leitura">
      <button type="button" className="botao--secundario" onClick={onVoltar}>
        {rotuloVoltar}
      </button>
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
          {arquivada ? (
            // A ficha de um morto é inteira para todos: leva o cabeçalho de
            // sempre, com a marca de morto e sem o brasão de ameaça (F17.1).
            <>
              <CabecalhoFicha
                personagemId={personagem.id}
                nome={personagem.nome}
                tipoPersonagem="PC"
                papel="jogador"
                morto
                somenteLeitura
              />
              <p className="ficha-leitura-aviso">
                {proprio
                  ? 'Este era o seu personagem. A ficha está arquivada: dá para ler, não para alterar.'
                  : 'Ficha arquivada: dá para ler, não para alterar.'}
              </p>
            </>
          ) : (
            <section className="ficha-resumo ficha-resumo--com-imagem">
              <ImagemFichaOuPadrao personagemId={personagem.id} papel="retrato" />
              <div>
                <h2>Ficha</h2>
                <h3>
                  {/* O jogador não vê a ameaça do próprio PC (F17.2). */}
                  {personagem.nome} {!proprio && <CorAmeacaChip alvoId={personagem.id} nome={personagem.nome} />}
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
              <EnergiaNpc sistema={dados.sistema} visao={dados.visao} caminhos={dados.caminhos} />
              <BonusNpc bonus={dados.bonus} />
            </>
          )}
          <MaestriasNpc maestrias={dados.maestrias} />
          <PericiasNpc pericias={dados.pericias} />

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

          {/* Quem pode ver o vínculo deste PC é o dono dele ou o de quem ele está ligado: os dois leem tudo. */}
          {(itensLiberados || ligadoA !== null) && <AbaItensFicha personagemId={personagem.id} />}

          {proprio && arquivada && familiares.length > 0 && (
            <AbaFamiliares
              donoId={personagem.id}
              donoNome={personagem.nome}
              familiares={familiares}
              papel="jogador"
              donoVivo={false}
              focarId={ultimoAberto}
              onAbrir={(familiar) => {
                setUltimoAberto(familiar.id);
                setFamiliarAberto(familiar);
              }}
              onMudou={recarregar}
            />
          )}
        </>
      )}
    </section>
  );
}
