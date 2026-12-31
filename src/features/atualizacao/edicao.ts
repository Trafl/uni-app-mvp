// O que a pessoa está fazendo e uma troca de versão perderia (F21.5). Vale para a tela
// toda, sem cada formulário avisar: guarda o valor de cada campo ao entrar nele e
// compara com o de agora. Campo que saiu da tela não conta.

type Campo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const TIPOS_SEM_TEXTO = new Set(['search', 'checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'hidden']);

const iniciais = new Map<Campo, string>();

function campoDeTexto(alvo: EventTarget | null): Campo | null {
  if (alvo instanceof HTMLTextAreaElement || alvo instanceof HTMLSelectElement) return alvo;
  if (alvo instanceof HTMLInputElement && !TIPOS_SEM_TEXTO.has(alvo.type)) return alvo;
  return null;
}

function valorDe(campo: Campo): string {
  // Escolher um arquivo tira o app da tela: basta o seletor ter sido aberto.
  return campo instanceof HTMLInputElement && campo.type === 'file' ? 'arquivo' : campo.value;
}

/** Começa a acompanhar os campos. Devolve como parar. */
export function acompanharEdicao(): () => void {
  const aoEntrar = (evento: Event) => {
    const campo = campoDeTexto(evento.target);
    if (!campo || iniciais.has(campo)) return;
    const arquivo = campo instanceof HTMLInputElement && campo.type === 'file';
    if (arquivo && evento.type !== 'click') return;
    iniciais.set(campo, arquivo ? '' : campo.value);
  };
  document.addEventListener('focusin', aoEntrar, true);
  document.addEventListener('click', aoEntrar, true);
  return () => {
    document.removeEventListener('focusin', aoEntrar, true);
    document.removeEventListener('click', aoEntrar, true);
    iniciais.clear();
  };
}

/** Há campo mudado, ou uma janela aberta por cima da tela. */
export function haEdicaoAberta(): boolean {
  for (const campo of iniciais.keys()) {
    if (!campo.isConnected) iniciais.delete(campo);
  }
  if ([...iniciais].some(([campo, inicial]) => valorDe(campo) !== inicial)) return true;
  return document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') !== null;
}
