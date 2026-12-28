import { useRef, useState } from 'react';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { ComandoLink, type ComandoLinkHandle } from '../links/ComandoLink';
import { CampoMarkdown } from './CampoMarkdown';
import { DicaMarkdown } from './DicaMarkdown';

// Campo de markdown da Lore e do Guia, só do mestre: "/" para linkar e
// "Inserir imagem" na posição do cursor.

type Props = {
  valor: string;
  onChange: (texto: string) => void;
  rotulo: string;
  nome?: string;
  linhas: number;
  email: string;
};

export function CampoMarkdownLinks({ valor, onChange, rotulo, nome, linhas, email }: Props) {
  const [seletorAberto, setSeletorAberto] = useState(false);
  const comandoRef = useRef<ComandoLinkHandle>(null);

  return (
    <CampoMarkdown valor={valor} rotulo={rotulo} nome={nome} dica="Digite / para linkar.">
      {(campo) => (
        <>
          <ComandoLink
            {...campo}
            ref={comandoRef}
            rows={linhas}
            value={valor}
            onChange={(evento) => onChange(evento.target.value)}
          />
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => setSeletorAberto(true)}
          >
            Inserir imagem
          </button>
          <DicaMarkdown />
          {seletorAberto && (
            <SeletorImagens
              email={email}
              papel="mestre"
              onFechar={() => setSeletorAberto(false)}
              onSelecionar={(imagem) => {
                comandoRef.current?.inserirMarkdown(`![${imagem.nome}](midia:${imagem.id})`);
                setSeletorAberto(false);
              }}
            />
          )}
        </>
      )}
    </CampoMarkdown>
  );
}
