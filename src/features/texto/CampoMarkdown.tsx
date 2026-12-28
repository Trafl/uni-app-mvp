import { useId, useState, type ReactNode } from 'react';
import { MarkdownTexto } from './MarkdownTexto';
import './CampoMarkdown.css';

// O campo de markdown do app (F16.9): um campo só, com Editar e Visualizar.
// Toda tela que escreve markdown passa por aqui, e a escrita e a visualização
// nunca aparecem juntas.

export type ModoMarkdown = 'editar' | 'visualizar';

/** Com texto, o campo abre para ler; vazio, abre para escrever. */
export function modoInicial(valor: string): ModoMarkdown {
  return valor.trim() === '' ? 'editar' : 'visualizar';
}

/** O que a área de escrita precisa para ficar ligada ao rótulo e à dica. */
export type LigacaoCampo = { id: string; 'aria-describedby'?: string };

type Props = {
  valor: string;
  rotulo: string;
  /** Nome para o leitor de tela, quando o rótulo se repete na tela. */
  nome?: string;
  dica?: string;
  id?: string;
  /** Troca a visualização padrão (ex.: imagens com legenda editável). */
  visualizacao?: ReactNode;
  /** A área de escrita, com os extras do lugar ("/" e "Inserir imagem"). */
  children: (campo: LigacaoCampo) => ReactNode;
};

const MODOS: { modo: ModoMarkdown; rotulo: string }[] = [
  { modo: 'editar', rotulo: 'Editar' },
  { modo: 'visualizar', rotulo: 'Visualizar' },
];

export function CampoMarkdown({ valor, rotulo, nome = rotulo, dica, id, visualizacao, children }: Props) {
  // Só ao abrir: escrever ou apagar tudo não troca o modo sozinho.
  const [modo, setModo] = useState(() => modoInicial(valor));
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idDica = `${idCampo}-dica`;
  const visualizando = modo === 'visualizar';

  return (
    <div className="campo-md">
      <div className="campo-md__topo">
        <label className="campo-md__rotulo" htmlFor={idCampo}>{rotulo}</label>
        <div className="campo-md__barra" role="group" aria-label={`Modo: ${nome}`}>
          {MODOS.map((opcao) => (
            <button
              key={opcao.modo}
              type="button"
              className="campo-md__modo"
              aria-pressed={modo === opcao.modo}
              onClick={() => setModo(opcao.modo)}
            >
              {opcao.rotulo}
            </button>
          ))}
        </div>
      </div>
      {/* Escondida, e não desmontada: guarda o cursor, o desfazer e o seletor de imagens aberto. */}
      <div className="campo-md__edicao" hidden={visualizando}>
        {dica && <p id={idDica} className="campo-md__dica">{dica}</p>}
        {children({ id: idCampo, 'aria-describedby': dica ? idDica : undefined })}
      </div>
      {visualizando && (
        <div className="campo-md__visualizacao" role="group" aria-label={`Visualização: ${nome}`}>
          {valor.trim() === ''
            ? <p className="campo-md__vazio">Nada escrito ainda.</p>
            : visualizacao ?? <MarkdownTexto>{valor}</MarkdownTexto>}
        </div>
      )}
    </div>
  );
}
