import { useEffect, useState } from 'react';
import { ListaPaginada, LISTA_INICIAL } from '../../shared/ListaPaginada';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { listarJogadores } from '../fichas/fichasMestre';

// Quem já pode entrar como jogador (F17.8), embaixo do cadastro.
export function ContasCadastradas({ recarga }: { /** Sobe a cada cadastro. */ recarga: number }) {
  const [contas, setContas] = useState<{ nome: string }[] | null>(null);
  const [estado, setEstado] = useState(LISTA_INICIAL);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    listarJogadores()
      .then((lista) => {
        if (!ativo) return;
        setErro(null);
        setContas(lista.map(({ email }) => ({ nome: email })));
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [recarga, tentativa]);

  let conteudo;
  if (erro) {
    conteudo = (
      <Estado
        tipo="erro"
        titulo=""
        tamanho="pequeno"
        mensagem={`Não foi possível carregar as contas: ${erro}`}
        acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); setTentativa((n) => n + 1); } }]}
      />
    );
  } else if (contas === null) {
    conteudo = <EstadoCarregando mensagem="Carregando contas..." />;
  } else {
    conteudo = (
      <ListaPaginada
        itens={contas}
        chave={(conta) => conta.nome}
        renderizarItem={(conta) => <p className="contas-cadastradas__conta">{conta.nome}</p>}
        estado={estado}
        onMudar={setEstado}
        nome={{ um: 'conta', varios: 'contas' }}
        rotuloBusca="Buscar por e-mail"
        mensagemVazia="Nenhuma conta cadastrada."
      />
    );
  }

  return (
    <section className="contas-cadastradas" aria-labelledby="contas-cadastradas-titulo">
      <h2 id="contas-cadastradas-titulo">Contas cadastradas</h2>
      {conteudo}
    </section>
  );
}
