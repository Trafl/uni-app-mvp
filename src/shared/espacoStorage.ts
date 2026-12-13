import { supabase } from './supabase';
import { formatarBytes } from '../features/imagens/imagemUpload';

export const LIMITE_STORAGE_BYTES = 1024 * 1024 * 1024; // 1 GB

export async function buscarEspacoUsadoStorage(): Promise<number> {
  const { data, error } = await supabase.rpc('espaco_usado_storage');
  if (error) throw error;
  return Number(data ?? 0);
}

export function formatarEspacoUsado(bytes: number): string {
  const usado = formatarBytes(bytes);
  const percentual = Math.min(100, Math.round((bytes / LIMITE_STORAGE_BYTES) * 100));
  return `${usado} de 1 GB usados (${percentual}%)`;
}
