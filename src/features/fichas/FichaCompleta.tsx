import { useState, type ReactNode } from 'react';
import { AbasFicha, type AbaFicha } from './AbasFicha';
import { AbaItensFicha } from './AbaItensFicha';
import { AbaConhecimentosFicha } from './AbaConhecimentosFicha';
import { AbaRelacoesFicha } from './AbaRelacoesFicha';
import { EditorSecoes } from './EditorSecoes';
import { EditorImagensFicha } from './EditorImagensFicha';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EditorVersoes } from './EditorVersoes';
import { EditorTextos } from './EditorTextos';
import { EditorAtributos } from './EditorAtributos';
import { EditorCabecalho } from './EditorCabecalho';
import { EditorNotasMestre } from './EditorNotasMestre';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import { ResumoAmeaca } from './ResumoAmeaca';
import type { Papel } from '../auth/papel';

type Props = {
  personagem: { id: string; nome: string };
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  subtitulo?: string;
  acoes?: ReactNode;
};

const TEXTOS_FICHA = ['maestrias', 'pericias'] as const;
const TEXTO_ANOTACOES = ['anotacoes'] as const;

export function FichaCompleta({ personagem, tipoPersonagem, papel, email, subtitulo, acoes }: Props) {
  const [recarga, setRecarga] = useState(0);
  const podeVerFicha = papel === 'mestre' || tipoPersonagem === 'PC';

  const abas: AbaFicha[] = [
    {
      id: 'ficha',
      rotulo: 'Ficha',
      conteudo: (
        <>
          <section className="ficha-resumo ficha-resumo--com-imagem">
            <ImagemFichaOuPadrao personagemId={personagem.id} papel="retrato" />
            <div>
              <h2>Ficha</h2>
              <h3>{personagem.nome}</h3>
              {subtitulo && <p className="ficha-subtitulo">{subtitulo}</p>}
            </div>
          </section>
          {podeVerFicha && <ResumoAmeaca key={`ameaca-${recarga}`} personagemId={personagem.id} />}
          {tipoPersonagem === 'NPC' && papel === 'mestre' && (
            <PainelLiberacaoNpc personagemId={personagem.id} />
          )}
          {podeVerFicha && (
            <EditorCabecalho key={`cabecalho-${recarga}`} personagemId={personagem.id} />
          )}
          {podeVerFicha && (
            <EditorAtributos key={`atributos-${recarga}`} personagemId={personagem.id} />
          )}
          <EditorImagensFicha
            key={`imagens-${recarga}`}
            personagemId={personagem.id}
            tipoPersonagem={tipoPersonagem}
            papel={papel}
            email={email}
          />
          <EditorTextos
            key={`textos-${recarga}`}
            personagemId={personagem.id}
            email={email}
            papel={papel}
            tipos={TEXTOS_FICHA}
          />
          <EditorSecoes key={`secoes-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
          <EditorVersoes
            personagemId={personagem.id}
            onRestaurado={() => setRecarga((valor) => valor + 1)}
          />
        </>
      ),
    },
    {
      id: 'itens',
      rotulo: 'Itens',
      conteudo: <AbaItensFicha key={`itens-${recarga}`} personagemId={personagem.id} />,
    },
    {
      id: 'conhecimentos',
      rotulo: 'Conhecimentos',
      conteudo: <AbaConhecimentosFicha key={`conhecimentos-${recarga}`} personagemId={personagem.id} />,
    },
    {
      id: 'relacoes',
      rotulo: 'Relações',
      conteudo: <AbaRelacoesFicha key={`relacoes-${recarga}`} personagemId={personagem.id} />,
    },
    {
      id: 'anotacoes',
      rotulo: 'Anotações',
      conteudo: (
        <EditorTextos
          key={`anotacoes-${recarga}`}
          personagemId={personagem.id}
          email={email}
          papel={papel}
          tipos={TEXTO_ANOTACOES}
        />
      ),
    },
  ];

  if (papel === 'mestre') {
    abas.push({
      id: 'notas-mestre',
      rotulo: 'Notas do mestre',
      conteudo: <EditorNotasMestre key={`notas-${recarga}`} personagemId={personagem.id} />,
    });
  }

  return (
    <>
      {acoes}
      <AbasFicha abas={abas} />
    </>
  );
}
