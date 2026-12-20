import { useEffect, useState, type FormEvent } from 'react';
import { ListaPaginada } from '../../shared/ListaPaginada';
import { FichaCompleta } from './FichaCompleta';
import { CorAmeacaChip, SeletorPcReferencia } from './CorAmeaca';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import './Personagens.css';
import { apagarNpc, criarNpc, listarNpcs, type NpcResumo } from './npcsMestre';
import { ImportarFicha } from './ImportarFicha';

type Props = {
  email: string;
};

export function AbaNpcsMestre({ email }: Props) {
  const [npcs, setNpcs] = useState<NpcResumo[] | null>(null);
  const [selecionado, setSelecionado] = useState<NpcResumo | null>(null);
  const [criando, setCriando] = useState(false);
  const [nomeNovo, setNomeNovo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [referenciaAmeaca, setReferenciaAmeaca] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarNpcs()
      .then((lista) => {
        if (ativo) setNpcs(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [recarga]);

  function recarregar() {
    setRecarga((valor) => valor + 1);
  }

  async function handleCriar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      const npc = await criarNpc(nomeNovo);
      setNomeNovo('');
      setCriando(false);
      recarregar();
      setSelecionado(npc);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  async function handleApagar() {
    if (!selecionado) return;
    if (!window.confirm(`Apagar o NPC "${selecionado.nome}"? A ficha inteira será removida.`)) return;
    if (!window.confirm('Tem certeza? Esta ação não pode ser desfeita.')) return;
    setErro(null);
    setApagando(true);
    try {
      await apagarNpc(selecionado.id);
      setSelecionado(null);
      recarregar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setApagando(false);
    }
  }

  if (selecionado) {
    return (
      <section className="aba-fichas">
        <button type="button" className="botao--secundario" onClick={() => setSelecionado(null)}>
          Voltar para a lista
        </button>
        {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
        <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} />
        <FichaCompleta
          key={selecionado.id}
          personagem={{ id: selecionado.id, nome: selecionado.nome }}
          tipoPersonagem="NPC"
          papel="mestre"
          email={email}
          subtitulo={selecionado.liberadoAoJogador ? 'Liberado ao jogador' : 'Não liberado ao jogador'}
          referenciaAmeacaId={referenciaAmeaca || undefined}
          acoes={
            <p>
              <button type="button" className="botao--perigo" disabled={apagando} onClick={handleApagar}>
                {apagando ? 'Apagando...' : 'Apagar NPC'}
              </button>
            </p>
          }
        />
      </section>
    );
  }

  if (npcs === null) {
    return (
      <section className="aba-fichas">
        {erro ? (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível carregar os NPCs: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); recarregar(); } }]}
          />
        ) : (
          <EstadoCarregando mensagem="Carregando NPCs..." />
        )}
      </section>
    );
  }

  return (
    <section className="aba-fichas">
      <div className="aba-fichas__acoes">
        <button type="button" className="botao--primario" onClick={() => setCriando((valor) => !valor)}>
          {criando ? 'Cancelar' : 'Novo NPC'}
        </button>
        <ImportarFicha
          onImportada={({ tipo, nome }) => {
            setAviso(tipo === 'NPC' ? `NPC "${nome}" importado.` : `PC "${nome}" importado: veja na aba PCs.`);
            recarregar();
          }}
        />
      </div>
      {aviso && (
        <p className="aba-fichas__aviso" role="status">
          {aviso}
        </p>
      )}
      {criando && (
        <form className="aba-fichas__criar" onSubmit={handleCriar}>
          <label className="campo" htmlFor="npc-nome">
            <span>Nome do NPC</span>
            <input
              id="npc-nome"
              type="text"
              required
              value={nomeNovo}
              onChange={(evento) => setNomeNovo(evento.target.value)}
            />
          </label>
          <button className="botao--primario" type="submit" disabled={salvando}>
            {salvando ? 'Criando...' : 'Criar NPC'}
          </button>
        </form>
      )}
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
      <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} />
      <ListaPaginada
        itens={npcs}
        chave={(npc) => npc.id}
        renderizarItem={(npc) => (
          <button type="button" className="ficha-item" onClick={() => setSelecionado(npc)}>
            <strong>{npc.nome}</strong>
            <span>{npc.liberadoAoJogador ? 'Liberado ao jogador' : 'Não liberado'}</span>
            <CorAmeacaChip alvoId={npc.id} referenciaId={referenciaAmeaca || undefined} />
          </button>
        )}
      />
    </section>
  );
}
