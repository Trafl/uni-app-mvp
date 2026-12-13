import { useEffect, useState } from 'react';
import { buscarImagensFicha, type PapelImagemFicha } from './imagensFicha';

type Props = {
  personagemId: string;
  papel: PapelImagemFicha;
};

function ImagemPadrao({ rotulo }: { rotulo: string }) {
  return (
    <svg
      className="imagem-ficha-padrao"
      viewBox="0 0 32 32"
      role="img"
      aria-label={rotulo}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx="4" fill="#dfe6f0" />
      <circle cx="16" cy="12" r="6" fill="#9fb0c6" />
      <path d="M6 30c1-8 5-12 10-12s9 4 10 12z" fill="#9fb0c6" />
    </svg>
  );
}

export function ImagemFichaVisual({ url, papel }: { url: string | null; papel: PapelImagemFicha }) {
  const classe =
    papel === 'icone'
      ? 'imagem-ficha imagem-ficha--icone'
      : 'imagem-ficha imagem-ficha--retrato';

  if (url) {
    return <img className={classe} src={url} alt="" />;
  }

  return (
    <span className={classe}>
      <ImagemPadrao rotulo="Imagem padrão da ficha" />
    </span>
  );
}

export function ImagemFichaOuPadrao({ personagemId, papel }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    buscarImagensFicha(personagemId)
      .then((imagens) => {
        if (!ativo) return;
        const imagem = imagens.find((item) => item.papel === papel);
        setUrl(imagem?.url ?? null);
      })
      .catch(() => {
        if (ativo) setUrl(null);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, papel]);

  if (carregando) {
    return <span className="imagem-ficha imagem-ficha--carregando" aria-hidden="true" />;
  }

  return <ImagemFichaVisual url={url} papel={papel} />;
}
