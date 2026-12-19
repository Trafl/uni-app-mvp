import { useEffect, useState } from 'react';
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
  readOnly?: boolean;
  /** Sobe quando a ficha muda em outro lugar (versão restaurada): busca de novo. */
  recarga?: number;
};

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

/** Doze caminhos energéticos, com nível de domínio e anotações (spec de interface 5.2, painel `caminhos`). */
export function EditorCaminhos({ personagemId, readOnly = false, recarga }: Props) {
  const [caminhos, setCaminhos] = useState<Record<CaminhoCodigo, RascunhoCaminho> | null>(null);
  const [caminhosExistentes, setCaminhosExistentes] = useState<Set<CaminhoCodigo>>(new Set());
  const [erroCaminhos, setErroCaminhos] = useState<string | null>(null);
  const [salvandoCaminhos, setSalvandoCaminhos] = useState(false);
  const [salvoCaminhos, setSalvoCaminhos] = useState(false);
  const [tentativaCaminhos, setTentativaCaminhos] = useState(0);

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
  }, [personagemId, tentativaCaminhos, recarga]);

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
    <section className="editor-caminhos">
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
