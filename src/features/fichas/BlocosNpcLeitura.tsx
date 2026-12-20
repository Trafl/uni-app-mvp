import { MarkdownTexto } from '../texto/MarkdownTexto';
import { formatarDecimal, formatarInteiro, ROTULOS_BONUS, type VisaoCalculo } from './calculo';
import type { BonusFicha, FichaSistema } from './calculo';
import { EstrelasReset } from './EstrelasReset';
import {
  ROTULO_CAMINHO,
  ROTULO_RARIDADE,
  ROTULO_TIPO_MAESTRIA,
  textoProximoNivelMaestria,
  type CaminhoFicha,
  type MaestriaFicha,
  type PericiaFicha,
} from './maestriasPericias';
import { CAMINHOS_ENERGETICOS } from './maestriasPericias';
import './Personagens.css';

const DECIMAIS = new Set(['velocidade', 'reducao_fisica', 'reducao_magica']);
const SUFIXOS: Record<string, string> = {
  carga: ' kg',
  velocidade: ' m/s',
  reducao_fisica: '%',
  reducao_magica: '%',
};

function fmt(campo: string, valor: number | null): string {
  const base = DECIMAIS.has(campo) ? formatarDecimal(valor, 1) : formatarInteiro(valor);
  return valor === null ? base : `${base}${SUFIXOS[campo] ?? ''}`;
}

function atualOuMaximo(atual: number | null, maximo: number | null): string {
  return formatarInteiro(atual ?? maximo);
}

