import { useEffect, useId, useState } from 'react';
import type { Papel } from '../auth/papel';
import { buscarCalculo, type VisaoCalculo } from './calculo';
import type { Familiar } from './familiares';
import { FamiliarCartao, idBotaoAbrir } from './FamiliarCartao';
import { RegraAfinidade } from './OqueVinculoDa';
import './Familiares.css';
import './Passivos.css';

type Props = {
  donoId: string;
  donoNome: string;
  /** Sobe a cada mudança salva na ficha do dono. */
  recarga?: number;
  familiares: readonly Familiar[];
  papel: Papel;
  /** PC morto: os familiares continuam ligados, mas o atalho para (spec 5.14). */
  donoVivo: boolean;
  /** Familiar cuja ficha acabou de fechar: o foco volta para o botão dele. */
  focarId?: string;
  onAbrir: (familiar: Familiar) => void;
  onMudou: () => void;
};

// Os familiares de uma ficha, um cartão para cada um (spec 5.14).
export function AbaFamiliares({ donoId, donoNome, recarga, familiares, papel, donoVivo, focarId, onAbrir, onMudou }: Props) {
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const idAjuda = useId();
  const [visao, setVisao] = useState<VisaoCalculo | null>(null);
  const [erroVisao, setErroVisao] = useState(false);

  // O que cada vínculo dá sai da conta da ficha de quem eles acompanham.
  useEffect(() => {
    let ativo = true;
    buscarCalculo(donoId)
      .then((dados) => {
        if (!ativo) return;
        setErroVisao(false);
        setVisao(dados?.visao ?? null);
      })
      .catch(() => {
        if (ativo) setErroVisao(true);
      });
    return () => {
      ativo = false;
    };
  }, [donoId, familiares, recarga]);

  useEffect(() => {
    if (focarId) document.getElementById(idBotaoAbrir(focarId))?.focus();
  }, [focarId]);

  return (
    <section className="familiares" aria-label="Familiares">
      <div className="familiares__topo">
        <h2>Familiares</h2>
        <button
          type="button"
          className="botao--secundario familiares__ajuda"
          aria-label="O que são familiares?"
          aria-expanded={ajudaAberta}
          aria-controls={idAjuda}
          onClick={() => setAjudaAberta((aberta) => !aberta)}
        >
          ?
        </button>
      </div>
      <p id={idAjuda} className="familiares__explicacao" hidden={!ajudaAberta}>
        {papel === 'mestre' ? 'Quem está ligado a este personagem' : 'Quem está ligado ao seu personagem'} e anda com
        ele. Cada um tem a própria ficha.
      </p>
      <RegraAfinidade />
      {erroVisao && (
        <p className="familiar__erro" role="alert">
          Não foi possível calcular o que cada vínculo dá. Abra a aba de novo.
        </p>
      )}
      <ul className="familiares__lista">
        {familiares.map((familiar) => (
          <li key={familiar.id}>
            <FamiliarCartao
              familiar={familiar}
              donoId={donoId}
              donoNome={donoNome}
              visaoDono={visao}
              podeAjustar={papel === 'mestre' || (donoVivo && familiar.ativo)}
              podeMudarAfinidade={papel === 'mestre'}
              onAbrir={() => onAbrir(familiar)}
              onMudou={onMudou}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
