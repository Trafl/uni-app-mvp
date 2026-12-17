import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { rotuloTextoFicha, type TipoTextoFicha } from './textosPersonagem';

type Props = {
  personagemId: string;
  tipo: Extract<TipoTextoFicha, 'maestrias' | 'pericias'>;
};

// Texto antigo de maestrias/perícias (v1.38), só leitura (spec 5.9).
export function TextoAntigo({ personagemId, tipo }: Props) {
  const [texto, setTexto] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('textos_personagem')
      .select('texto_md')
      .eq('personagem_id', personagemId)
      .eq('tipo', tipo)
      .maybeSingle()
      .then(({ data, error }) => {
        if (ativo && !error) setTexto(data?.texto_md ?? '');
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, tipo]);

  if (!texto || texto.trim() === '') return null;

  return (
    <details className="texto-antigo">
      <summary>Texto antigo — {rotuloTextoFicha(tipo).toLowerCase()}</summary>
      <MarkdownTexto>{texto}</MarkdownTexto>
    </details>
  );
}
