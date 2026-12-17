import { useState } from 'react';
import { obterPagina } from '../../shared/paginacaoLista';
import { Paginacao } from '../../shared/Paginacao';
import {
  aplicarPosicionamento,
  calcularPosicionamento,
  textoDataNo,
  type NoLore,
} from './lore';

// Linha do tempo da lore (spec 7.10, F6.7/F6.8): documentos com ano_mundo
// ordenados por ano e posição fracionária; "sem data" fica em lista separada
// até o mestre preencher o ano. Arrastar um evento muda só a posição dele
// (ou redistribui o ano quando as posições ficam apertadas).

export function LinhaDoTempo({
  eventos,
  semData,
  onData,
  onConteudo,
  onExecutar,
}: {
  eventos: NoLore[];
  semData: NoLore[];
  onData: (no: NoLore) => void;
  onConteudo: (no: NoLore) => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [arrastado, setArrastado] = useState<string | null>(null);
  const [sobre, setSobre] = useState<{ id: string; lado: 'antes' | 'depois' } | null>(null);
  const [paginaSemData, setPaginaSemData] = useState(1);
  const paginaSemDataResultado = obterPagina(semData, paginaSemData);

  // Agrupa por ano mantendo a ordem já calculada.
  const grupos: { ano: number; itens: NoLore[] }[] = [];
  for (const evento of eventos) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.ano === evento.ano_mundo) {
      ultimo.itens.push(evento);
    } else {
      grupos.push({ ano: evento.ano_mundo ?? 0, itens: [evento] });
    }
  }

  function soltarAlvo(alvo: NoLore, lado: 'antes' | 'depois') {
    if (!arrastado || arrastado === alvo.id) return;
    const arrastadoNo = eventos.find((n) => n.id === arrastado);
    if (!arrastadoNo || arrastadoNo.ano_mundo !== alvo.ano_mundo) return;
    const doAno = eventos.filter((n) => n.ano_mundo === alvo.ano_mundo);
    const atualizacoes = calcularPosicionamento(arrastado, alvo.id, lado, doAno);
    if (atualizacoes.length === 0) return;
    onExecutar(() => aplicarPosicionamento(atualizacoes));
  }

  return (
    <div className="linha-tempo">
      {grupos.map((grupo) => (
        <section key={grupo.ano} className="linha-tempo__ano">
          <h3>{grupo.ano < 0 ? `${grupo.ano} a.C.` : `${grupo.ano} d.C.`}</h3>
          <ul className="linha-tempo__lista">
            {grupo.itens.map((evento) => (
              <li
                key={evento.id}
                className={
                  sobre?.id === evento.id && arrastado
                    ? `linha-tempo__evento linha-tempo__evento--sobre-${sobre.lado}`
                    : 'linha-tempo__evento'
                }
                draggable
                onDragStart={() => setArrastado(evento.id)}
                onDragEnd={() => {
                  setArrastado(null);
                  setSobre(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  const caixa = e.currentTarget.getBoundingClientRect();
                  const lado = e.clientY < caixa.top + caixa.height / 2 ? 'antes' : 'depois';
                  setSobre({ id: evento.id, lado });
                }}
                onDragLeave={() => setSobre((s) => (s?.id === evento.id ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  soltarAlvo(evento, sobre?.id === evento.id ? sobre.lado : 'antes');
                  setArrastado(null);
                  setSobre(null);
                }}
              >
                <span className="linha-tempo__alca" aria-hidden="true" title="Arrastar para reordenar">⋮⋮</span>
                <button
                  type="button"
                  className="linha-tempo__titulo"
                  onClick={() => onConteudo(evento)}
                >
                  {evento.titulo}
                </button>
                <span className="linha-tempo__data">{textoDataNo(evento) || evento.ano_mundo}</span>
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  onClick={() => onData(evento)}
                >
                  Data
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {semData.length > 0 && (
        <section className="linha-tempo__sem-data">
          <h3>Sem data</h3>
          <p className="texto-suave">
            Documentos sem ano do mundo ficam aqui até o mestre preencher a data.
          </p>
          <ul className="linha-tempo__lista">
            {paginaSemDataResultado.itens.map((evento) => (
              <li key={evento.id} className="linha-tempo__evento">
                <button
                  type="button"
                  className="linha-tempo__titulo"
                  onClick={() => onConteudo(evento)}
                >
                  {evento.titulo}
                </button>
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  onClick={() => onData(evento)}
                >
                  Definir data
                </button>
              </li>
            ))}
          </ul>
          <Paginacao
            pagina={paginaSemDataResultado.pagina}
            totalPaginas={paginaSemDataResultado.totalPaginas}
            aoMudar={setPaginaSemData}
          />
        </section>
      )}
    </div>
  );
}
