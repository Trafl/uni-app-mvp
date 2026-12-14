// Itens (spec 6): ID aleatório de 10 caracteres, gerado no cliente e
// validado no banco (itens.id: text check '^[A-Za-z0-9]{10}$', primary key).

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function gerarIdItem(): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let id = '';
  for (const byte of bytes) {
    id += ALFABETO[byte % ALFABETO.length];
  }
  return id;
}
