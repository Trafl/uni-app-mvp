import { createClient } from 'npm:@supabase/supabase-js@2.52.0';
import { criarOuReutilizarMidia } from '../_shared/criarOuReutilizarMidia.ts';
import {
  DIMENSAO_MAXIMA_MINIATURA,
  TAMANHO_MAXIMO_IMAGEM_BYTES,
  TAMANHO_MAXIMO_MINIATURA_BYTES,
  validarImagemRecebida,
  validarMiniaturaRecebida,
} from '../_shared/validarImagem.ts';

const CABECALHOS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-retry-count',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const LIMITE_CORPO_BYTES = TAMANHO_MAXIMO_IMAGEM_BYTES
  + TAMANHO_MAXIMO_MINIATURA_BYTES
  + 128 * 1024;

type LeituraCorpo =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; motivo: 'limite' | 'leitura' };

class ErroPersistenciaMidia extends Error {
  constructor(mensagem: string, readonly status: number) {
    super(mensagem);
  }
}

function respostaJson(corpo: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CABECALHOS_CORS, 'Content-Type': 'application/json' },
  });
}

async function lerCorpoComLimite(request: Request): Promise<LeituraCorpo> {
  if (!request.body) return { ok: true, bytes: new Uint8Array() };

  const reader = request.body.getReader();
  const partes: Uint8Array[] = [];
  let tamanhoTotal = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      tamanhoTotal += value.byteLength;
      if (tamanhoTotal > LIMITE_CORPO_BYTES) {
        try {
          await reader.cancel();
        } catch (falha: unknown) {
          console.error('Não foi possível cancelar a leitura do upload acima do limite.', falha);
        }
        return { ok: false, motivo: 'limite' };
      }

      partes.push(value);
    }
  } catch (falha: unknown) {
    console.error('Falha ao ler o corpo do upload.', falha);
    return { ok: false, motivo: 'leitura' };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(tamanhoTotal);
  let offset = 0;
  for (const parte of partes) {
    bytes.set(parte, offset);
    offset += parte.byteLength;
  }
  return { ok: true, bytes };
}

function campoTexto(formulario: FormData, nome: string): string | null {
  const valores = formulario.getAll(nome);
  return valores.length === 1 && typeof valores[0] === 'string' ? valores[0] : null;
}

function lerEtiquetas(valor: string): string[] | null {
  let etiquetas: unknown;
  try {
    etiquetas = JSON.parse(valor);
  } catch {
    return null;
  }

  if (!Array.isArray(etiquetas) || etiquetas.some((etiqueta) => typeof etiqueta !== 'string')) return null;

  const resultado: string[] = [];
  const chaves = new Set<string>();
  for (const etiqueta of etiquetas) {
    const nome = etiqueta.trim();
    const chave = nome.toLocaleLowerCase('pt-BR');
    if (!nome || chaves.has(chave)) continue;
    chaves.add(chave);
    resultado.push(nome);
  }
  return resultado.length > 0 ? resultado : null;
}

function extensaoParaMime(mimeType: string): string | null {
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return null;
}

