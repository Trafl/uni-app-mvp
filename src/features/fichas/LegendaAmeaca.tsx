import { useEffect, useState } from 'react';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { buscarMeuPoder, buscarPoderTotal } from './ameaca';
import { formatarInteiro } from './calculo';
import { FAIXAS_AMEACA, faixaEmNumeros, faixaEmPalavras } from './faixaAmeaca';
import { InsigniaAmeaca } from './InsigniaAmeaca';

type Props = {
  mestre?: boolean;
  /** Só do mestre: o PC de referência. O jogador compara com o próprio PC ativo. */
  referenciaId?: string | null;
};

// Legenda dos níveis de ameaça (F16.13): quanto poder cada insígnia significa, em
// palavras e em números. Aberta por uma insígnia, marca o nível daquele personagem.
export function LegendaAmeaca({
  mestre = false,
  referenciaId,
  aqui,
  onFechar,
}: Props & { aqui?: { nivel: number; nome: string }; onFechar: () => void }) {
  // Indefinido enquanto carrega.
  const [poder, setPoder] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    let ativo = true;
    const busca = mestre ? (referenciaId ? buscarPoderTotal(referenciaId) : Promise.resolve(null)) : buscarMeuPoder();
    busca
      .then((lido) => {
        if (ativo) setPoder(lido);
      })
      // Sem os números, a legenda continua explicando em palavras.
      .catch(() => {
        if (ativo) setPoder(null);
      });
    return () => {
      ativo = false;
    };
  }, [mestre, referenciaId]);

  const comNumeros = typeof poder === 'number' && poder > 0;
  return (
    <DialogoConfirmacao aberto titulo="Níveis de ameaça" saidas={[]} rotuloCancelar="Fechar" onFechar={onFechar}>
      <p>
        {mestre
          ? 'Comparam a soma dos atributos do personagem com a do PC de referência.'
          : 'Comparam a soma dos atributos do personagem com a do seu.'}{' '}
        {typeof poder === 'number' && (
          <>
            {mestre ? 'Poder total da referência: ' : 'Seu Poder total: '}
            <strong>{formatarInteiro(poder)}</strong>.
          </>
        )}
      </p>
      <ul className="legenda-ameaca">
        {[...FAIXAS_AMEACA].reverse().map((faixa) => (
          <li
            key={faixa.chave}
            data-faixa={faixa.chave}
            className={faixa.nivel === aqui?.nivel ? 'legenda-ameaca__aqui' : undefined}
          >
            <InsigniaAmeaca chave={faixa.chave} />
            <span className="legenda-ameaca__texto">
              <strong>{faixa.nome}</strong>
              <span>{faixaEmPalavras(faixa, mestre)}</span>
              {faixa.nivel === aqui?.nivel && <em>{aqui.nome} está aqui</em>}
            </span>
            {comNumeros && <span className="legenda-ameaca__numeros">{faixaEmNumeros(faixa, poder)}</span>}
          </li>
        ))}
      </ul>
      <p className="legenda-ameaca__nota">
        Contam só os atributos. Vida, equipamentos, maestrias e energia ficam de fora: um Desafio bem equipado pode ser
        pior do que parece.
      </p>
    </DialogoConfirmacao>
  );
}

export function BotaoLegendaAmeaca(props: Props) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button
        type="button"
        className="botao--secundario ameaca-entenda"
        aria-haspopup="dialog"
        onClick={() => setAberta(true)}
      >
        Entenda os níveis
      </button>
      {aberta && <LegendaAmeaca {...props} onFechar={() => setAberta(false)} />}
    </>
  );
}
