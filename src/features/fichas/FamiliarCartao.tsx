import { useState, type FormEvent } from 'react';
import { EstadoCarregando } from '../../ui/Estado';
import { AneisRecursos } from './AneisRecursos';
import { AtalhoRecursos } from './AtalhoRecursos';
import type { RecursoAjuste } from './ajusteRapido';
import type { VisaoCalculo } from './calculo';
import { ajustarRecursoFamiliar, mudarAfinidadeFamiliar, type Familiar } from './familiares';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { OqueVinculoDa } from './OqueVinculoDa';
import { PilulaRaca } from './PilulaRaca';
import { SeloMorto } from './SeloMorto';
import { useRecursosFicha } from './useRecursosFicha';
import { CoracoesENota } from './VinculoFicha';
import './CabecalhoFicha.css';
import './Familiares.css';

type Props = {
  familiar: Familiar;
  donoId: string;
  donoNome: string;
  /** A conta da ficha do dono: o que ela recebe deste familiar. */
  visaoDono: VisaoCalculo | null;
  podeAjustar: boolean;
  podeMudarAfinidade: boolean;
  onAbrir: () => void;
  onMudou: () => void;
};

export function idBotaoAbrir(familiarId: string): string {
  return `abrir-familiar-${familiarId}`;
}

// Cartão de um familiar na aba Familiares (spec 5.14).
export function FamiliarCartao({
  familiar,
  donoId,
  donoNome,
  visaoDono,
  podeAjustar,
  podeMudarAfinidade,
  onAbrir,
  onMudou,
}: Props) {
  const { sistema, maximos, erro, definirAtual } = useRecursosFicha(familiar.id);
  const [novaAfinidade, setNovaAfinidade] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroAfinidade, setErroAfinidade] = useState<string | null>(null);
  const icone = <ImagemFichaOuPadrao personagemId={familiar.id} papel="icone" />;

  async function gravar(recurso: RecursoAjuste, valor: number) {
    await ajustarRecursoFamiliar(familiar.id, recurso, valor);
    definirAtual(recurso, valor);
  }

  async function salvarAfinidade(evento: FormEvent) {
    evento.preventDefault();
    setErroAfinidade(null);
    setSalvando(true);
    try {
      await mudarAfinidadeFamiliar(donoId, familiar.id, Number(novaAfinidade));
      setNovaAfinidade(null);
      onMudou();
    } catch (falha: unknown) {
      setErroAfinidade(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="familiar moldura-joias">
      <div className="familiar__topo">
        {familiar.ativo ? icone : <span className="imagem-morto">{icone}</span>}
        <div>
          <h3 className="familiar__nome">{familiar.nome}</h3>
          <div className="familiar__detalhes">
            {!familiar.ativo && <SeloMorto />}
            {sistema && <span className="cabecalho-ficha__nivel">Nível {sistema.nivel}</span>}
            {sistema && <PilulaRaca raca={sistema.raca} />}
          </div>
        </div>
      </div>

      <div className="familiar__vinculo">
        <div className="familiar__vinculo-topo">
          <span>Vínculo</span>
          {podeMudarAfinidade && novaAfinidade === null && (
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              aria-label={`Mudar a afinidade com ${familiar.nome}`}
              onClick={() => setNovaAfinidade(String(familiar.afinidade ?? 5))}
            >
              Mudar afinidade
            </button>
          )}
        </div>
        <CoracoesENota afinidade={familiar.afinidade} nota={familiar.nota} />
        {novaAfinidade !== null && (
          <form className="familiar__editar" onSubmit={(evento) => void salvarAfinidade(evento)}>
            <label className="campo">
              <span>Afinidade (1 a 10)</span>
              <SelectAfinidade valor={novaAfinidade} onMudar={setNovaAfinidade} />
            </label>
            <button type="submit" className="botao--primario botao--pequeno" disabled={salvando}>
              Salvar
            </button>
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              disabled={salvando}
              onClick={() => setNovaAfinidade(null)}
            >
              Cancelar
            </button>
          </form>
        )}
        {erroAfinidade && <p className="familiar__erro" role="alert">{erroAfinidade}</p>}
      </div>

      {sistema && maximos ? (
        <>
          <div className="familiar__recursos">
            <AneisRecursos sistema={sistema} maximos={maximos} de={familiar.nome} />
          </div>
          {podeAjustar && (
            <AtalhoRecursos
              className="familiar__ajuste"
              de={familiar.nome}
              sistema={sistema}
              maximos={maximos}
              gravar={gravar}
            />
          )}
        </>
      ) : erro ? (
        <p className="familiar__erro" role="alert">{erro}</p>
      ) : (
        <EstadoCarregando mensagem="Carregando..." />
      )}

      <OqueVinculoDa familiar={familiar} dono={donoNome} visao={visaoDono} />

      <div className="familiar__pe">
        <button
          id={idBotaoAbrir(familiar.id)}
          type="button"
          className="botao--secundario"
          aria-label={`Abrir a ficha de ${familiar.nome}`}
          onClick={onAbrir}
        >
          Abrir ficha
        </button>
      </div>
    </div>
  );
}

export function SelectAfinidade({ valor, onMudar }: { valor: string; onMudar: (valor: string) => void }) {
  return (
    <select value={valor} onChange={(evento) => onMudar(evento.target.value)}>
      {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
}