async function hashSha256(bytes: Uint8Array): Promise<string> {
  const resumo = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(resumo), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function tratarRequisicao(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: CABECALHOS_CORS });
  }
  if (request.method !== 'POST') {
    return respostaJson({ error: 'Método não permitido.' }, 405);
  }

  const url = Deno.env.get('SUPABASE_URL');
  const chavePublica = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const chaveSecreta = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !chavePublica || !chaveSecreta) {
    console.error('Variáveis necessárias para validar o upload não estão configuradas.');
    return respostaJson({ error: 'O serviço de upload não está configurado.' }, 500);
  }

  const autorizacao = request.headers.get('authorization') ?? '';
  const token = autorizacao.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respostaJson({ error: 'É necessário entrar na aplicação para enviar imagens.' }, 401);

  const supabaseUsuario = createClient(url, chavePublica, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data: sessao, error: erroSessao } = await supabaseUsuario.auth.getUser(token);
  if (erroSessao || !sessao.user?.email) {
    return respostaJson({ error: 'A sessão expirou ou não é válida.' }, 401);
  }

  const supabaseAdmin = createClient(url, chaveSecreta, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const email = sessao.user.email.toLowerCase();
  const { data: usuarioAutorizado, error: erroAutorizacao } = await supabaseAdmin
    .from('usuarios_autorizados')
    .select('email, papel')
    .eq('email', email)
    .maybeSingle();
  if (erroAutorizacao) {
    console.error('Falha ao conferir a lista de usuários autorizados.', erroAutorizacao.message);
    return respostaJson({ error: 'Não foi possível confirmar a autorização para enviar imagens.' }, 500);
  }
  if (!usuarioAutorizado) {
    return respostaJson({ error: 'Este usuário não está autorizado a enviar imagens.' }, 403);
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number.isFinite(Number(contentLength)) && Number(contentLength) > LIMITE_CORPO_BYTES) {
    return respostaJson({ error: 'A requisição excede o limite permitido para upload de imagens.' }, 413);
  }

  const corpo = await lerCorpoComLimite(request);
  if (!corpo.ok) {
    const status = corpo.motivo === 'limite' ? 413 : 400;
    const mensagem = corpo.motivo === 'limite'
      ? 'A requisição excede o limite permitido para upload de imagens.'
      : 'Não foi possível ler o arquivo enviado.';
    return respostaJson({ error: mensagem }, status);
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.startsWith('multipart/form-data;')) {
    return respostaJson({ error: 'Envie a imagem como formulário multipart.' }, 400);
  }

  let formulario: FormData;
  try {
    const requisicaoFormulario = new Request(request.url, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: new Blob([corpo.bytes]),
    });
    formulario = await requisicaoFormulario.formData();
  } catch (falha: unknown) {
    console.warn('Corpo multipart inválido.', falha);
    return respostaJson({ error: 'O formulário de upload está inválido.' }, 400);
  }

  const arquivos = formulario.getAll('file');
  if (arquivos.length !== 1 || !(arquivos[0] instanceof File)) {
    return respostaJson({ error: 'Envie exatamente um arquivo de imagem.' }, 400);
  }
  const arquivo = arquivos[0];
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) {
    return respostaJson({ error: 'A imagem ajustada excede o limite de 2 MB.' }, 413);
  }
  const miniaturas = formulario.getAll('thumbnail');
  if (miniaturas.length !== 1 || !(miniaturas[0] instanceof File)) {
    return respostaJson({ error: 'Envie exatamente uma miniatura da imagem.' }, 400);
  }
  const arquivoMiniatura = miniaturas[0];
  if (arquivoMiniatura.size > TAMANHO_MAXIMO_MINIATURA_BYTES) {
    return respostaJson({ error: 'A miniatura excede o limite de 128 KB.' }, 413);
  }

  const nome = campoTexto(formulario, 'nome')?.trim() ?? '';
  const etiquetasRaw = campoTexto(formulario, 'etiquetas');
  const tipoRaw = campoTexto(formulario, 'tipo');
  const etiquetas = etiquetasRaw === null ? null : lerEtiquetas(etiquetasRaw);
  if (!nome || !etiquetas || !tipoRaw || !['pixel_art', 'ilustracao', 'retrato'].includes(tipoRaw)) {
    return respostaJson({ error: 'Informe um nome, pelo menos uma etiqueta e um tipo válido para a imagem.' }, 400);
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await arquivo.arrayBuffer());
  } catch (falha: unknown) {
    console.error('Falha ao ler os bytes do arquivo de imagem.', falha);
    return respostaJson({ error: 'Não foi possível ler o arquivo de imagem.' }, 400);
  }

  const validacao = validarImagemRecebida(arquivo.name, arquivo.type, bytes);
  if (!validacao.ok) {
    const status = validacao.motivo === 'tamanho' ? 413 : validacao.motivo === 'formato' ? 415 : 422;
    return respostaJson({ error: validacao.mensagem }, status);
  }

  let bytesMiniatura: Uint8Array;
  try {
    bytesMiniatura = new Uint8Array(await arquivoMiniatura.arrayBuffer());
  } catch (falha: unknown) {
    console.error('Falha ao ler os bytes da miniatura.', falha);
    return respostaJson({ error: 'Não foi possível ler a miniatura.' }, 400);
  }

  const validacaoMiniatura = validarMiniaturaRecebida(
    arquivoMiniatura.name,
    arquivoMiniatura.type,
    bytesMiniatura,
  );
  if (!validacaoMiniatura.ok) {
    const status = validacaoMiniatura.motivo === 'tamanho'
      ? 413
      : validacaoMiniatura.motivo === 'formato'
        ? 415
        : 422;
    return respostaJson({ error: validacaoMiniatura.mensagem }, status);
  }
  if (
    validacaoMiniatura.imagem.largura > validacao.imagem.largura ||
    validacaoMiniatura.imagem.altura > validacao.imagem.altura ||
    validacaoMiniatura.imagem.largura > DIMENSAO_MAXIMA_MINIATURA ||
    validacaoMiniatura.imagem.altura > DIMENSAO_MAXIMA_MINIATURA
  ) {
    return respostaJson({ error: 'A miniatura não pode exceder as dimensões da imagem original.' }, 422);
  }

  let hash: string;
  try {
    hash = await hashSha256(bytes);
  } catch (falha: unknown) {
    console.error('Falha ao calcular o hash da imagem.', falha);
    return respostaJson({ error: 'Não foi possível preparar a imagem para armazenamento.' }, 500);
  }

  const buscarPorHash = async () => {
    const { data: existente, error: erroBusca } = await supabaseAdmin
      .from('midias')
      .select('id, largura, altura, caminho_miniatura, enviado_por')
      .eq('hash_conteudo', hash)
      .maybeSingle();
    if (erroBusca) {
      console.error('Falha ao consultar mídia pelo hash.', erroBusca.message);
      throw new ErroPersistenciaMidia('Não foi possível consultar a biblioteca de imagens.', 500);
    }
    return existente;
  };

  const criarMidia = async () => {
    const id = crypto.randomUUID();
    const caminhoStorage = `midias/${sessao.user.id}/${id}.${validacao.imagem.extensao}`;
    const caminhoMiniatura = `midias/miniaturas/${sessao.user.id}/${id}.${validacaoMiniatura.imagem.extensao}`;
    const { error: erroStorage } = await supabaseAdmin.storage
      .from('midias')
      .upload(caminhoStorage, new Blob([bytes], { type: validacao.imagem.mimeType }), {
        contentType: validacao.imagem.mimeType,
        upsert: false,
      });
    if (erroStorage) {
      console.error('Falha ao armazenar a imagem validada.', erroStorage.message);
      throw new ErroPersistenciaMidia('Não foi possível armazenar a imagem.', 502);
    }

    const { error: erroMiniatura } = await supabaseAdmin.storage
      .from('midias')
      .upload(caminhoMiniatura, new Blob([bytesMiniatura], { type: validacaoMiniatura.imagem.mimeType }), {
        contentType: validacaoMiniatura.imagem.mimeType,
        upsert: false,
      });
    if (erroMiniatura) {
      let limpezaOk = true;
      try {
        const { error: erroLimpeza } = await supabaseAdmin.storage.from('midias').remove([caminhoStorage]);
        if (erroLimpeza) {
          limpezaOk = false;
          console.error('Falha ao limpar imagem após erro no envio da miniatura.', erroLimpeza.message);
        }
      } catch (falha: unknown) {
        limpezaOk = false;
        console.error('Falha ao limpar imagem após erro no envio da miniatura.', falha);
      }
      console.error('Falha ao armazenar a miniatura validada.', erroMiniatura.message);
      throw new ErroPersistenciaMidia(
        limpezaOk
          ? 'Não foi possível armazenar a miniatura.'
          : 'Não foi possível armazenar a miniatura nem limpar o arquivo temporário.',
        502,
      );
    }

    const { error: erroRegistro } = await supabaseAdmin.from('midias').insert({
      id,
      caminho_storage: caminhoStorage,
      caminho_miniatura: caminhoMiniatura,
      hash_conteudo: hash,
      largura: validacao.imagem.largura,
      altura: validacao.imagem.altura,
      bytes: validacao.bytes,
      nome,
      etiquetas,
      tipo: tipoRaw,
      pixel_art_compartilhada: tipoRaw === 'pixel_art',
      enviado_por: email,
      bucket_id: 'midias',
    });
    if (erroRegistro) {
      let limpezaOk = true;
      try {
        const { error: erroLimpeza } = await supabaseAdmin.storage
          .from('midias')
          .remove([caminhoStorage, caminhoMiniatura]);
        if (erroLimpeza) {
          limpezaOk = false;
          console.error('Falha ao limpar arquivo após erro no registro.', erroLimpeza.message);
        }
      } catch (falha: unknown) {
        limpezaOk = false;
        console.error('Falha ao limpar arquivo após erro no registro.', falha);
      }

      console.error('Falha ao registrar metadados da imagem.', erroRegistro.message);
      if (erroRegistro.code === '23505' && limpezaOk) return { tipo: 'duplicada' as const };
      if (erroRegistro.code === '23505') {
        throw new ErroPersistenciaMidia('Não foi possível concluir o reaproveitamento da imagem.', 502);
      }
      throw new ErroPersistenciaMidia('Não foi possível registrar a imagem.', 500);
    }

    return {
      tipo: 'criada' as const,
      midia: {
        id,
        largura: validacao.imagem.largura,
        altura: validacao.imagem.altura,
        caminho_miniatura: caminhoMiniatura,
      },
    };
  };

  try {
    const resultado = await criarOuReutilizarMidia(buscarPorHash, criarMidia);
    if (
      resultado.reutilizada &&
      !resultado.midia.caminho_miniatura &&
      (resultado.midia.enviado_por === email || usuarioAutorizado.papel === 'mestre')
    ) {
      const caminhoMiniatura = `midias/miniaturas/${resultado.midia.id}.${validacaoMiniatura.imagem.extensao}`;
      const { error: erroUploadMiniatura } = await supabaseAdmin.storage
        .from('midias')
        .upload(caminhoMiniatura, new Blob([bytesMiniatura], { type: validacaoMiniatura.imagem.mimeType }), {
          contentType: validacaoMiniatura.imagem.mimeType,
          upsert: true,
        });
      if (erroUploadMiniatura) {
        console.error('Falha ao armazenar a miniatura de mídia existente.', erroUploadMiniatura.message);
        throw new ErroPersistenciaMidia('Não foi possível armazenar a miniatura da imagem existente.', 502);
      }

      const { data: atualizada, error: erroAtualizacao } = await supabaseAdmin
        .from('midias')
        .update({ caminho_miniatura: caminhoMiniatura })
        .eq('id', resultado.midia.id)
        .is('caminho_miniatura', null)
        .select('caminho_miniatura')
        .maybeSingle();
      if (erroAtualizacao) {
        console.error('Falha ao registrar miniatura de mídia existente.', erroAtualizacao.message);
        throw new ErroPersistenciaMidia('Não foi possível registrar a miniatura da imagem existente.', 500);
      }
      if (!atualizada) {
        const { data: concorrente, error: erroConcorrente } = await supabaseAdmin
          .from('midias')
          .select('caminho_miniatura')
          .eq('id', resultado.midia.id)
          .maybeSingle();
        if (erroConcorrente) {
          console.error('Falha ao confirmar a miniatura da mídia existente.', erroConcorrente.message);
          throw new ErroPersistenciaMidia('Não foi possível confirmar a miniatura da imagem existente.', 500);
        }
        if (concorrente?.caminho_miniatura !== caminhoMiniatura) {
          throw new ErroPersistenciaMidia('Não foi possível registrar a miniatura da imagem existente.', 500);
        }
      }
    }
    return respostaJson(
      { id: resultado.midia.id, largura: resultado.midia.largura, altura: resultado.midia.altura },
      resultado.reutilizada ? 200 : 201,
    );
  } catch (falha: unknown) {
    if (falha instanceof ErroPersistenciaMidia) {
      return respostaJson({ error: falha.message }, falha.status);
    }
    console.error('Falha inesperada ao criar ou reutilizar a mídia.', falha);
    return respostaJson({ error: 'Não foi possível registrar a imagem.' }, 500);
  }
}

Deno.serve(tratarRequisicao);
