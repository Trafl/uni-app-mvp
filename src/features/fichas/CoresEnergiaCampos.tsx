import './CoresEnergiaCampos.css';
import { useId } from 'react';
import { ATALHOS_CORES, PARTES_ENERGIA, partesClareadas, type CoresEnergia } from './coresEnergia';

type Props = {
  /** Nulo = sem cores próprias. */
  cores: CoresEnergia | null;
  /** O que os seletores mostram sem cores próprias. */
  partida: CoresEnergia;
  /** Categoria D não tem galáxia: a escolha só aparece da C em diante. */
  semGalaxia: boolean;
  /** As cores da tela ainda não foram salvas. */
  pendente: boolean;
  onMudar: (cores: CoresEnergia | null) => void;
};

// Seletores das cores de energia (F16.11), do modelo design/modelos/energia.html.
export function CoresEnergiaCampos({ cores, partida, semGalaxia, pendente, onMudar }: Props) {
  const titulo = useId();
  const atuais = cores ?? partida;
  const clareadas = cores ? partesClareadas(cores) : [];

  return (
    <div className="cores-energia" role="group" aria-labelledby={titulo}>
      <h3 className="cores-energia__titulo" id={titulo}>Cores do núcleo</h3>
      <div className="cores-energia__linha">
        {PARTES_ENERGIA.map(({ parte, rotulo }) => (
          <label key={parte} className="campo">
            <span>{rotulo}</span>
            {/* O navegador só aceita o código em minúsculas neste campo. */}
            <input
              type="color"
              value={atuais[parte].toLowerCase()}
              onChange={(e) => onMudar({ ...atuais, [parte]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="cores-energia__atalhos">
        {ATALHOS_CORES.map((atalho) => (
          <button key={atalho.nome} type="button" className="cores-energia__atalho" onClick={() => onMudar(atalho.cores)}>
            <span className="cores-energia__amostra" style={{ background: atalho.amostra }} aria-hidden="true" />
            {atalho.nome}
          </button>
        ))}
        <button type="button" className="botao--secundario" onClick={() => onMudar(null)}>
          Voltar ao padrão
        </button>
      </div>
      <div role="status">
        {clareadas.length > 0 && (
          <p className="cores-energia__nota cores-energia__nota--aviso">
            {clareadas.length === 1
              ? `A cor ${clareadas[0]} é escura demais para o fundo: no desenho ela aparece mais clara.`
              : `As cores ${new Intl.ListFormat('pt-BR').format(clareadas)} são escuras demais para o fundo: no desenho elas aparecem mais claras.`}{' '}
            O código guardado continua o que você escolheu.
          </p>
        )}
        {pendente && <p className="cores-energia__nota">Prévia: use "Salvar energia" para guardar as cores.</p>}
      </div>
      {semGalaxia && (
        <p className="cores-energia__nota">Na categoria D ainda não há galáxia: as cores aparecem a partir da C.</p>
      )}
      <p className="cores-energia__nota cores-energia__nota--sobrio">
        No modo sóbrio a galáxia não aparece; as cores continuam guardadas.
      </p>
    </div>
  );
}
