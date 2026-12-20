import { useState } from 'react';
import { salvarFichaSistema, type CamposEnergia, type FichaSistema } from './calculo';
import { OrbitasEnergia } from './OrbitasEnergia';

type Props = {
  personagemId: string;
  sistema: FichaSistema;
  onSalvo: (campos: Partial<CamposEnergia>) => void;
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

type Rascunho = {
  nivelEnergetico: string;
  categoria: string;
  tetoPm: string;
  excedentePm: string;
  pontosRefinamento: string;
  polaridade: string;
};

const CATEGORIAS = ['D', 'C', 'B', 'A', 'S'] as const;

function paraRascunho(s: FichaSistema): Rascunho {
  return {
    nivelEnergetico: String(s.nivel_energetico),
    categoria: s.categoria_energia,
    tetoPm: s.teto_pm === null ? '' : String(s.teto_pm),
    excedentePm: s.excedente_pm === null ? '' : String(s.excedente_pm),
    pontosRefinamento: String(s.pontos_refinamento),
    polaridade: s.polaridade,
  };
}

function inteiroOuNulo(texto: string): number | null {
  const t = texto.trim();
  if (t === '') return null;
  return Number.parseInt(t, 10);
}

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}


export function BlocoEnergia({ personagemId, sistema, onSalvo, readOnly = false, mostrarTitulo = true }: Props) {
  const [rascunho, setRascunho] = useState<Rascunho>(() => paraRascunho(sistema));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);


  const [sistemaCarregado, setSistemaCarregado] = useState(sistema);
  if (sistema !== sistemaCarregado) {
    setSistemaCarregado(sistema);
    setRascunho(paraRascunho(sistema));
  }


  function atualizar(campo: keyof Rascunho, valor: string) {
    if (readOnly) return;
    setSalvo(false);
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  async function handleSalvar() {
    if (readOnly) return;
    const nivel = Number.parseInt(rascunho.nivelEnergetico.trim(), 10);
    const pontos = Number.parseInt(rascunho.pontosRefinamento.trim(), 10);
    const teto = inteiroOuNulo(rascunho.tetoPm);
    const excedente = inteiroOuNulo(rascunho.excedentePm);
    if (!Number.isInteger(nivel) || nivel < 0 || nivel > 5) {
      setErro('Nível energético deve ser inteiro de 0 a 5.');
      return;
    }
    if (!Number.isInteger(pontos) || pontos < 0) {
      setErro('Pontos de refinamento deve ser inteiro maior ou igual a zero.');
      return;
    }
    if (![...CATEGORIAS].includes(rascunho.categoria as (typeof CATEGORIAS)[number])) {
      setErro('Categoria de energia inválida.');
      return;
    }
    setErro(null);
    setSalvando(true);
    const campos: Partial<CamposEnergia> = {
      nivel_energetico: nivel,
      categoria_energia: rascunho.categoria as FichaSistema['categoria_energia'],
      teto_pm: teto,
      excedente_pm: excedente,
      pontos_refinamento: pontos,
      polaridade: rascunho.polaridade,
    };
    try {
      await salvarFichaSistema(personagemId, campos);
      onSalvo(campos);
      setSalvo(true);
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    } finally {
      setSalvando(false);
    }
  }


  return (
    <section className="bloco-energia">
      {mostrarTitulo && <h2>Energia</h2>}
      <OrbitasEnergia
        nivel={sistema.nivel_energetico}
        categoria={sistema.categoria_energia}
        tetoPm={sistema.teto_pm}
        polaridade={sistema.polaridade}
      />
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Energia salva.</p>}
      <div className="recursos-grade">
        <label className="recurso-campo">
          <span>Nível energético (0–5)</span>
          <input type="text" inputMode="numeric" value={rascunho.nivelEnergetico}
            onChange={(e) => atualizar('nivelEnergetico', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Categoria</span>
          <select value={rascunho.categoria}
            onChange={(e) => atualizar('categoria', e.target.value)} disabled={readOnly}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="recurso-campo">
          <span>Teto de PM (vazio = não informado)</span>
          <input type="text" inputMode="numeric" value={rascunho.tetoPm}
            onChange={(e) => atualizar('tetoPm', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Excedente de PM (vazio = não informado)</span>
          <input type="text" inputMode="numeric" value={rascunho.excedentePm}
            onChange={(e) => atualizar('excedentePm', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Pontos de refinamento</span>
          <input type="text" inputMode="numeric" value={rascunho.pontosRefinamento}
            onChange={(e) => atualizar('pontosRefinamento', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Polaridade</span>
          <input type="text" value={rascunho.polaridade}
            onChange={(e) => atualizar('polaridade', e.target.value)} disabled={readOnly} />
        </label>
      </div>
      {!readOnly && (
        <button type="button" className="botao--primario" disabled={salvando} onClick={() => void handleSalvar()}>
          {salvando ? 'Salvando...' : 'Salvar energia'}
        </button>
      )}

    </section>
  );
}
