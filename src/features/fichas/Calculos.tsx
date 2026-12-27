import { useEffect, useState } from 'react';
import { Gaveta } from '../../ui/Gaveta';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import { buscarCorAmeaca, buscarFatorExtremo, buscarPoderTotal } from './ameaca';
import { buscarAtributos } from './atributos';
import {
  buscarBonus,
  buscarEfeitosAtivos,
  buscarFichaSistema,
  buscarMaestriasResumo,
  formatarInteiro,
  montarVisaoCalculo,
} from './calculo';
import { montarCola, type AmeacaCola, type FichaCola, type LinhaConta } from './cola';
import { ColaDeMesa } from './ColaDeMesa';
import { faixaParaNivelAmeaca } from './faixaAmeaca';
import { OrigensBonus } from './OrigensBonus';
import { CATEGORIAS_ENERGIA, TETO_PM } from './regras/tabelas';
import { useVersaoItens } from './versaoItens';
import './Calculos.css';

const ID_BOTAO_CALCULOS = 'botao-calculos';

/** Botão "Cálculos" do cabeçalho da ficha (F17.7), só para o mestre. */
export function BotaoCalculos({ aberta, onAlternar }: { aberta: boolean; onAlternar: () => void }) {
  return (
    <button
      type="button"
      id={ID_BOTAO_CALCULOS}
      className="botao-calculos"
      aria-expanded={aberta}
      title="Regras e contas desta ficha"
      onClick={onAlternar}
    >
      <IconePixel nome="calculos" tamanho={20} />
      Cálculos
    </button>
  );
}

type Props = {
  personagemId: string;
  referenciaAmeacaId?: string;
  /** Sobe a cada mudança salva na ficha: a conta acompanha. */
  recarga: number;
};

// A gaveta de lado só cabe junto da ficha no computador; abaixo disso, vem de baixo.
const CONSULTA_COMPUTADOR = '(min-width: 1024px)';

function useComputador(): boolean {
  const [computador, setComputador] = useState(() => window.matchMedia(CONSULTA_COMPUTADOR).matches);
  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_COMPUTADOR);
    const aoMudar = () => setComputador(consulta.matches);
    consulta.addEventListener('change', aoMudar);
    return () => consulta.removeEventListener('change', aoMudar);
  }, []);
  return computador;
}

export function GavetaCalculos({ aberta, onFechar, ...props }: Props & { aberta: boolean; onFechar: () => void }) {
  const lado = useComputador() ? 'direita' : 'baixo';
  return (
    <Gaveta
      key={lado}
      aberta={aberta}
      onFechar={onFechar}
      titulo="Cálculos"
      lado={lado}
      modal={false}
      idGatilho={ID_BOTAO_CALCULOS}
      className="gaveta-calculos"
      // Acima do cabeçalho fixo da ficha e abaixo dos menus e das outras gavetas.
      zIndex={105}
    >
      <Calculos {...props} />
    </Gaveta>
  );
}

async function buscarAmeaca(personagemId: string, referenciaId?: string): Promise<AmeacaCola> {
  const [fator, poderReferencia, nivel] = await Promise.all([
    buscarFatorExtremo(),
    referenciaId ? buscarPoderTotal(referenciaId) : null,
    referenciaId ? buscarCorAmeaca(personagemId, referenciaId) : null,
  ]);
  return { fator, poderReferencia, faixa: faixaParaNivelAmeaca(nivel)?.nome ?? null };
}

// Monta só com a gaveta aberta, então só aí lê a ficha.
function Calculos({ personagemId, referenciaAmeacaId, recarga }: Props) {
  const [ficha, setFicha] = useState<FichaCola | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
      buscarAmeaca(personagemId, referenciaAmeacaId),
    ])
      .then(([sistema, atributos, bonus, maestrias, efeitos, ameaca]) => {
        if (!ativo) return;
        setErro(sistema ? null : 'Ficha de sistema não encontrada para este personagem.');
        if (!sistema) return;
        const visao = montarVisaoCalculo({ sistema, atributos, bonus, maestrias, efeitos });
        setFicha({ sistema, atributos, maestrias, visao, ameaca });
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, referenciaAmeacaId, recarga, versaoItens]);

  return (
    <>
      {erro && <p role="alert">Não foi possível atualizar as contas desta ficha: {erro}</p>}
      <ConteudoCalculos ficha={ficha} />
    </>
  );
}

/** As regras e as contas, sem buscar nada. */
export function ConteudoCalculos({ ficha }: { ficha: FichaCola | null }) {
  return (
    <div className="calculos">
      <p className="texto-suave">As regras do Códice que o app usa. A conta muda quando você salva a ficha.</p>
      {montarCola(ficha).map((secao) => (
        <Secao key={secao.id} titulo={secao.titulo} nivelTitulo={3} variante="borda" tamanho="fluido" recolhivel>
          {secao.regras.map((regra) => (
            <div key={regra.titulo} className="calculos__regra">
              <h4>{regra.titulo}</h4>
              <p>{regra.regra}</p>
              {regra.conta.length > 0 && (
                <div className="calculos__conta" role="group" aria-label={`Nesta ficha: ${regra.titulo}`}>
                  <span className="calculos__rotulo">Nesta ficha</span>
                  {regra.conta.map((linha, i) => (
                    <LinhaDaConta key={i} linha={linha} />
                  ))}
                </div>
              )}
            </div>
          ))}
          {secao.id === 'pm' && <TabelaTetoPm sistema={ficha?.sistema} />}
        </Secao>
      ))}
      <Secao titulo="Consulta de mesa" nivelTitulo={3} variante="borda" tamanho="fluido" recolhivel>
        <ColaDeMesa />
      </Secao>
    </div>
  );
}

function LinhaDaConta({ linha }: { linha: LinhaConta }) {
  const { inicio, de, campo, parcelas, fim } = linha;
  if (!de || !parcelas) return <p>{inicio}</p>;
  return (
    <div className="calculos__linha">
      <p>{inicio}</p>
      <OrigensBonus de={de} parcelas={parcelas} campo={campo} />
      {fim && <p>{fim}</p>}
    </div>
  );
}

function TabelaTetoPm({ sistema }: { sistema?: FichaCola['sistema'] }) {
  return (
    <table className="tabela-passivos calculos__teto" aria-label="Teto de PM">
      <thead>
        <tr>
          <th scope="col">Nível</th>
          {CATEGORIAS_ENERGIA.map((categoria) => (
            <th key={categoria} scope="col">
              {categoria}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TETO_PM.map((linha, nivel) => (
          <tr key={nivel}>
            <th scope="row">{nivel}</th>
            {CATEGORIAS_ENERGIA.map((categoria) => {
              const atual = sistema?.nivel_energetico === nivel && sistema.categoria_energia === categoria;
              return (
                <td key={categoria} aria-current={atual || undefined}>
                  {formatarInteiro(linha[categoria])}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
