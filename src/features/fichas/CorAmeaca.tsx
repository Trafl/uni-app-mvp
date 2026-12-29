import { useEffect, useState } from 'react';
import { buscarNivelAmeaca, listarPcsReferencia, type PcReferencia } from './ameaca';
import { faixaParaNivelAmeaca, rotuloAmeaca } from './faixaAmeaca';
import { InsigniaAmeaca } from './InsigniaAmeaca';
import { BotaoLegendaAmeaca, LegendaAmeaca } from './LegendaAmeaca';
import { SeletorPersonagem } from '../../ui/SeletorPersonagem';
import './Ameaca.css';

// Brasão de ameaça (F16.13): a insígnia e o nome do nível. Tocar abre a legenda, com
// este nível marcado. O cartão em volta ganha a aura pelo Ameaca.css.
export function BrasaoAmeaca({
  nivel,
  nome,
  referenciaId,
  tamanho = 'pequeno',
}: {
  nivel: number;
  nome: string;
  /** Só do mestre: o PC de referência. */
  referenciaId?: string | null;
  tamanho?: 'pequeno' | 'grande';
}) {
  const [aberta, setAberta] = useState(false);
  const faixa = faixaParaNivelAmeaca(nivel);
  if (!faixa) return null;
  return (
    <>
      <button
        type="button"
        className={`brasao-ameaca brasao-ameaca--${tamanho}`}
        data-faixa={faixa.chave}
        aria-label={rotuloAmeaca(faixa)}
        aria-haspopup="dialog"
        title="Entenda os níveis"
        onClick={() => setAberta(true)}
      >
        <InsigniaAmeaca chave={faixa.chave} />
        <span className="brasao-ameaca__nome" aria-hidden="true">
          {faixa.nome}
        </span>
      </button>
      {aberta && (
        <LegendaAmeaca
          mestre={Boolean(referenciaId)}
          referenciaId={referenciaId}
          aqui={{ nivel, nome }}
          onFechar={() => setAberta(false)}
        />
      )}
    </>
  );
}

// Nível de ameaça de uma ficha nas listas (spec 5.8, F14.3). O valor vem do
// banco já calculado; some quando não há valor (sem referência, NPC não
// liberado etc.).
export function CorAmeacaChip({
  alvoId,
  nome,
  referenciaId,
}: {
  alvoId: string;
  nome: string;
  referenciaId?: string | null;
}) {
  const [nivel, setNivel] = useState<number | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarNivelAmeaca(alvoId, referenciaId)
      .then((lido) => {
        if (ativo) setNivel(lido);
      })
      .catch(() => {
        if (ativo) setNivel(null);
      });
    return () => {
      ativo = false;
    };
  }, [alvoId, referenciaId]);

  if (nivel === null) return null;
  return <BrasaoAmeaca nivel={nivel} nome={nome} referenciaId={referenciaId} />;
}

// Seletor do PC de referência do mestre (spec 5.8: ele compara com qualquer PC).
export function SeletorPcReferencia({
  valor,
  onChange,
  recarga,
}: {
  valor: string;
  onChange: (id: string) => void;
  /** Sobe quando a lista de PCs muda (criado, arquivado ou apagado). */
  recarga?: number;
}) {
  const [pcs, setPcs] = useState<PcReferencia[] | null>(null);

  useEffect(() => {
    let ativo = true;
    listarPcsReferencia()
      .then((lista) => {
        if (ativo) setPcs(lista);
      })
      .catch(() => {
        if (ativo) setPcs([]);
      });
    return () => {
      ativo = false;
    };
  }, [recarga]);

  if (!pcs || pcs.length === 0) return null;
  return (
    <div className="ameaca-referencia">
      <SeletorPersonagem
        className="ameaca-seletor"
        rotulo="Referência de ameaça"
        dica="Digite o nome de um PC"
        opcoes={pcs.map((pc) => ({ id: pc.id, nome: pc.nome, tipo: 'PC', detalhe: pc.ativo ? undefined : 'morto' }))}
        valor={valor}
        onMudar={onChange}
      />
      <BotaoLegendaAmeaca mestre referenciaId={valor} />
    </div>
  );
}
