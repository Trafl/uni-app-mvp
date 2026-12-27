// Antes e depois de cada ficha com as contas do Códice (F17.9), a partir do
// backup do app (Sistema > Backup do mestre, o ZIP ou o JSON de dentro dele). Só lê
// o arquivo: não acessa o banco. O resultado tem dado real: grave fora do
// repositório.
//
//   npx vite-node scripts/relatorio-codice.ts <backup.zip> <saida.md> [Thorne,Icarus]
//
// O último argumento é a lista de fichas cuja HP base já traz os ciclos
// anteriores: a mesma de supabase/conversoes/f17_9_bases_codice.sql.
import { readFileSync, writeFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { relatorioCodice, type TabelasRelatorio } from './relatorioCodice';

const inicio = process.argv.findIndex((a) => /relatorio-codice(\.ts)?$/.test(a));
const [entrada, saida, prontas = 'Thorne'] = process.argv.slice(Math.max(inicio + 1, 2)).filter((a) => a !== '--');
if (!entrada || !saida) {
  console.error('Uso: npx vite-node scripts/relatorio-codice.ts <backup.zip> <saida.md> [Thorne,Icarus]');
  process.exit(1);
}

const bytes = readFileSync(entrada);
let texto: string | undefined;
if (entrada.toLowerCase().endsWith('.zip')) {
  const arquivos = unzipSync(new Uint8Array(bytes), { filter: (f) => f.name.endsWith('.json') });
  texto = Object.values(arquivos).map((b) => strFromU8(b)).find((c) => c.includes('"ficha_sistema"'));
} else {
  texto = bytes.toString('utf8');
}
if (!texto) throw new Error('Não achei o JSON das fichas neste backup.');

const backup = JSON.parse(texto) as { dados: TabelasRelatorio };
const { markdown, fichas } = relatorioCodice(backup.dados, prontas.split(',').map((n) => n.trim()).filter(Boolean));
writeFileSync(saida, markdown, 'utf8');
console.log(`${fichas} fichas em ${saida}`);
process.exit(0);
