import { supabase } from '../../shared/supabase';
import { ajustarImagem } from './ajustarImagem';
import type { DadosImagemParaEnvio } from './imagemUpload';

const EXTENSAO_POR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function respostaErroDoServidor(error: Error): Promise<Error> {
  const contexto: unknown = 'context' in error ? error.context : null;
  if (!(contexto instanceof Response)) return Promise.resolve(error);

  return contexto.clone().text().then((texto: string) => {
    try {
      const corpo: unknown = JSON.parse(texto);
      if (
        corpo &&
        typeof corpo === 'object' &&
        'error' in corpo &&
        typeof corpo.error === 'string'
      ) {
        return new Error(corpo.error);
      }
    } catch (falha: unknown) {
      if (!(falha instanceof SyntaxError)) throw falha;
    }
    return error;
  });
}

export async function enviarImagemValidada(dados: DadosImagemParaEnvio): Promise<string> {
  const extensao = EXTENSAO_POR_MIME[dados.blob.type];
  if (!extensao) throw new Error('Formato processado não aceito para envio.');

  const miniatura = await ajustarImagem(dados.blob, 160, dados.tipo === 'pixel_art');
  const extensaoMiniatura = EXTENSAO_POR_MIME[miniatura.blob.type];
  if (!extensaoMiniatura) throw new Error('Formato processado não aceito para a miniatura.');

  const formulario = new FormData();
  formulario.append(
    'file',
    new File([dados.blob], `imagem.${extensao}`, { type: dados.blob.type }),
  );
  formulario.append(
    'thumbnail',
    new File([miniatura.blob], `miniatura.${extensaoMiniatura}`, { type: miniatura.blob.type }),
  );
  formulario.append('nome', dados.nome);
  formulario.append('etiquetas', JSON.stringify(dados.etiquetas));
  formulario.append('tipo', dados.tipo);

  const { data, error } = await supabase.functions.invoke<{ id: string }>('validar-upload-imagem', {
    body: formulario,
  });
  if (error) throw await respostaErroDoServidor(error);
  if (!data || typeof data.id !== 'string') {
    throw new Error('O servidor não retornou o identificador da imagem.');
  }
  return data.id;
}
