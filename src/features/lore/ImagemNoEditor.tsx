import { useState } from 'react';
import type { Papel } from '../auth/papel';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { UploadImagem } from '../imagens/UploadImagem';
import { enviarImagemValidada } from '../imagens/enviarImagemValidada';
import { definirImagemNo } from './lore';

type Modo = 'nenhum' | 'upload' | 'biblioteca';

// Editor de imagem do nó da lore (spec 7.9): pasta usa ícone pixel art de
// 32 × 32; documento usa capa de até 1600 px. Enviar ou escolher da
// biblioteca — trocar só muda nos_lore.midia_id, a mídia fica na biblioteca.
export function ImagemNoEditor({
  noId,
  tipo,
  temImagem,
  papel,
  email,
  aoMudar,
}: {
  noId: string;
  tipo: 'pasta' | 'documento';
  temImagem: boolean;
  papel: Papel;
  email: string;
  aoMudar: () => void;
}) {
  const [modo, setModo] = useState<Modo>('nenhum');
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const rotuloImagem = tipo === 'pasta' ? 'ícone' : 'capa';
  const ladoMaior = tipo === 'pasta' ? 32 : 1600;

  async function aplicar(midiaId: string | null) {
    setErro(null);
    setProcessando(true);
    try {
      await definirImagemNo(noId, midiaId);
      setModo('nenhum');
      aoMudar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setProcessando(false);
    }
  }

  return (
    <span className="imagem-no-editor">
      {modo === 'nenhum' && (
        <>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={processando}
            onClick={() => setModo('upload')}
          >
            {temImagem ? `Trocar ${rotuloImagem}` : rotuloImagem === 'ícone' ? 'Ícone' : 'Capa'}
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={processando}
            onClick={() => setModo('biblioteca')}
          >
            Biblioteca
          </button>
          {temImagem && (
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              disabled={processando}
              onClick={() => void aplicar(null)}
            >
              Remover {rotuloImagem}
            </button>
          )}
        </>
      )}
      {modo === 'nenhum' && erro && <span role="alert">{erro}</span>}

      {modo !== 'nenhum' && (
        <span className="imagem-no-editor__aberto">
          {modo === 'upload' ? (
            <UploadImagem
              ladoMaior={ladoMaior}
              tipoImagem="ilustracao"
              onEnviar={async (dados) => {
                const midiaId = await enviarImagemValidada(dados);
                await aplicar(midiaId);
              }}
            />
          ) : (
            <SeletorImagens
              email={email}
              papel={papel}
              onFechar={() => setModo('nenhum')}
              onSelecionar={(imagem) => void aplicar(imagem.id)}
            />
          )}
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={processando}
            onClick={() => setModo('nenhum')}
          >
            Cancelar
          </button>
          {processando && <span>Salvando...</span>}
          {erro && <span role="alert">{erro}</span>}
        </span>
      )}
    </span>
  );
}
