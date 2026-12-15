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
import { EditorCabecalho } from './EditorCabecalho';
import { FichaCalculo } from './FichaCalculo';
import { EditorMaestrias } from './EditorMaestrias';
import { EditorPericias } from './EditorPericias';
import { EquipamentosAtivos } from './EquipamentosAtivos';
import { ColaDeMesa } from './ColaDeMesa';
import { EditorNotasMestre } from './EditorNotasMestre';
import { PainelLiberacaoNpc } from './PainelLiberacaoNpc';
import { PainelLiberacaoPc } from './PainelLiberacaoPc';
import { CitadoEm } from '../links/CitadoEm';
import { ResumoAmeaca } from './ResumoAmeaca';
import { SeletorPcReferencia } from './CorAmeaca';
import type { Papel } from '../auth/papel';

type Props = {
  personagem: { id: string; nome: string };
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  subtitulo?: string;
  acoes?: ReactNode;
  // Referência de cor de ameaça do mestre (spec 5.8); ignorada para jogador.
  referenciaAmeacaId?: string;
  onReferenciaAmeacaChange?: (id: string) => void;
};

const TEXTO_ANOTACOES = ['anotacoes'] as const;

export function FichaCompleta({
  personagem,
  tipoPersonagem,
  papel,
  email,
  subtitulo,
  acoes,
  referenciaAmeacaId,
  onReferenciaAmeacaChange,
}: Props) {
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
          {podeVerFicha && (
            <>
              {papel === 'mestre' && onReferenciaAmeacaChange && (
                <SeletorPcReferencia valor={referenciaAmeacaId ?? ''} onChange={onReferenciaAmeacaChange} />
              )}
              <ResumoAmeaca
                key={`ameaca-${recarga}`}
                personagemId={personagem.id}
                referenciaId={referenciaAmeacaId}
              />
            </>
          )}
          {tipoPersonagem === 'NPC' && papel === 'mestre' && (
            <PainelLiberacaoNpc personagemId={personagem.id} />
          )}
          {tipoPersonagem === 'PC' && <PainelLiberacaoPc personagemId={personagem.id} />}
          {podeVerFicha && (
            <EditorCabecalho key={`cabecalho-${recarga}`} personagemId={personagem.id} />
          )}
          {podeVerFicha && (
            <FichaCalculo key={`calculo-${recarga}`} personagemId={personagem.id} />
          )}
          <EditorImagensFicha
            key={`imagens-${recarga}`}
            personagemId={personagem.id}
            tipoPersonagem={tipoPersonagem}
            papel={papel}
            email={email}
          />
          {podeVerFicha && (
            <EditorMaestrias
              personagemId={personagem.id}
              tipoPersonagem={tipoPersonagem}
              onMudou={() => setRecarga((valor) => valor + 1)}
            />
          )}
          {podeVerFicha && (
            <EditorPericias personagemId={personagem.id} tipoPersonagem={tipoPersonagem} />
          )}
          {podeVerFicha && <EquipamentosAtivos personagemId={personagem.id} />}
          <ColaDeMesa />
          <EditorSecoes key={`secoes-${recarga}`} personagemId={personagem.id} email={email} papel={papel} />
          {tipoPersonagem === 'PC' && (papel === 'jogador' || papel === 'mestre') && (
            <CitadoEm personagemId={personagem.id} />
          )}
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
      conteudo: (
        <AbaItensFicha
          key={`itens-${recarga}`}
          personagemId={personagem.id}
          podeEditar={papel === 'jogador' && tipoPersonagem === 'PC'}
          podeTransferir={papel === 'jogador' && tipoPersonagem === 'PC'}
          podeRetirar={papel === 'mestre'}
          podeAlternarAtivo={papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC')}
          podeMarcarVisivel={papel === 'mestre' && tipoPersonagem === 'NPC'}
          papel={papel}
          email={email}
        />
      ),
    },
    {
      id: 'conhecimentos',
      rotulo: 'Conhecimentos',
      conteudo: (
        <AbaConhecimentosFicha
          key={`conhecimentos-${recarga}`}
          personagemId={personagem.id}
          papel={papel}
          email={email}
        />
      ),
    },
    {
      id: 'relacoes',
      rotulo: 'Relações',
      conteudo: (
        <AbaRelacoesFicha
          key={`relacoes-${recarga}`}
          personagemId={personagem.id}
          podeEditar={papel === 'mestre' || tipoPersonagem === 'PC'}
          email={email}
          nomePersonagem={personagem.nome}
          papel={papel}
          referenciaAmeacaId={referenciaAmeacaId}
        />
      ),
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
