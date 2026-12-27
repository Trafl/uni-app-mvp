import { useState } from 'react';
import { Abas, AbasSimples, type Aba } from '../Abas';
import { DialogoConfirmacao } from '../DialogoConfirmacao';
import { Estado, EstadoCarregando } from '../Estado';
import { Gaveta, useGaveta } from '../Gaveta';
import { Parcela, Parcelas } from '../Parcela';
import { Secao } from '../Secao';
import { SeletorPersonagem, type OpcaoPersonagem } from '../SeletorPersonagem';
import { ListaPaginada, LISTA_INICIAL, type FiltroLista } from '../../shared/ListaPaginada';

// Componentes de seção (UI.3) na página de amostra, para conferência visual e
// para os testes de teclado, aria e reduced-motion (tests/e2e/componentes.spec.ts).

const ABAS: Aba[] = [
  { id: 'amostra-sol', rotulo: 'Sol', conteudo: <p>Conteúdo da aba Sol.</p> },
  { id: 'amostra-lua', rotulo: 'Lua', conteudo: <p>Conteúdo da aba Lua.</p> },
  { id: 'amostra-eclipse', rotulo: 'Eclipse', conteudo: <p>Eclipse.</p>, desabilitada: true },
  { id: 'amostra-estrelas', rotulo: 'Estrelas', conteudo: <p>Conteúdo da aba Estrelas.</p> },
];

const ABAS_SIMPLES: Aba[] = [
  { id: 'simples-a', rotulo: 'Primeira', conteudo: <p>Painel da primeira.</p> },
  { id: 'simples-b', rotulo: 'Segunda', conteudo: <p>Painel da segunda.</p> },
  { id: 'simples-c', rotulo: 'Terceira', conteudo: <p>Painel da terceira.</p> },
];

const PERSONAGENS: OpcaoPersonagem[] = [
  { id: 'mirela', nome: 'Capitã Mirela', tipo: 'NPC' },
  { id: 'calla', nome: 'Irmã Calla', tipo: 'NPC', detalhe: 'ligado a Lyra' },
  { id: 'cassiano', nome: 'Cassiano', tipo: 'PC' },
  { id: 'cadmo', nome: 'Cadmo', tipo: 'PC', detalhe: 'morto' },
  { id: 'carmim', nome: 'Carmim', tipo: 'NPC' },
  { id: 'escama', nome: 'Escama', tipo: 'NPC' },
  { id: 'lyra', nome: 'Lyra', tipo: 'PC' },
];

const FILTROS: FiltroLista<OpcaoPersonagem>[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'pcs', rotulo: 'PCs', aceita: (personagem) => personagem.tipo === 'PC' },
  { id: 'npcs', rotulo: 'NPCs', aceita: (personagem) => personagem.tipo === 'NPC' },
];

export function AmostraComponentes() {
  const [simples, setSimples] = useState('simples-a');
  const gaveta = useGaveta();
  const [personagem, setPersonagem] = useState('');
  const [lista, setLista] = useState(LISTA_INICIAL);
  const [dialogo, setDialogo] = useState(false);
  const [tentativas, setTentativas] = useState(0);

  return (
    <section aria-labelledby="amostra-componentes" data-amostra="componentes">
      <h2 id="amostra-componentes">Componentes</h2>

      <h3>Abas</h3>
      <div data-amostra="abas">
        <Abas abas={ABAS} />
      </div>

      <h3>Abas simples (controladas)</h3>
      <div data-amostra="abas-simples">
        <AbasSimples abas={ABAS_SIMPLES} ativa={simples} onMudar={setSimples} variante="pills" />
      </div>

      <h3>Seção expansível</h3>
      <Secao titulo="Anotações do mestre" descricao="Seção que recolhe." recolhivel>
        <p>Conteúdo da seção.</p>
      </Secao>

      <h3>Gaveta</h3>
      <button type="button" id="amostra-abrir-gaveta" onClick={gaveta.abrir}>
        Abrir gaveta
      </button>
      <Gaveta
        aberta={gaveta.aberta}
        onFechar={gaveta.fechar}
        titulo="Editar recurso"
        lado="baixo"
        idGatilho="amostra-abrir-gaveta"
      >
        <label className="campo">
          Valor
          <input type="text" inputMode="numeric" />
        </label>
        <button type="button" onClick={gaveta.fechar}>
          Salvar
        </button>
      </Gaveta>

      <h3>Seletor de personagem</h3>
      <div data-amostra="seletor">
        <SeletorPersonagem rotulo="Ligar a" opcoes={PERSONAGENS} valor={personagem} onMudar={setPersonagem} />
        <button type="button" onClick={() => setPersonagem('')}>
          Limpar escolha
        </button>
        <p>Escolhido: {personagem || 'ninguém'}</p>
      </div>

      <h3>Lista com busca</h3>
      <div data-amostra="lista">
        <ListaPaginada
          itens={PERSONAGENS}
          chave={(opcao) => opcao.id}
          renderizarItem={(opcao) => opcao.nome}
          estado={lista}
          onMudar={setLista}
          nome={{ um: 'personagem', varios: 'personagens' }}
          textoExtra={(opcao) => opcao.detalhe}
          filtros={FILTROS}
        />
      </div>

      <h3>Pílula de origem</h3>
      <div data-amostra="parcelas">
        <Parcelas rotulo="De onde vem o bônus">
          <Parcela origem="equipamento" valor="22">(5%) de Cinto do touro</Parcela>
          <Parcela origem="equipamento" valor="30" negativa>
            de Armadura pesada
          </Parcela>
          <Parcela origem="familiar" valor="4">de Brasa</Parcela>
          <Parcela origem="maestria" valor="1">de Passo leve</Parcela>
          <Parcela origem="manual" valor="1.000">de Bênção do templo</Parcela>
          <Parcela origem="atributo" valor="75 kg">pela FOR a mais</Parcela>
        </Parcelas>
      </div>

      <h3>Diálogo de confirmação</h3>
      <button type="button" className="botao--perigo" onClick={() => setDialogo(true)}>
        Abrir confirmação
      </button>
      <DialogoConfirmacao
        aberto={dialogo}
        titulo="Apagar Espada do Alvorecer?"
        rotuloConfirmar="Apagar"
        // A primeira tentativa falha, para mostrar a mensagem de erro.
        onConfirmar={() => {
          setTentativas((n) => n + 1);
          if (tentativas === 0) throw new Error('Sem conexão.');
        }}
        onFechar={() => setDialogo(false)}
      >
        <p>
          O item sai da sua ficha e volta para o armazém do mestre. Para pegar de volta, use o ID{' '}
          <code>K7M2Q9XA4T</code>.
        </p>
      </DialogoConfirmacao>

      <h3>Estados</h3>
      <div data-amostra="estados">
        <Estado tipo="vazio" titulo="Sem maestrias" mensagem="Sua ficha ainda não tem maestrias." />
        <EstadoCarregando mensagem="Carregando a ficha" />
        <Estado tipo="erro" titulo="Falhou" mensagem="A ficha não abriu." />
      </div>
    </section>
  );
}
