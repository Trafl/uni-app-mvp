import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Secao.css';
import './DialogoConfirmacao.css';

export type SaidaDialogo = {
  rotulo: string;
  // Texto do botão enquanto a ação corre.
  rotuloOcupado?: string;
  // Botão em vermelho, para o que apaga ou tira algo.
  perigo?: boolean;
  // Se falhar, a mensagem aparece no diálogo, que continua aberto.
  onConfirmar: () => void | Promise<void>;
};

type PropsBase = {
  aberto: boolean;
  titulo: ReactNode;
  // O que acontece se confirmar (parágrafos).
  children: ReactNode;
  rotuloCancelar?: string;
  // Cancelar, Esc, ou depois de confirmar com sucesso.
  onFechar: () => void;
};

// Um botão de confirmar, ao lado de Cancelar.
type PropsUmaSaida = PropsBase & {
  rotuloConfirmar: string;
  rotuloOcupado?: SaidaDialogo['rotuloOcupado'];
  perigo?: boolean;
  onConfirmar: SaidaDialogo['onConfirmar'];
  // Confirmação forte (F17.1): só confirma depois de digitar este nome.
  nomeParaConfirmar?: string;
  // O conteúdo tem campos: o foco começa no primeiro, e o Enter confirma.
  // Para recusar o que foi digitado, onConfirmar falha com a mensagem.
  formulario?: boolean;
  saidas?: undefined;
};

// Várias saídas de texto longo, uma embaixo da outra (F17.1). Vazia, o diálogo
// só explica algo: fica apenas o botão de fechar.
type PropsVariasSaidas = PropsBase & {
  saidas: SaidaDialogo[];
};

export type PropsDialogoConfirmacao = PropsUmaSaida | PropsVariasSaidas;

// Maiúsculas e espaços a mais não atrapalham.
export function nomeConfere(digitado: string, nome: string): boolean {
  const limpar = (texto: string) => texto.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  return limpar(digitado) === limpar(nome);
}

// Confirmação no visual do app (F17.5), com <dialog> nativo: showModal prende o
// foco e deixa o resto da página inerte, e Esc fecha. O foco começa em Cancelar
// e volta a quem abriu. Fora do body, um diálogo dentro de um item de lista
// herdaria a letra e o alinhamento dele; por isso o portal.
export function DialogoConfirmacao({ aberto, ...props }: PropsDialogoConfirmacao) {
  if (!aberto) return null;
  if (props.saidas) {
    const { saidas, ...resto } = props;
    return createPortal(<Conteudo {...resto} saidas={saidas} empilhadas={saidas.length > 0} />, document.body);
  }
  const { rotuloConfirmar, rotuloOcupado, perigo, onConfirmar, ...resto } = props;
  const saida = { rotulo: rotuloConfirmar, rotuloOcupado, perigo, onConfirmar };
  return createPortal(<Conteudo {...resto} saidas={[saida]} />, document.body);
}

type PropsConteudo = Omit<PropsBase, 'aberto'> & {
  saidas: SaidaDialogo[];
  empilhadas?: boolean;
  formulario?: boolean;
  nomeParaConfirmar?: string;
};

