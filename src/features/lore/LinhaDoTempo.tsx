import { useState } from 'react';
import { obterPagina } from '../../shared/paginacaoLista';
import { Paginacao } from '../../shared/Paginacao';
import { Secao } from '../../ui/Secao';
import { Estado } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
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

  if (grupos.length === 0 && semData.length === 0) {
    return (
      <Estado
        tipo="vazio"
        titulo=""
        tamanho="pequeno"
        icone={<IconePixel nome="lore" tamanho={48} />}
        mensagem="Nenhum documento na linha do tempo ainda."
      />
    );
  }

  return (
    <div className="linha-tempo">
      {grupos.map((grupo) => (
        <Secao
          key={grupo.ano}
          titulo={grupo.ano < 0 ? `${grupo.ano} a.C.` : `${grupo.ano} d.C.`}
          nivelTitulo={3}
          variante="invisivel"
          className="linha-tempo__ano"
        >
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
                <span className="linha-tempo__alca" title="Arrastar para reordenar">
                  <IconePixel nome="alca-arrasto" tamanho={20} familia="lua" />
                </span>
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
        </Secao>
      ))}

      {semData.length > 0 && (
        <Secao
          titulo="Sem data"
          descricao="Documentos sem ano do mundo ficam aqui até o mestre preencher a data."
          nivelTitulo={3}
          variante="invisivel"
          className="linha-tempo__sem-data"
        >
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
        </Secao>
      )}
    </div>
  );
}
