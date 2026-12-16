import { strToU8, zipSync } from 'fflate';
import { supabase } from '../../shared/supabase';
import type { Papel } from '../auth/papel';
import { montarJsonBackup, type BackupJson } from './dados';
import { gerarMarkdowns, nomeArquivoImagem } from './markdown';

// F10.3 — monta o ZIP do backup: dados.json + .md da lore e dos
// conhecimentos + pasta imagens/ com tudo que o usuário pode ver (o
// RLS de `midias` já devolve só o visível). Imagens que falharem no
// download ficam de fora — o resto do backup não é abortado.

export type ResultadoBackup = {
  blob: Blob;
  backup: BackupJson;
  imagensBaixadas: number;
  imagensComErro: number;
};

export function nomeArquivoBackupZip(): string {
  const carimbo = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `backup-campanha-${carimbo}.zip`;
}

async function baixarImagem(
  midia: Record<string, unknown>,
): Promise<Uint8Array | null> {
  const bucket = String(midia.bucket_id ?? '');
  const caminho = String(midia.caminho_storage ?? '');
  if (!bucket || !caminho) return null;
  const { data, error } = await supabase.storage
    .from(bucket)
    .download(caminho);
  if (error || !data) return null;
  return new Uint8Array(await data.arrayBuffer());
}

export async function gerarBackupZip(papel: Papel): Promise<ResultadoBackup> {
  const backup = await montarJsonBackup(papel);
  const arquivos: Record<string, Uint8Array> = {
    'dados.json': strToU8(JSON.stringify(backup, null, 2)),
  };

  for (const markdown of gerarMarkdowns(backup.dados)) {
    arquivos[markdown.caminho] = strToU8(markdown.conteudo);
  }

  let imagensBaixadas = 0;
  let imagensComErro = 0;
  for (const midia of backup.dados['midias'] ?? []) {
    const nome = nomeArquivoImagem(midia);
    if (!nome) continue;
    const bytes = await baixarImagem(midia);
    if (bytes) {
      arquivos[nome] = bytes;
      imagensBaixadas += 1;
    } else {
      imagensComErro += 1;
    }
  }

  const zip = zipSync(arquivos, { level: 6 });
  return {
    blob: new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' }),
    backup,
    imagensBaixadas,
    imagensComErro,
  };
}

export async function baixarBackupZip(papel: Papel): Promise<ResultadoBackup> {
  const resultado = await gerarBackupZip(papel);
  const url = URL.createObjectURL(resultado.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivoBackupZip();
  link.click();
  URL.revokeObjectURL(url);
  return resultado;
}
