import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  fraseDivisao,
  gravarMaximos,
  passaRecursos,
  ROTULO_RECURSO_DIVISAO,
  salvarDivisao,
  TODOS_ALVOS,
  type Divisao,
  type SentidoDivisao,
} from './divisaoVinculo';
import { RECURSOS_DIVISAO, type AlvoDivisao } from './regras/divisao';
import { CODIGOS_ATRIBUTO, DIVISAO_MAX } from './regras/tabelas';
import './DivisaoStatus.css';

const SENTIDOS: readonly { valor: SentidoDivisao; rotulo: string }[] = [
  { valor: 'recebe', rotulo: 'Recebe' },
  { valor: 'da', rotulo: 'Dá' },
  { valor: 'dois', rotulo: 'Os dois' },
];

type Lado = { id: string; nome: string };

type Props = {
  familiar: Lado;
  dono: Lado;
  divisao: Divisao;
  /** Depois de cada mudança gravada: a ficha refaz a conta. */
  onMudou: () => void;
};

/** A divisão de status, na ficha do familiar, só para o mestre (F17.10). Vale na hora. */
export function DivisaoStatus({ familiar, dono, divisao: inicial, onMudou }: Props) {
  const [divisao, setDivisao] = useState(inicial);
  const [porcentagem, setPorcentagem] = useState(String(inicial.porcentagem));
  const [erro, setErro] = useState<string | null>(null);
  // Um toque atrás do outro: grava um por vez, e só o último que ficou esperando.
  const gravada = useRef(inicial);
  const esperando = useRef<Divisao | null>(null);
  const gravando = useRef(false);
  const sentidos = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  const numero = /^\d+$/.test(porcentagem.trim()) ? Number(porcentagem) : 0;
  // Começa em 0, à espera da escolha: só vira erro depois de um valor escolhido.
  const intocada = divisao.porcentagem === 0 && porcentagem.trim() === '0';
  const porcentagemValida = intocada || (numero >= 1 && numero <= DIVISAO_MAX);

  async function mudar(campos: Partial<Divisao>) {
    const nova = { ...divisao, ...campos };
    setDivisao(nova);
    esperando.current = nova;
    if (gravando.current) return;
    gravando.current = true;
    setErro(null);
    try {
      while (esperando.current) {
        const proxima: Divisao = esperando.current;
        esperando.current = null;
        await salvarDivisao(familiar.id, proxima);
        gravada.current = proxima;
        // Quem passa Vida, Estamina ou PM precisa do máximo em dia no vínculo.
        await Promise.all([
          passaRecursos(proxima, 'familiar') && gravarMaximos(familiar.id),
          passaRecursos(proxima, 'dono') && gravarMaximos(dono.id),
        ]);
      }
    } catch (falha: unknown) {
      esperando.current = null;
      setDivisao(gravada.current);
      setPorcentagem(String(gravada.current.porcentagem));
      setErro(`Não foi possível salvar a divisão: ${falha instanceof Error ? falha.message : String(falha)}`);
    } finally {
      gravando.current = false;
      onMudou();
    }
  }

  function digitarPorcentagem(texto: string) {
    setPorcentagem(texto);
    const novo = /^\d+$/.test(texto.trim()) ? Number(texto) : 0;
    if (novo >= 1 && novo <= DIVISAO_MAX && novo !== divisao.porcentagem) void mudar({ porcentagem: novo });
  }

  // Escolha única: as setas trocam a opção, como num grupo de rádio.
  function aoTeclar(evento: KeyboardEvent, indice: number) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const proximo = (indice + passo + SENTIDOS.length) % SENTIDOS.length;
    sentidos.current[proximo]?.focus();
    void mudar({ sentido: SENTIDOS[proximo].valor });
  }

  const alternar = (alvo: AlvoDivisao) =>
    mudar({ alvos: TODOS_ALVOS.filter((a) => (a === alvo) !== divisao.alvos.includes(a)) });
  const botaoAlvo = (alvo: AlvoDivisao, rotulo: string) => (
    <button
      key={alvo}
      type="button"
      className="divisao__alvo"
      aria-pressed={divisao.alvos.includes(alvo)}
      onClick={() => void alternar(alvo)}
    >
      {rotulo}
    </button>
  );

  return (
    <section className="divisao moldura-joias" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Divisão de status</h2>
      <label className="chave">
        <span className="chave__texto">
          <span className="chave__nome">Divide status com quem acompanha</span>
          <span className="chave__ajuda" id={`${id}-ajuda`}>
            Só o mestre vê e muda. Vale na hora.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="chave__entrada"
          aria-label="Divide status com quem acompanha"
          aria-describedby={`${id}-ajuda`}
          checked={divisao.ligada}
          onChange={(evento) => void mudar({ ligada: evento.target.checked })}
        />
        <span className="chave__trilho" aria-hidden="true" />
      </label>
      {erro && <p className="divisao__erro" role="alert">{erro}</p>}

      {divisao.ligada && (
        <div className="divisao__opcoes">
          <label className="campo divisao__porcentagem">
            <span>Porcentagem (1 a {DIVISAO_MAX})</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={DIVISAO_MAX}
              step={1}
              value={porcentagem}
              aria-invalid={!porcentagemValida}
              aria-describedby={porcentagemValida ? undefined : `${id}-erro`}
              onChange={(evento) => digitarPorcentagem(evento.target.value)}
            />
          </label>
          {!porcentagemValida && (
            <p className="divisao__erro" id={`${id}-erro`} role="alert">
              Use um número inteiro de 1 a {DIVISAO_MAX}. A divisão continua em {divisao.porcentagem}%.
            </p>
          )}

          <div className="divisao__sentido">
            <span className="divisao__rotulo" id={`${id}-sentido`}>O familiar</span>
            <div className="divisao__trilho" role="radiogroup" aria-labelledby={`${id}-sentido`}>
              {SENTIDOS.map(({ valor, rotulo }, indice) => (
                <button
                  key={valor}
                  ref={(botao) => { sentidos.current[indice] = botao; }}
                  type="button"
                  role="radio"
                  aria-checked={divisao.sentido === valor}
                  tabIndex={divisao.sentido === valor ? 0 : -1}
                  onClick={() => divisao.sentido !== valor && void mudar({ sentido: valor })}
                  onKeyDown={(evento) => aoTeclar(evento, indice)}
                >
                  {rotulo}
                </button>
              ))}
            </div>
          </div>

          <div className="divisao__oque" role="group" aria-labelledby={`${id}-oque`}>
            <div className="divisao__oque-topo">
              <span className="divisao__rotulo" id={`${id}-oque`}>O que divide</span>
              <span className="divisao__atalhos">
                <button type="button" className="botao--secundario" onClick={() => void mudar({ alvos: TODOS_ALVOS })}>
                  Marcar tudo
                </button>
                <button type="button" className="botao--secundario" onClick={() => void mudar({ alvos: [] })}>
                  Limpar
                </button>
              </span>
            </div>
            <div className="divisao__alvos" role="group" aria-label="Atributos">
              {CODIGOS_ATRIBUTO.map((codigo) => botaoAlvo(codigo, codigo))}
            </div>
            <div className="divisao__alvos divisao__alvos--recursos" role="group" aria-label="Vida, Estamina e PM">
              {RECURSOS_DIVISAO.map((recurso) => botaoAlvo(recurso, ROTULO_RECURSO_DIVISAO[recurso]))}
            </div>
            <p className="chave__ajuda">
              Toque para marcar ou desmarcar. Vida, Estamina e PM entram pelo máximo de cada um e nascem desmarcados.
            </p>
          </div>

          <p className="divisao__resumo" role="status">
            {fraseDivisao(familiar.nome, dono.nome, divisao)}
          </p>
        </div>
      )}
    </section>
  );
}

/** O que o jogador lê da divisão: só a frase. Desligada, nada. */
export function DivisaoLeitura({ familiar, dono, divisao }: { familiar: string; dono: string; divisao: Divisao }) {
  if (!divisao.ligada) return null;
  return (
    <section className="divisao moldura-joias" aria-label="Divisão de status">
      <h2>Divisão de status</h2>
      <p>{fraseDivisao(familiar, dono, divisao)} Só o mestre muda a divisão.</p>
    </section>
  );
}
