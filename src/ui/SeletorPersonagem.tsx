import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { buscarOpcoes, type OpcaoPersonagem } from './buscaPersonagem';
import './SeletorPersonagem.css';

export type { OpcaoPersonagem } from './buscaPersonagem';

export type PropsSeletorPersonagem = {
  rotulo: string;
  /** Deixa o rótulo só para o leitor de tela. */
  rotuloOculto?: boolean;
  opcoes: readonly OpcaoPersonagem[];
  /** Id do escolhido; vazio = ninguém. */
  valor: string;
  onMudar: (id: string) => void;
  dica?: string;
  obrigatorio?: boolean;
  desabilitado?: boolean;
  className?: string;
  /** Quando a lista não é só de personagens. */
  textos?: { nenhum: string; lista: string };
};

const TEXTOS = { nenhum: 'Nenhum personagem encontrado.', lista: 'Personagens encontrados' };

// Campo com busca para escolher um personagem (F17.8), no padrão combobox com
// lista: o foco fica sempre no campo, e as setas só mudam a opção marcada.
// A lista abre por cima do que vem depois, sem empurrar nada.
export function SeletorPersonagem({
  rotulo,
  rotuloOculto = false,
  opcoes,
  valor,
  onMudar,
  dica = 'Digite o nome',
  obrigatorio,
  desabilitado,
  className,
  textos = TEXTOS,
}: PropsSeletorPersonagem) {
  const id = useId();
  const idLista = `${id}-lista`;
  // O que foi digitado desde a última escolha; null = mostra o escolhido.
  const [digitado, setDigitado] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  const [marcada, setMarcada] = useState(-1);
  const popupRef = useRef<HTMLDivElement>(null);

  const escolhido = opcoes.find((opcao) => opcao.id === valor);
  const { visiveis, resto } = buscarOpcoes(opcoes, digitado ?? '');
  const aviso =
    visiveis.length === 0
      ? textos.nenhum
      : resto > 0
        ? `Mais ${resto}: continue digitando.`
        : null;

  // Perto do fim da tela, a página rola o bastante para a lista aparecer. Com a
  // lista aberta, isso se repete quando ela cresce ou quando algo que ainda
  // carregava empurra o campo para baixo.
  useEffect(() => {
    const popup = popupRef.current;
    if (!aberta || !popup) return;
    const mostrar = () => popup.scrollIntoView({ block: 'nearest' });
    mostrar();
    const observador = new ResizeObserver(mostrar);
    observador.observe(document.body);
    observador.observe(popup);
    return () => observador.disconnect();
  }, [aberta]);

  useEffect(() => {
    if (marcada >= 0) {
      popupRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }
  }, [marcada]);

  function abrir(indice = -1) {
    setAberta(true);
    setMarcada(indice);
  }

  function fechar() {
    setAberta(false);
    setMarcada(-1);
  }

  function digitar(texto: string) {
    setDigitado(texto);
    // Texto mudado não vale mais como escolha: evita confirmar o anterior.
    if (valor) onMudar('');
    abrir();
  }

  function escolher(opcao: OpcaoPersonagem) {
    setDigitado(null);
    onMudar(opcao.id);
    fechar();
  }

  function teclar(evento: KeyboardEvent<HTMLInputElement>) {
    const ultima = visiveis.length - 1;
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      abrir(aberta ? Math.min(marcada + 1, ultima) : Math.min(0, ultima));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      abrir(aberta && marcada >= 0 ? Math.max(marcada - 1, 0) : ultima);
    } else if (evento.key === 'Enter' && aberta) {
      // Com a lista aberta, o Enter escolhe e nunca envia o formulário.
      evento.preventDefault();
      const opcao = visiveis[marcada] ?? (visiveis.length === 1 ? visiveis[0] : undefined);
      if (opcao) escolher(opcao);
    } else if (evento.key === 'Escape' && aberta) {
      // O primeiro Esc fecha só a lista; o segundo, o diálogo em volta.
      evento.preventDefault();
      evento.stopPropagation();
      fechar();
    }
  }

  return (
    <div className={`campo seletor-personagem${className ? ` ${className}` : ''}`}>
      <label htmlFor={id} className={rotuloOculto ? 'seletor-personagem__oculto' : undefined}>
        {rotulo}
      </label>
      <div className="seletor-personagem__caixa">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={aberta}
          aria-controls={aberta ? idLista : undefined}
          aria-autocomplete="list"
          aria-activedescendant={aberta && marcada >= 0 ? `${idLista}-${marcada}` : undefined}
          autoComplete="off"
          placeholder={dica}
          required={obrigatorio}
          disabled={desabilitado}
          value={digitado ?? escolhido?.nome ?? ''}
          onChange={(evento) => digitar(evento.target.value)}
          // Abre ao tocar ou digitar, e não só por receber o foco.
          onClick={(evento) => {
            if (aberta) return;
            if (digitado === null) evento.currentTarget.select();
            abrir();
          }}
          onBlur={fechar}
          onKeyDown={teclar}
        />
        {aberta && (
          // Sem o preventDefault, tocar na lista tiraria o foco do campo, e
          // ela fecharia antes da escolha.
          <div ref={popupRef} className="seletor-personagem__popup" onMouseDown={(evento) => evento.preventDefault()}>
            <ul id={idLista} role="listbox" aria-label={textos.lista}>
              {visiveis.map((opcao, indice) => (
                <li
                  key={opcao.id}
                  id={`${idLista}-${indice}`}
                  role="option"
                  aria-selected={indice === marcada}
                  className="seletor-personagem__opcao"
                  onClick={() => escolher(opcao)}
                >
                  <span className="seletor-personagem__nome">{opcao.nome}</span>{' '}
                  <span className="seletor-personagem__tipo">
                    {opcao.tipo}
                    {opcao.detalhe && ` · ${opcao.detalhe}`}
                  </span>
                </li>
              ))}
            </ul>
            {aviso && <p className="seletor-personagem__aviso" aria-hidden="true">{aviso}</p>}
          </div>
        )}
        {/* Sempre na página: leitor de tela só anuncia mudança em região que já existe. */}
        <span className="seletor-personagem__oculto" role="status">
          {aberta && [visiveis.length > 0 && `${visiveis.length} na lista.`, aviso].filter(Boolean).join(' ')}
        </span>
      </div>
    </div>
  );
}
