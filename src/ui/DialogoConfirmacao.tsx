import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Secao.css';
import './DialogoConfirmacao.css';

export type PropsDialogoConfirmacao = {
  aberto: boolean;
  titulo: ReactNode;
  // O que acontece se confirmar (parágrafos).
  children: ReactNode;
  rotuloConfirmar: string;
  // Texto do botão enquanto a ação corre.
  rotuloOcupado?: string;
  rotuloCancelar?: string;
  // Botão em vermelho, para o que apaga ou tira algo.
  perigo?: boolean;
  // Se falhar, a mensagem aparece no diálogo, que continua aberto.
  onConfirmar: () => void | Promise<void>;
  // Cancelar, Esc, ou depois de confirmar com sucesso.
  onFechar: () => void;
};

// Confirmação no visual do app (F17.5), com <dialog> nativo: showModal prende o
// foco e deixa o resto da página inerte, e Esc fecha. O foco começa em Cancelar
// e volta a quem abriu. Fora do body, um diálogo dentro de um item de lista
// herdaria a letra e o alinhamento dele; por isso o portal.
export function DialogoConfirmacao({ aberto, ...props }: PropsDialogoConfirmacao) {
  if (!aberto) return null;
  return createPortal(<Conteudo {...props} />, document.body);
}

function Conteudo({
  titulo,
  children,
  rotuloConfirmar,
  rotuloOcupado,
  rotuloCancelar = 'Cancelar',
  perigo = true,
  onConfirmar,
  onFechar,
}: Omit<PropsDialogoConfirmacao, 'aberto'>) {
  const ref = useRef<HTMLDialogElement>(null);
  const montado = useRef(true);
  const id = useId().replace(/:/g, '');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // useLayoutEffect: a limpeza roda antes de o elemento sair da página, e é o
  // close() que devolve o foco a quem abriu.
  useLayoutEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  async function confirmar() {
    setErro(null);
    setOcupado(true);
    try {
      await onConfirmar();
    } catch (falha: unknown) {
      if (!montado.current) return;
      setErro(falha instanceof Error ? falha.message : String(falha));
      setOcupado(false);
      return;
    }
    // A ação pode ter tirado da tela quem abriu o diálogo.
    if (montado.current) onFechar();
  }

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onCancel={(evento) => {
        // Quem fecha é o estado de quem abriu; no meio da ação, nem o Esc.
        evento.preventDefault();
        if (!ocupado) onFechar();
      }}
      onClose={() => {
        // O navegador pode fechar sem perguntar (Esc repetido).
        if (ref.current?.open) return;
        if (ocupado) ref.current?.showModal();
        else onFechar();
      }}
    >
      <div className="dialogo__caixa moldura-joias">
        <div className="dialogo__corpo">
          <h2 id={`${id}-titulo`} className="dialogo__titulo">
            {titulo}
          </h2>
          <div id={`${id}-texto`} className="dialogo__texto">
            {children}
          </div>
          {erro && (
            <p role="alert" className="dialogo__erro">
              {erro}
            </p>
          )}
          <div className="dialogo__botoes">
            <button type="button" className="botao--secundario" disabled={ocupado} onClick={onFechar}>
              {rotuloCancelar}
            </button>
            <button
              type="button"
              className={perigo ? 'botao--perigo' : 'botao--primario'}
              disabled={ocupado}
              onClick={() => void confirmar()}
            >
              {ocupado ? (rotuloOcupado ?? rotuloConfirmar) : rotuloConfirmar}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
