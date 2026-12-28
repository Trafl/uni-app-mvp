import { useId, useState, type ReactNode } from 'react';
import { conferirCampos, type CamposGuia, type ErroCampos } from './regrasGuia';

type Props = {
  campos: CamposGuia;
  onMudar: (campos: CamposGuia) => void;
  /** Só chega aqui com os campos conferidos. */
  onEnviar: () => void;
  exemplo?: string;
  /** Os botões. */
  children: ReactNode;
};

// Título, data e hora do guia, no guia novo e no aberto (F18.1).
export function FormularioGuia({ campos, onMudar, onEnviar, exemplo, children }: Props) {
  const [erro, setErro] = useState<ErroCampos | null>(null);
  const id = useId();

  const mudar = (mudanca: Partial<CamposGuia>) => {
    setErro(null);
    onMudar({ ...campos, ...mudanca });
  };
  const comErro = (campo: ErroCampos['campo']) =>
    erro?.campo === campo ? { 'aria-invalid': true, 'aria-errormessage': `${id}-erro` } : {};

  return (
    <form
      className="guia-form"
      noValidate
      autoComplete="off"
      onSubmit={(evento) => {
        evento.preventDefault();
        // Data ou hora pela metade: o navegador entrega vazio, e salvar apagaria.
        const incompleto = evento.currentTarget.querySelector('input:invalid') !== null;
        const novo: ErroCampos | null = incompleto
          ? { campo: 'data', mensagem: 'Complete a data e a hora, ou deixe em branco.' }
          : conferirCampos(campos);
        setErro(novo);
        if (!novo) onEnviar();
      }}
    >
      <label className="campo guia-form__titulo">
        <span>Título</span>
        <input
          type="text"
          value={campos.titulo}
          placeholder={exemplo}
          aria-describedby={`${id}-nota`}
          {...comErro('titulo')}
          onChange={(evento) => mudar({ titulo: evento.target.value })}
        />
      </label>
      <p id={`${id}-nota`} className="guia-form__nota">
        Os jogadores veem este título no aviso da sessão.
      </p>
      <label className="campo guia-form__data">
        <span>Data (opcional)</span>
        <input
          type="date"
          value={campos.data}
          {...comErro('data')}
          onChange={(evento) => mudar({ data: evento.target.value })}
        />
      </label>
      <label className="campo guia-form__hora">
        <span>Hora (opcional)</span>
        <input
          type="time"
          value={campos.hora}
          onChange={(evento) => mudar({ hora: evento.target.value })}
        />
      </label>
      {erro && <p id={`${id}-erro`} role="alert" className="guia-form__erro">{erro.mensagem}</p>}
      <div className="guia-form__acoes">{children}</div>
    </form>
  );
}
