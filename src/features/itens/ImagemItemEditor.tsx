import { useState } from 'react';
import type { Papel } from '../auth/papel';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { UploadImagem } from '../imagens/UploadImagem';
import { enviarImagemValidada } from '../imagens/enviarImagemValidada';
import { definirImagemItem } from './imagensItem';
import { MenuAcoes, type GrupoMenuAcoes } from '../../ui/MenuAcoes';

type Modo = 'nenhum' | 'upload' | 'biblioteca';

// Editor de imagem do item (spec 6.8): enviar ou escolher da biblioteca,
// lado maior de 128 px exibido em 32 × 32. Trocar mantém a mídia anterior
// na biblioteca — só o vínculo em itens.midia_id muda.
// As ações ficam no menu "⋯" do item (grupo Imagem), com grupos extras
// opcionais; o envio e a biblioteca abrem logo abaixo, como antes.
export function ImagemItemEditor({
  itemId,
  nomeItem,
  temImagem,
  papel,
  email,
  aoMudar,
  gruposExtras = [],
}: {
  itemId: string;
  nomeItem: string;
  temImagem: boolean;
  papel: Papel;
  email: string;
  aoMudar: () => void;
  gruposExtras?: GrupoMenuAcoes[];
}) {
  const [modo, setModo] = useState<Modo>('nenhum');
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aplicar(midiaId: string | null) {
    setErro(null);
    setProcessando(true);
    try {
      await definirImagemItem(itemId, midiaId);
      setModo('nenhum');
      aoMudar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setProcessando(false);
    }
  }

  return (
    <span className="acoes-item acoes-item--imagem">
      {modo === 'nenhum' && (
        <MenuAcoes
          rotulo={`Ações de ${nomeItem}`}
          titulo={nomeItem}
          subtitulo={itemId}
          grupos={[
            {
              titulo: 'Imagem',
              itens: [
                {
                  rotulo: temImagem ? 'Trocar imagem' : 'Enviar imagem',
                  desabilitado: processando,
                  aoEscolher: () => setModo('upload'),
                },
                {
                  rotulo: 'Escolher da biblioteca',
                  desabilitado: processando,
                  aoEscolher: () => setModo('biblioteca'),
                },
                temImagem && {
                  rotulo: 'Remover imagem',
                  perigo: true,
                  desabilitado: processando,
                  aoEscolher: () => void aplicar(null),
                },
              ],
            },
            ...gruposExtras,
          ]}
        />
      )}
      {modo === 'nenhum' && erro && <span role="alert">{erro}</span>}

      {modo !== 'nenhum' && (
        <span className="acoes-item acoes-item--aberto item-imagem__editor">
          {modo === 'upload' ? (
            <UploadImagem
              ladoMaior={128}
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
