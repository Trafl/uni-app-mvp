import './RecursosBonus.css';
import { useState } from 'react';
import { salvarFichaSistema, type CamposEnergia, type EnergiaCalculada, type FichaSistema } from './calculo';
import { CORES_DE_PARTIDA, gravarCores, lerCores, mesmasCores, type CamposCores, type CoresEnergia } from './coresEnergia';
import { CoresEnergiaCampos } from './CoresEnergiaCampos';
import { estagioGalaxia, polaridadeGalaxia } from './galaxia';
import { OrbitasEnergia } from './OrbitasEnergia';
import { CATEGORIAS_ENERGIA } from './regras/tabelas';

type Props = {
  personagemId: string;
  sistema: FichaSistema;
  energia: EnergiaCalculada;
  onSalvo: (campos: Partial<CamposEnergia & CamposCores>) => void;
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
  /** Cores próprias: só na ficha de PC (F16.11) e na de familiar (F17.10). */
  comCores?: boolean;
};

type Rascunho = {
  nivelEnergetico: string;
  categoria: string;
  pontosRefinamento: string;
  polaridade: string;
};


function paraRascunho(s: FichaSistema): Rascunho {
  return {
    nivelEnergetico: String(s.nivel_energetico),
    categoria: s.categoria_energia,
    pontosRefinamento: String(s.pontos_refinamento),
    polaridade: s.polaridade,
  };
}

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}


export function BlocoEnergia({ personagemId, sistema, energia, onSalvo, readOnly = false, mostrarTitulo = true, comCores = false }: Props) {
  const [rascunho, setRascunho] = useState<Rascunho>(() => paraRascunho(sistema));
  const [cores, setCores] = useState<CoresEnergia | null>(() => lerCores(sistema));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);


  const [sistemaCarregado, setSistemaCarregado] = useState(sistema);
  if (sistema !== sistemaCarregado) {
    setSistemaCarregado(sistema);
    setRascunho(paraRascunho(sistema));
    setCores(lerCores(sistema));
  }


  function atualizar(campo: keyof Rascunho, valor: string) {
    if (readOnly) return;
    setSalvo(false);
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  const coresPendentes = comCores && !mesmasCores(cores, lerCores(sistema));

  function mudarCores(novas: CoresEnergia | null) {
    setSalvo(false);
    setCores(novas);
  }

  async function handleSalvar() {
    if (readOnly) return;
    const nivel = Number.parseInt(rascunho.nivelEnergetico.trim(), 10);
    const pontos = Number.parseInt(rascunho.pontosRefinamento.trim(), 10);
    if (!Number.isInteger(nivel) || nivel < 0 || nivel > 5) {
      setErro('Nível energético deve ser inteiro de 0 a 5.');
      return;
    }
    if (!Number.isInteger(pontos) || pontos < 0) {
      setErro('Pontos de refinamento deve ser inteiro maior ou igual a zero.');
      return;
    }
    if (!(CATEGORIAS_ENERGIA as readonly string[]).includes(rascunho.categoria)) {
      setErro('Categoria de energia inválida.');
      return;
    }
    setErro(null);
    setSalvando(true);
    const campos: Partial<CamposEnergia & CamposCores> = {
      nivel_energetico: nivel,
      categoria_energia: rascunho.categoria as FichaSistema['categoria_energia'],
      pontos_refinamento: pontos,
      polaridade: rascunho.polaridade,
      ...(coresPendentes ? gravarCores(cores) : {}),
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
        energia={energia}
        polaridade={sistema.polaridade}
        cores={comCores ? cores : null}
      />
      {comCores && !readOnly && (
        <CoresEnergiaCampos
          cores={cores}
          partida={CORES_DE_PARTIDA[polaridadeGalaxia(sistema.polaridade)]}
          semGalaxia={estagioGalaxia(sistema.categoria_energia) === 0}
          pendente={coresPendentes}
          onMudar={mudarCores}
        />
      )}
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Energia salva.</p>}
      <div className="recursos-grade">
        <label className="campo recurso-campo">
          <span>Nível energético (0–5)</span>
          <input type="text" inputMode="numeric" value={rascunho.nivelEnergetico}
            onChange={(e) => atualizar('nivelEnergetico', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>Categoria</span>
          <select value={rascunho.categoria}
            onChange={(e) => atualizar('categoria', e.target.value)} disabled={readOnly}>
            {CATEGORIAS_ENERGIA.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="campo recurso-campo">
          <span>Pontos de refinamento</span>
          <input type="text" inputMode="numeric" value={rascunho.pontosRefinamento}
            onChange={(e) => atualizar('pontosRefinamento', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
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
