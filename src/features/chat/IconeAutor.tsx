import { useEffect, useState } from 'react';
import { IconePixel } from '../../ui/IconePixel';
import { ImagemFichaVisual } from '../fichas/ImagemFichaOuPadrao';
import { buscarImagensFicha } from '../fichas/imagensFicha';
import { AUTOR_MESTRE, type AutorChat } from './chat';

// O mesmo personagem aparece muitas vezes na conversa: o endereço do ícone é
// pedido uma vez só. Vale menos que os 15 minutos do link assinado.
const VALIDADE_ICONE_MS = 10 * 60 * 1000;
const icones = new Map<string, { em: number; url: Promise<string | null> }>();

function buscarIcone(personagemId: string): Promise<string | null> {
  const guardado = icones.get(personagemId);
  if (guardado && Date.now() - guardado.em < VALIDADE_ICONE_MS) return guardado.url;
  const url = buscarImagensFicha(personagemId)
    .then((imagens) => imagens.find((imagem) => imagem.papel === 'icone')?.url ?? null)
    .catch(() => {
      // Sem rede: fica a imagem padrão, e a próxima mensagem tenta de novo.
      icones.delete(personagemId);
      return null;
    });
  icones.set(personagemId, { em: Date.now(), url });
  return url;
}

/** Decorativo: o nome de quem fala vem sempre escrito ao lado. */
export function IconeAutor({ autor, morto }: Pick<AutorChat, 'autor' | 'morto'>) {
  const mestre = autor === AUTOR_MESTRE;
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (mestre) return;
    let ativo = true;
    void buscarIcone(autor).then((endereco) => {
      if (ativo) setUrl(endereco);
    });
    return () => {
      ativo = false;
    };
  }, [autor, mestre]);

  const classe = mestre ? ' icone-autor--mestre' : morto ? ' icone-autor--morto' : '';
  return (
    <span className={`icone-autor${classe}`} aria-hidden="true">
      {mestre ? <IconePixel nome="estrela-polar" tamanho={32} /> : <ImagemFichaVisual url={url} papel="icone" />}
    </span>
  );
}
