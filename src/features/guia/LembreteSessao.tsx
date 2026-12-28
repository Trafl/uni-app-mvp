import { useId, useRef, useState } from 'react';
import { salvarTempoLembrete, type GuiaSessao } from './guias';
import { LEMBRETE_MAXIMO, estadoLembrete, lerTempoLembrete } from './regrasGuia';

type Props = {
  guia: GuiaSessao;
  /** Id da frase que diz quando o lembrete sai; também descreve a chave do aviso. */
  idFrase: string;
  onMudou: (guia: GuiaSessao) => void;
};

// O lembrete no cartão do aviso (F18.2): o mestre escolhe quantas horas antes ele
// sai, e a frase embaixo diz quando. Vale ao sair do campo, sem o botão Salvar.
export function LembreteSessao({ guia, idFrase, onMudou }: Props) {
  const { campo, frase } = estadoLembrete(guia);
  return (
    <>
      {campo && <CampoTempo guia={guia} idFrase={idFrase} onMudou={onMudou} />}
      <p id={idFrase} className="aviso-sessao__lembrete">{frase}</p>
    </>
  );
}

function CampoTempo({ guia, idFrase, onMudou }: Props) {
  const [digitado, setDigitado] = useState(String(guia.lembrete_horas));
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState('');
  const enviado = useRef(guia.lembrete_horas);
  const id = useId();

  async function guardar() {
    const horas = lerTempoLembrete(digitado);
    if (horas === null) {
      setErro(`Digite um número inteiro de 1 a ${LEMBRETE_MAXIMO}.`);
      return;
    }
    setErro('');
    setDigitado(String(horas));
    // O Enter guarda, e sair do campo em seguida não guarda de novo.
    if (horas === enviado.current) return;
    enviado.current = horas;
    try {
      const gravado = await salvarTempoLembrete(guia.id, horas);
      if (enviado.current !== horas) return;
      setSalvo(true);
      onMudou(gravado);
    } catch {
      if (enviado.current !== horas) return;
      enviado.current = guia.lembrete_horas;
      setErro('Não foi possível guardar o tempo do lembrete. Confira a conexão e tente de novo.');
    }
  }

  return (
    <div className="aviso-sessao__tempo">
      <label className="campo aviso-sessao__horas">
        <span>Lembrete (horas antes da sessão)</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={LEMBRETE_MAXIMO}
          step={1}
          value={digitado}
          aria-describedby={idFrase}
          {...(erro ? { 'aria-invalid': true, 'aria-errormessage': `${id}-erro` } : {})}
          onChange={(evento) => {
            setSalvo(false);
            setDigitado(evento.target.value);
          }}
          onBlur={() => void guardar()}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') void guardar();
          }}
        />
      </label>
      {erro && <p id={`${id}-erro`} role="alert" className="aviso-sessao__erro">{erro}</p>}
      <p role="status" className="aviso-sessao__salvo">{salvo ? 'Lembrete salvo.' : ''}</p>
    </div>
  );
}