export function RecursosNpc({ sistema, visao }: { sistema: FichaSistema; visao: VisaoCalculo }) {
  const linha = (campo: string) => visao.linhas.find((l) => l.campo === campo)?.total ?? null;
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Recursos</h2>
      <dl className="ficha-npc-leitura__campos">
        <div className="ficha-npc-leitura__campo">
          <dt>Nível</dt>
          <dd>{sistema.nivel}</dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>Resets</dt>
          <dd>
            <EstrelasReset resets={sistema.resets} /> {sistema.resets}
          </dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>Classe</dt>
          <dd>{sistema.classe_tipo === 'magico' ? 'Mágico' : 'Físico'}</dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>HP</dt>
          <dd>
            {atualOuMaximo(sistema.hp_atual, linha('hp'))} / {formatarInteiro(linha('hp'))}
          </dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>Estamina</dt>
          <dd>
            {atualOuMaximo(sistema.estamina_atual, linha('estamina'))} /{' '}
            {formatarInteiro(linha('estamina'))}
          </dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>PM</dt>
          <dd>
            {atualOuMaximo(sistema.pm_atual, linha('pm'))} / {formatarInteiro(linha('pm'))}
          </dd>
        </div>
        {sistema.bonus_sorte > 0 && (
          <div className="ficha-npc-leitura__campo">
            <dt>Bônus de Sorte</dt>
            <dd>{sistema.bonus_sorte}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function PassivosNpc({ visao }: { visao: VisaoCalculo }) {
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Passivos</h2>
      <table className="tabela-passivos" tabIndex={0} aria-label="Passivos">
        <thead>
          <tr>
            <th>Campo</th>
            <th>Calculado</th>
            <th>Bônus</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Poder total</td>
            <td colSpan={3}>{formatarInteiro(visao.passivos.poderTotal)}</td>
          </tr>
          {visao.linhas.map((linha) => (
            <tr key={linha.campo}>
              <td>{linha.rotulo}</td>
              <td>{fmt(linha.campo, linha.calculado)}</td>
              <td>{linha.bonus === 0 ? '—' : fmt(linha.campo, linha.bonus)}</td>
              <td>{fmt(linha.campo, linha.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function BonusNpc({ bonus }: { bonus: readonly BonusFicha[] }) {
  if (bonus.length === 0) return null;
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Bônus</h2>
      <ul className="bonus-lista">
        {bonus.map((item) => (
          <li key={item.id} className="bonus-item">
            <span className="bonus-item__campo">
              {ROTULOS_BONUS[item.campo as keyof typeof ROTULOS_BONUS] ?? item.campo}
            </span>
            <span className="bonus-item__valor">
              {item.valor > 0 ? `+${item.valor}` : item.valor}
            </span>
            {item.nota && <span className="bonus-item__nota">{item.nota}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EnergiaNpc({ sistema, caminhos }: { sistema: FichaSistema; caminhos: CaminhoFicha[] }) {
  const comDados = caminhos.filter(
    (c) => c.nivel_dominio > 0 || c.anotacoes.trim() !== '',
  );
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Energia</h2>
      <dl className="ficha-npc-leitura__campos">
        <div className="ficha-npc-leitura__campo">
          <dt>Nível energético</dt>
          <dd>{sistema.nivel_energetico}</dd>
        </div>
        <div className="ficha-npc-leitura__campo">
          <dt>Categoria</dt>
          <dd>{sistema.categoria_energia}</dd>
        </div>
        {sistema.teto_pm !== null && (
          <div className="ficha-npc-leitura__campo">
            <dt>Teto de PM</dt>
            <dd>{formatarInteiro(sistema.teto_pm)}</dd>
          </div>
        )}
        {sistema.excedente_pm !== null && sistema.excedente_pm !== 0 && (
          <div className="ficha-npc-leitura__campo">
            <dt>Excedente de PM</dt>
            <dd>{formatarInteiro(sistema.excedente_pm)}</dd>
          </div>
        )}
        {sistema.pontos_refinamento > 0 && (
          <div className="ficha-npc-leitura__campo">
            <dt>Pontos de refinamento</dt>
            <dd>{formatarInteiro(sistema.pontos_refinamento)}</dd>
          </div>
        )}
        {sistema.polaridade.trim() !== '' && (
          <div className="ficha-npc-leitura__campo">
            <dt>Polaridade</dt>
            <dd>{sistema.polaridade}</dd>
          </div>
        )}
      </dl>
      {comDados.length > 0 && (
        <ul className="bonus-lista">
          {CAMINHOS_ENERGETICOS.map((caminho) => {
            const linha = caminhos.find((c) => c.caminho === caminho);
            if (!linha || (linha.nivel_dominio === 0 && linha.anotacoes.trim() === '')) return null;
            return (
              <li key={caminho} className="bonus-item">
                <span className="bonus-item__campo">
                  {ROTULO_CAMINHO[caminho] ?? caminho}
                </span>
                <span className="bonus-item__valor">Nv. {linha.nivel_dominio}</span>
                {linha.anotacoes.trim() !== '' && (
                  <span className="bonus-item__nota">{linha.anotacoes}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function MaestriasNpc({ maestrias }: { maestrias: MaestriaFicha[] }) {
  if (maestrias.length === 0) return null;
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Maestrias</h2>
      {maestrias.map((m) => (
        <article key={m.id} className="entrada-leitura">
          <h3>
            {m.nome}{' '}
            <small>
              {ROTULO_TIPO_MAESTRIA[m.tipo as keyof typeof ROTULO_TIPO_MAESTRIA] ?? m.tipo} ·{' '}
              {ROTULO_RARIDADE[m.raridade as keyof typeof ROTULO_RARIDADE] ?? m.raridade} · Nv.{' '}
              {m.nivel} · {m.atributo}
              {m.acoes_extras > 0 && ` · +${m.acoes_extras} ações/turno`}
            </small>
          </h3>
          <p className="texto-suave">
            {textoProximoNivelMaestria({
              tipo: m.tipo === 'reset' ? 'reset' : 'aprendizado',
              nivel: m.nivel,
              pontos: m.pontos,
            })}
          </p>
          {m.efeito_md.trim() !== '' && <MarkdownTexto>{m.efeito_md}</MarkdownTexto>}
        </article>
      ))}
    </section>
  );
}

export function PericiasNpc({ pericias }: { pericias: PericiaFicha[] }) {
  if (pericias.length === 0) return null;
  return (
    <section className="ficha-npc-leitura__secao">
      <h2>Perícias</h2>
      {pericias.map((p) => (
        <article key={p.id} className="entrada-leitura">
          <h3>
            {p.nome}{' '}
            <small>
              {p.nivel !== null && `Nv. ${p.nivel} · `}
              {p.atributo ?? ''}
              {p.custo.trim() !== '' && ` · Custo: ${p.custo}`}
            </small>
          </h3>
          {p.efeito_md.trim() !== '' && <MarkdownTexto>{p.efeito_md}</MarkdownTexto>}
        </article>
      ))}
    </section>
  );
}

