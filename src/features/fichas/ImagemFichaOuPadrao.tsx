import { useEffect, useState } from 'react';
import { buscarImagensFicha, type PapelImagemFicha } from './imagensFicha';

type Props = {
  personagemId: string;
  papel: PapelImagemFicha;
  tamanho?: 'pequeno' | 'medio' | 'grande';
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
      <rect width="32" height="32" rx="4" style={{ fill: 'var(--fundo-hover)' }} />
      <circle cx="16" cy="12" r="6" style={{ fill: 'var(--texto-suave)' }} />
      <path d="M6 30c1-8 5-12 10-12s9 4 10 12z" style={{ fill: 'var(--texto-suave)' }} />
    </svg>
  );
}

function classeComTamanho(papel: PapelImagemFicha, tamanho: Props['tamanho'] = 'medio') {
  const base = papel === 'icone' ? 'imagem-ficha imagem-ficha--icone' : 'imagem-ficha imagem-ficha--retrato';
  if (!tamanho || tamanho === 'medio') return base;
  return `${base} imagem-ficha--${tamanho}`;
}

export function ImagemFichaVisual({ url, papel, tamanho }: { url: string | null; papel: PapelImagemFicha; tamanho?: Props['tamanho'] }) {
  const classe = classeComTamanho(papel, tamanho);

  if (url) {
    return <img className={classe} src={url} alt="" />;
  }

  return (
    <span className={classe}>
      <ImagemPadrao rotulo="Imagem padrão da ficha" />
    </span>
  );
}

export function ImagemFichaOuPadrao({ personagemId, papel, tamanho }: Props) {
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

  return <ImagemFichaVisual url={url} papel={papel} tamanho={tamanho} />;
}
