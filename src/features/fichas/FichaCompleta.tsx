import { useState, type ReactNode } from 'react';
import { EditorSecoes } from './EditorSecoes';
import { EditorImagensFicha } from './EditorImagensFicha';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EditorVersoes } from './EditorVersoes';
import { EditorTextos } from './EditorTextos';
import { EditorAtributos } from './EditorAtributos';
import { EditorCabecalho } from './EditorCabecalho';
import { ResumoAmeaca } from './ResumoAmeaca';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import type { Papel } from '../auth/papel';

type Props = {
  personagem: { id: string; nome: string };
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  subtitulo?: string;
  acoes?: ReactNode;
};

export function FichaCompleta({ personagem, tipoPersonagem, papel, email, subtitulo, acoes }: Props) {
  const [recarga, setRecarga] = useState(0);
  return (
    <>
      <section className="ficha-resumo ficha-resumo--com-imagem">
        <ImagemFichaOuPadrao personagemId={personagem.id} papel="retrato" />
        <div>
          <h2>Ficha</h2>
          <h3>{personagem.nome}</h3>
          {subtitulo && <p className="ficha-subtitulo">{subtitulo}</p>}
        </div>
      </section>
      {acoes}
      {tipoPersonagem === 'NPC' && papel === 'mestre' && (
        <PainelLiberacaoNpc personagemId={personagem.id} />
      )}
      {(papel === 'mestre' || tipoPersonagem === 'PC') && (
        <ResumoAmeaca key={`ameaca-${recarga}`} personagemId={personagem.id} />
      )}
      {(papel === 'mestre' || tipoPersonagem === 'PC') && (
        <EditorCabecalho key={`cabecalho-${recarga}`} personagemId={personagem.id} />
      )}
      {(papel === 'mestre' || tipoPersonagem === 'PC') && (
        <EditorAtributos key={`atributos-${recarga}`} personagemId={personagem.id} />
      )}
      <EditorImagensFicha
        key={`imagens-${recarga}`}
        personagemId={personagem.id}
        tipoPersonagem={tipoPersonagem}
        papel={papel}
        email={email}
      />
      <EditorSecoes key={`secoes-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
      <EditorTextos key={`textos-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
      <EditorVersoes
        personagemId={personagem.id}
        onRestaurado={() => setRecarga((valor) => valor + 1)}
      />
    </>
  );
}
