import { useCallback, useEffect, useState } from 'react';
import type { Papel } from '../auth/papel';
import { SeletorImagens, type ImagemSelecionada } from '../imagens/SeletorImagens';
import { UploadImagem } from '../imagens/UploadImagem';
import { enviarImagemValidada } from '../imagens/enviarImagemValidada';
import { FAIXA_TAMANHO_RETRATO } from '../imagens/imagemUpload';
import {
  buscarImagensFicha,
  definirVisibilidadeImagemFicha,
  removerImagemFicha,
  salvarImagemFicha,
  type ImagemFicha,
  type PapelImagemFicha,
} from './imagensFicha';

type Props = {
  personagemId: string;
  tipoPersonagem: 'PC' | 'NPC';
  papel: Papel;
  email: string;
  // Falso dentro do pop-up "Imagens da ficha", que já mostra o título.
  mostrarTitulo?: boolean;
};

type ModoEdicao = 'nenhum' | 'upload' | 'biblioteca';

const ROTULOS: Record<PapelImagemFicha, { titulo: string; descricao: string }> = {
  icone: { titulo: 'Ícone', descricao: 'Até 128 px, exibido em 32 × 32.' },
  retrato: { titulo: 'Retrato', descricao: 'Lado maior de 128 a 1600 px, padrão 1080 px.' },
};

export function EditorImagensFicha({ personagemId, tipoPersonagem, papel, email, mostrarTitulo = true }: Props) {
  const [imagens, setImagens] = useState<ImagemFicha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState<Record<PapelImagemFicha, ModoEdicao>>({
    icone: 'nenhum',
    retrato: 'nenhum',
  });
  const [processando, setProcessando] = useState<PapelImagemFicha | null>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setImagens(await buscarImagensFicha(personagemId));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as imagens da ficha.');
    } finally {
      setCarregando(false);
    }
  }, [personagemId]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  function imagemDe(papelImagem: PapelImagemFicha): ImagemFicha | undefined {
    return imagens.find((imagem) => imagem.papel === papelImagem);
  }

  function setModo(papelImagem: PapelImagemFicha, modo: ModoEdicao) {
    setEditando((atual) => ({ ...atual, [papelImagem]: modo }));
  }

  async function aoEnviarUpload(papelImagem: PapelImagemFicha, midiaId: string) {
    await salvarImagemFicha(personagemId, papelImagem, midiaId);
    setModo(papelImagem, 'nenhum');
    await recarregar();
  }

  async function aoSelecionarBiblioteca(papelImagem: PapelImagemFicha, imagem: ImagemSelecionada) {
    setProcessando(papelImagem);
    setErro(null);
    try {
      await salvarImagemFicha(personagemId, papelImagem, imagem.id);
      setModo(papelImagem, 'nenhum');
      await recarregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível usar a imagem da biblioteca.');
    } finally {
      setProcessando(null);
    }
  }

  async function remover(papelImagem: PapelImagemFicha) {
    setProcessando(papelImagem);
    setErro(null);
    try {
      await removerImagemFicha(personagemId, papelImagem);
      await recarregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível remover a imagem.');
    } finally {
      setProcessando(null);
    }
  }

  async function alternarVisibilidade(papelImagem: PapelImagemFicha, visivel: boolean) {
    setErro(null);
    try {
      await definirVisibilidadeImagemFicha(personagemId, papelImagem, visivel);
      await recarregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível alterar a visibilidade.');
    }
  }

  const podeVerToggleNpc = tipoPersonagem === 'NPC' && papel === 'mestre';

  return (
    <section className="imagens-ficha" aria-label="Imagens da ficha">
      {mostrarTitulo && <h3>Imagens da ficha</h3>}
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {carregando && <p className="texto-suave" role="status">Carregando imagens...</p>}

      {!carregando && (['icone', 'retrato'] as const).map((papelImagem) => {
        const atual = imagemDe(papelImagem);
        const modo = editando[papelImagem];
        const ocupado = processando !== null;
        return (
          <article key={papelImagem} className="imagens-ficha__cartao">
            <div className="imagens-ficha__atual">
              {atual?.url ? (
                <img
                  className={papelImagem === 'icone' ? 'imagens-ficha__imagem imagens-ficha__imagem--icone' : 'imagens-ficha__imagem imagens-ficha__imagem--retrato'}
                  src={atual.url}
                  alt={atual.nome || ROTULOS[papelImagem].titulo}
                />
              ) : (
                <span className="imagens-ficha__vazio" aria-hidden="true">
                  Sem imagem
                </span>
              )}
              <div>
                <strong>{ROTULOS[papelImagem].titulo}</strong>
                <p className="texto-suave">{ROTULOS[papelImagem].descricao}</p>
                {atual && <p className="texto-suave">{atual.nome}</p>}
                {podeVerToggleNpc && atual && (
                  <label className="imagens-ficha__visivel">
                    <input
                      type="checkbox"
                      checked={atual.visivelAoJogador}
                      onChange={(evento) => void alternarVisibilidade(papelImagem, evento.target.checked)}
                    />
                    Visível ao jogador
                  </label>
                )}
              </div>
            </div>

            {modo === 'nenhum' && (
              <div className="imagens-ficha__acoes">
                <button type="button" disabled={ocupado} onClick={() => setModo(papelImagem, 'upload')}>
                  {atual ? 'Trocar enviando' : 'Enviar'}
                </button>
                <button type="button" disabled={ocupado} onClick={() => setModo(papelImagem, 'biblioteca')}>
                  {atual ? 'Trocar da biblioteca' : 'Escolher da biblioteca'}
                </button>
                {atual && (
                  <button
                    type="button"
                    className="botao--perigo"
                    disabled={ocupado}
                    onClick={() => void remover(papelImagem)}
                  >
                    {processando === papelImagem ? 'Removendo...' : 'Remover'}
                  </button>
                )}
              </div>
            )}

            {modo === 'upload' && (
              <div className="imagens-ficha__editor">
                <UploadImagem
                  ladoMaior={papelImagem === 'icone' ? 128 : FAIXA_TAMANHO_RETRATO.padrao}
                  tipoImagem={papelImagem === 'icone' ? 'ilustracao' : 'retrato'}
                  faixaTamanho={papelImagem === 'retrato' ? FAIXA_TAMANHO_RETRATO : undefined}
                  onEnviar={async (dados) => {
                    const midiaId = await enviarImagemValidada(dados);
                    await aoEnviarUpload(papelImagem, midiaId);
                  }}
                />
                <button type="button" onClick={() => setModo(papelImagem, 'nenhum')}>Cancelar</button>
              </div>
            )}

            {modo === 'biblioteca' && (
              <div className="imagens-ficha__editor">
                <SeletorImagens
                  email={email}
                  papel={papel}
                  onFechar={() => setModo(papelImagem, 'nenhum')}
                  onSelecionar={(imagem) => void aoSelecionarBiblioteca(papelImagem, imagem)}
                />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
