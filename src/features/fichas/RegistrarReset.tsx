import { useState } from 'react';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { formatarInteiro, salvarFichaSistema, type CamposRecursos, type FichaSistema } from './calculo';
import { registrarReset } from './regras/recursos';
import { ESTAMINA_POR_RESET, HP_POR_RESET, NIVEIS_RESET } from './regras/tabelas';

type Props = {
  personagemId: string;
  sistema: FichaSistema;
  /** Há mudanças nos recursos ainda não salvas: o reset usa os valores salvos. */
  semSalvar: boolean;
  onRegistrado: (campos: Partial<CamposRecursos>) => void;
};

// Registra um reset (spec 5.11): o ganho por nível do ciclo entra nas bases, o
// reset sobe e o nível volta para 1.
export function RegistrarReset({ personagemId, sistema, semSalvar, onRegistrado }: Props) {
  const [aberto, setAberto] = useState(false);
  const [feito, setFeito] = useState(false);

  const aviso = feito && <p role="status">Reset registrado.</p>;
  const nivelEsperado = NIVEIS_RESET[sistema.resets];
  // Depois do último reset não há outro.
  if (nivelEsperado === undefined) return <>{aviso}</>;

  const novo = registrarReset(sistema);
  const magico = sistema.classe_tipo === 'magico';

  async function confirmar() {
    await salvarFichaSistema(personagemId, novo);
    setFeito(true);
    onRegistrado(novo);
  }

  return (
    <div className="registrar-reset">
      <button
        type="button"
        className="botao--secundario"
        aria-haspopup="dialog"
        disabled={semSalvar}
        onClick={() => {
          setFeito(false);
          setAberto(true);
        }}
      >
        Registrar reset
      </button>
      {semSalvar && <p className="texto-suave">Salve os recursos antes de registrar o reset.</p>}
      {aviso}
      <DialogoConfirmacao
        aberto={aberto}
        titulo={`Registrar o ${novo.resets}º reset?`}
        rotuloConfirmar="Registrar reset"
        rotuloOcupado="Registrando..."
        perigo={false}
        onConfirmar={confirmar}
        onFechar={() => setAberto(false)}
      >
        {sistema.nivel < nivelEsperado && (
          <p>
            <strong>
              O {novo.resets}º reset costuma vir no nível {nivelEsperado}, e esta ficha está no nível {sistema.nivel}.
            </strong>
          </p>
        )}
        <p>
          Nível: {sistema.nivel} → 1. HP base: {formatarInteiro(sistema.hp_base)} → {formatarInteiro(novo.hp_base)}, com
          o HP ganho por nível neste ciclo.
          {magico && ` Base de PM: ${formatarInteiro(sistema.pm_base)} → ${formatarInteiro(novo.pm_base)}, da mesma forma.`}
        </p>
        <p>
          O reset também dá +{formatarInteiro(HP_POR_RESET)} de HP e +{formatarInteiro(ESTAMINA_POR_RESET)} de Estamina.
          Os pontos de atributo e a maestria de reset você coloca à mão.
        </p>
      </DialogoConfirmacao>
    </div>
  );
}
