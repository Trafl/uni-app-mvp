import { useId, useState, type ReactNode } from 'react';
import { filtrarPorNome, obterPagina, type ItemComNome } from '../../shared/paginacaoLista';
import { AbasSimples, type Aba as AbaUi } from '../../ui/Abas';
import { Estado } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import type { NomePixelArte } from '../../ui/pixelArte';
import { Secao } from '../../ui/Secao';
import './Itens.css';

export type ItemListavel = ItemComNome & {
  id: string;
  ativo: boolean;
  categoria: 'item' | 'equipamento';
};

type Aba = 'ativos' | 'inativos';

const ROTULOS_ABA: Record<Aba, string> = {
  ativos: 'Ativos',
  inativos: 'Inativos',
};

// Lista de itens com abas Ativos/Inativos, busca por nome e paginação de 20
// (F0.9/F4.9). Dentro da página, os itens seguem agrupados em Equipamentos e
// Itens, como nas listas da ficha e do armazém.
export function GradeItens<T extends ItemListavel>({
  itens,
  icone,
  renderizarItem,
}: {
  itens: readonly T[];
  // Ícone da lista vazia: o mesmo da tela onde a lista está.
  icone: NomePixelArte;
  renderizarItem: (item: T) => ReactNode;
}) {
  const [aba, setAba] = useState<Aba>('ativos');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  // A mesma lista pode aparecer duas vezes na tela (ficha e equipamentos):
  // o prefixo deixa únicos os ids das abas e dos painéis.
  const prefixo = `itens-${useId().replace(/:/g, '')}`;

  const daAba = itens.filter((item) => item.ativo === (aba === 'ativos'));
  const filtrados = filtrarPorNome(daAba, busca);
  const resultado = obterPagina(filtrados, pagina);

  function trocarAba(nova: Aba) {
    setAba(nova);
    setBusca('');
    setPagina(1);
  }

  function alterarBusca(valor: string) {
    setBusca(valor);
    setPagina(1);
  }

  const equipamentos = resultado.itens.filter((item) => item.categoria === 'equipamento');
  const comuns = resultado.itens.filter((item) => item.categoria === 'item');

  function grupo(titulo: string, lista: readonly T[]) {
    if (lista.length === 0) return null;
    return (
      <Secao titulo={titulo} nivelTitulo={3} variante="invisivel" className="aba-itens__categoria">
        <ul className="aba-itens__lista">
          {lista.map((item) => (
            <li key={item.id} className="aba-itens__item">
              {renderizarItem(item)}
            </li>
          ))}
        </ul>
      </Secao>
    );
  }

  const conteudo = (
    <>
      <label className="campo grade-itens__busca">
        <span>Buscar por nome</span>
        <input
          type="search"
          value={busca}
          onChange={(evento) => alterarBusca(evento.target.value)}
        />
      </label>
      {resultado.itens.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome={icone} tamanho={48} />}
          mensagem={busca ? 'Nenhum resultado encontrado.' : `Nenhum item ${aba}.`}
        />
      ) : (
        <>
          {grupo('Equipamentos', equipamentos)}
          {grupo('Itens', comuns)}
        </>
      )}
      {resultado.totalPaginas > 1 && (
        <nav className="grade-itens__paginacao" aria-label="Paginação">
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={resultado.pagina === 1}
            onClick={() => setPagina(resultado.pagina - 1)}
          >
            Anterior
          </button>
          <span>Página {resultado.pagina} de {resultado.totalPaginas}</span>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={resultado.pagina === resultado.totalPaginas}
            onClick={() => setPagina(resultado.pagina + 1)}
          >
            Próxima
          </button>
        </nav>
      )}
    </>
  );

  const abas: AbaUi[] = (Object.keys(ROTULOS_ABA) as Aba[]).map((valor) => ({
    id: `${prefixo}-${valor}`,
    rotulo: `${ROTULOS_ABA[valor]} (${itens.filter((item) => item.ativo === (valor === 'ativos')).length})`,
    conteudo,
  }));

  return (
    <div className="grade-itens">
      <AbasSimples
        abas={abas}
        ativa={`${prefixo}-${aba}`}
        onMudar={(id) => trocarAba(id.endsWith('inativos') ? 'inativos' : 'ativos')}
        variante="pills"
        tamanho="pequeno"
      />
    </div>
  );
}
