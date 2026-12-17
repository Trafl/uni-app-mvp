import { useEffect, useState } from 'react';
import { salvarFichaSistema, type CamposEnergia, type FichaSistema } from './calculo';
import {
  apagarCaminho,
  buscarCaminhos,
  CAMINHOS_ENERGETICOS,
  ROTULO_CAMINHO,
  salvarCaminho,
  type CaminhoCodigo,
  type CaminhoFicha,
} from './maestriasPericias';

type Props = {
  personagemId: string;
  sistema: FichaSistema;
  onSalvo: (campos: Partial<CamposEnergia>) => void;
  readOnly?: boolean;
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

type RascunhoCaminho = { nivel: string; anotacoes: string };

function paraRascunhoCaminhos(linhas: CaminhoFicha[]): Record<CaminhoCodigo, RascunhoCaminho> {
  const mapa = Object.fromEntries(
    CAMINHOS_ENERGETICOS.map((c) => [c, { nivel: '', anotacoes: '' }]),
  ) as Record<CaminhoCodigo, RascunhoCaminho>;
  for (const linha of linhas) {
    if ((CAMINHOS_ENERGETICOS as readonly string[]).includes(linha.caminho)) {
      mapa[linha.caminho as CaminhoCodigo] = {
        nivel: String(linha.nivel_dominio),
        anotacoes: linha.anotacoes,
      };
    }
  }
  return mapa;
}

export function BlocoEnergia({ personagemId, sistema, onSalvo, readOnly = false }: Props) {
  const [rascunho, setRascunho] = useState<Rascunho>(() => paraRascunho(sistema));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  const [caminhos, setCaminhos] = useState<Record<CaminhoCodigo, RascunhoCaminho> | null>(null);
  const [caminhosExistentes, setCaminhosExistentes] = useState<Set<CaminhoCodigo>>(new Set());
  const [erroCaminhos, setErroCaminhos] = useState<string | null>(null);
  const [salvandoCaminhos, setSalvandoCaminhos] = useState(false);
  const [salvoCaminhos, setSalvoCaminhos] = useState(false);
  const [tentativaCaminhos, setTentativaCaminhos] = useState(0);

  const [sistemaCarregado, setSistemaCarregado] = useState(sistema);
  if (sistema !== sistemaCarregado) {
    setSistemaCarregado(sistema);
    setRascunho(paraRascunho(sistema));
  }

  useEffect(() => {
    let ativo = true;
    setCaminhos(null);
    setErroCaminhos(null);
    buscarCaminhos(personagemId)
      .then((linhas) => {
        if (!ativo) return;
        setCaminhos(paraRascunhoCaminhos(linhas));
        setCaminhosExistentes(
          new Set(
            linhas
              .map((l) => l.caminho)
              .filter((c): c is CaminhoCodigo =>
                (CAMINHOS_ENERGETICOS as readonly string[]).includes(c),
              ),
          ),
        );
      })
      .catch((falha: unknown) => {
        if (ativo) setErroCaminhos(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, tentativaCaminhos]);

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

  function alterarCaminho(caminho: CaminhoCodigo, campo: keyof RascunhoCaminho, valor: string) {
    if (readOnly) return;
    setSalvoCaminhos(false);
    setCaminhos((atual) =>
      atual ? { ...atual, [caminho]: { ...atual[caminho], [campo]: valor } } : atual,
    );
  }

  async function handleSalvarCaminhos() {
    if (readOnly) return;
    if (!caminhos) return;
    setErroCaminhos(null);
    const invalidos = CAMINHOS_ENERGETICOS.filter((c) => {
      const nivel = caminhos[c].nivel.trim();
      return nivel !== '' && !/^\d+$/.test(nivel);
    });
    if (invalidos.length > 0) {
      setErroCaminhos(`Nível de domínio inválido em: ${invalidos.map((c) => ROTULO_CAMINHO[c]).join(', ')}.`);
      return;
    }
    setSalvandoCaminhos(true);
    try {
      for (const [ordem, caminho] of CAMINHOS_ENERGETICOS.entries()) {
        const r = caminhos[caminho];
        const nivel = r.nivel.trim() === '' ? 0 : Number.parseInt(r.nivel, 10);
        const anotacoes = r.anotacoes;
        if (nivel > 0 || anotacoes.trim() !== '') {
          await salvarCaminho(personagemId, caminho, { nivel_dominio: nivel, anotacoes, ordem });
        } else if (caminhosExistentes.has(caminho)) {
          await apagarCaminho(personagemId, caminho);
        }
      }
      const linhas = await buscarCaminhos(personagemId);
      setCaminhos(paraRascunhoCaminhos(linhas));
      setCaminhosExistentes(
        new Set(
          linhas
            .map((l) => l.caminho)
            .filter((c): c is CaminhoCodigo =>
              (CAMINHOS_ENERGETICOS as readonly string[]).includes(c),
            ),
        ),
      );
      setSalvoCaminhos(true);
    } catch (falha: unknown) {
      setErroCaminhos(mensagemErro(falha));
    } finally {
      setSalvandoCaminhos(false);
    }
  }

  return (
    <section className="bloco-energia">
      <h2>Energia</h2>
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

      <h3>Caminhos energéticos</h3>
      <p className="texto-suave">Preencha o nível de domínio e anotações dos caminhos do personagem. Cada caminho aparece uma vez.</p>
      {erroCaminhos && <p role="alert">{erroCaminhos}</p>}
      {salvoCaminhos && <p role="status">Caminhos salvos.</p>}
      {caminhos === null && !erroCaminhos && <p className="texto-suave">Carregando caminhos...</p>}
      {caminhos !== null && (
        <>
          <div className="caminhos-grade">
            {CAMINHOS_ENERGETICOS.map((caminho) => (
              <div key={caminho} className="caminho-item">
                <span className="caminho-item__nome">{ROTULO_CAMINHO[caminho]}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={caminhos[caminho].nivel}
                  placeholder="Nível"
                  aria-label={`Nível de domínio de ${ROTULO_CAMINHO[caminho]}`}
                  onChange={(e) => alterarCaminho(caminho, 'nivel', e.target.value)}
                  disabled={readOnly}
                />
                <input
                  type="text"
                  value={caminhos[caminho].anotacoes}
                  placeholder="Anotações"
                  aria-label={`Anotações de ${ROTULO_CAMINHO[caminho]}`}
                  onChange={(e) => alterarCaminho(caminho, 'anotacoes', e.target.value)}
                  disabled={readOnly}
                />
              </div>
            ))}
          </div>
          {!readOnly && (
            <button
              type="button"
              className="botao--primario"
              disabled={salvandoCaminhos}
              onClick={() => void handleSalvarCaminhos()}
            >
              {salvandoCaminhos ? 'Salvando...' : 'Salvar caminhos'}
            </button>
          )}
        </>
      )}
      {erroCaminhos && (
        <button className="botao--pequeno" type="button" onClick={() => setTentativaCaminhos((v) => v + 1)}>
          Tentar novamente
        </button>
      )}
    </section>
  );
}