function Conteudo({
  titulo,
  children,
  rotuloCancelar = 'Cancelar',
  saidas,
  empilhadas = false,
  formulario = false,
  nomeParaConfirmar,
  onFechar,
}: PropsConteudo) {
  const ref = useRef<HTMLDialogElement>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);
  const campoRef = useRef<HTMLInputElement>(null);
  const montado = useRef(true);
  const id = useId().replace(/:/g, '');
  // Índice da saída em andamento.
  const [emAndamento, setEmAndamento] = useState<number | null>(null);
  const ocupado = emAndamento !== null;
  const [erro, setErro] = useState<string | null>(null);
  const [digitado, setDigitado] = useState('');
  const [erroNome, setErroNome] = useState<string | null>(null);
  const comForm = formulario || nomeParaConfirmar !== undefined;
  const liberado = nomeParaConfirmar === undefined || nomeConfere(digitado, nomeParaConfirmar);

  // useLayoutEffect: a limpeza roda antes de o elemento sair da página, e é o
  // close() que devolve o foco a quem abriu.
  useLayoutEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    // Nas saídas empilhadas, Cancelar não é o primeiro botão.
    const campo = formulario ? dialogo?.querySelector<HTMLElement>('input, select, textarea') : null;
    (campo ?? fecharRef.current)?.focus();
    return () => dialogo?.close();
    // Só ao abrir.
  }, []);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  async function confirmar(indice: number) {
    if (!liberado) {
      setErroNome(`O nome não confere. Digite ${nomeParaConfirmar}.`);
      campoRef.current?.focus();
      return;
    }
    setErro(null);
    setEmAndamento(indice);
    try {
      await saidas[indice].onConfirmar();
    } catch (falha: unknown) {
      if (!montado.current) return;
      setErro(falha instanceof Error ? falha.message : String(falha));
      setEmAndamento(null);
      return;
    }
    // A ação pode ter tirado da tela quem abriu o diálogo.
    if (montado.current) onFechar();
  }

  const botaoFechar = (
    <button
      key="fechar"
      ref={fecharRef}
      type="button"
      className={saidas.length > 0 ? 'botao--secundario' : 'botao--primario'}
      disabled={ocupado}
      onClick={onFechar}
    >
      {rotuloCancelar}
    </button>
  );
  const botoesSaida = saidas.map((saida, indice) => (
    <button
      key={saida.rotulo}
      type={comForm ? 'submit' : 'button'}
      className={(saida.perigo ?? true) ? 'botao--perigo' : 'botao--primario'}
      disabled={ocupado}
      // Não fica desabilitado de verdade: tocar antes da hora explica o que falta.
      aria-disabled={liberado ? undefined : true}
      onClick={comForm ? undefined : () => void confirmar(indice)}
    >
      {emAndamento === indice ? (saida.rotuloOcupado ?? saida.rotulo) : saida.rotulo}
    </button>
  ));

  const corpo = (
    <>
      {nomeParaConfirmar !== undefined && (
        <>
          <label className="campo dialogo__nome">
            <span>
              Para confirmar, digite o nome do personagem: <strong>{nomeParaConfirmar}</strong>
            </span>
            <input
              ref={campoRef}
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={digitado}
              disabled={ocupado}
              aria-invalid={erroNome ? true : undefined}
              aria-describedby={erroNome ? `${id}-erro-nome` : undefined}
              onChange={(evento) => {
                setDigitado(evento.target.value);
                if (nomeConfere(evento.target.value, nomeParaConfirmar)) setErroNome(null);
              }}
            />
          </label>
          {erroNome && (
            <p id={`${id}-erro-nome`} role="alert" className="dialogo__erro">
              {erroNome}
            </p>
          )}
        </>
      )}
      {erro && (
        <p role="alert" className="dialogo__erro">
          {erro}
        </p>
      )}
      <div className={`dialogo__botoes${empilhadas ? ' dialogo__botoes--pilha' : ''}`}>
        {empilhadas ? [...botoesSaida, botaoFechar] : [botaoFechar, ...botoesSaida]}
      </div>
    </>
  );

  const texto = (
    <div id={`${id}-texto`} className="dialogo__texto">
      {children}
    </div>
  );

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby={`${id}-titulo`}
      aria-describedby={formulario ? undefined : `${id}-texto`}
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
          {!formulario && texto}
          {!comForm ? (
            corpo
          ) : (
            <form
              noValidate
              onSubmit={(evento: FormEvent) => {
                evento.preventDefault();
                // O portal ainda repassa o evento a quem abriu o diálogo.
                evento.stopPropagation();
                void confirmar(0);
              }}
            >
              {formulario && texto}
              {corpo}
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
