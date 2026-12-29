import { useCallback, useEffect, useId, useState } from 'react';
import { Chave } from '../../ui/Chave';
import {
  buscarFaccoesDe,
  estiloDaCor,
  ligarAFaccao,
  mensagemErro,
  tirarDaFaccao,
  type AlvoFaccao,
} from './faccoes';
import './Faccoes.css';

// As facções de um documento da lore ou de um personagem, na tela do próprio conteúdo (F20.1).
// Só o mestre abre: as ligações secretas aparecem aqui.
export function FaccoesDoConteudo({ id, tipo }: AlvoFaccao) {
  const idTitulo = useId();
  const [dados, setDados] = useState<Awaited<ReturnType<typeof buscarFaccoesDe>> | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const [escolhida, setEscolhida] = useState('');
  const [secreta, setSecreta] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => setDados(await buscarFaccoesDe({ id, tipo })), [id, tipo]);

  useEffect(() => {
    carregar().catch((falha: unknown) => setErro(mensagemErro(falha)));
  }, [carregar]);

  async function agir(acao: () => Promise<void>) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
      await carregar();
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    } finally {
      setOcupado(false);
    }
  }

  function fechar() {
    setAdicionando(false);
    setEscolhida('');
    setSecreta(false);
  }

  const ligacaoDe = new Map(dados?.ligacoes.map((l) => [l.faccao_id, l]));
  const atuais = dados?.faccoes.filter((f) => ligacaoDe.has(f.id)) ?? [];
  const livres = dados?.faccoes.filter((f) => !ligacaoDe.has(f.id)) ?? [];

  return (
    <section className="faccoes-conteudo" aria-labelledby={idTitulo}>
      <h3 id={idTitulo}>Facções</h3>
      {erro && <p role="alert">{erro}</p>}
      {atuais.length > 0 && (
        <ul className="faccoes-conteudo__lista">
          {atuais.map((faccao) => {
            const ligacao = ligacaoDe.get(faccao.id)!;
            return (
              <li key={faccao.id} className="faccoes-conteudo__pilula">
                <span className="faccao-marca" style={estiloDaCor(faccao.cor)} aria-hidden="true" />
                <span>
                  {faccao.nome}
                  {ligacao.secreta && ' · secreta'}
                </span>
                <button
                  type="button"
                  aria-label={`Tirar de ${faccao.nome}`}
                  disabled={ocupado}
                  onClick={() => void agir(() => tirarDaFaccao(ligacao.id))}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {dados && atuais.length === 0 && (
        <p className="texto-suave">
          {livres.length > 0 ? 'Em nenhuma facção.' : 'Nenhuma facção criada. Crie a primeira na aba Facções.'}
        </p>
      )}
      {adicionando ? (
        <div className="faccoes-conteudo__novo">
          <label className="campo">
            <span>Facção</span>
            <select value={escolhida} autoFocus onChange={(evento) => setEscolhida(evento.target.value)}>
              <option value="">Escolher facção...</option>
              {livres.map((faccao) => (
                <option key={faccao.id} value={faccao.id}>
                  {faccao.nome}
                </option>
              ))}
            </select>
          </label>
          <Chave
            nome="Ligação secreta"
            ajuda="Nenhum jogador vê que é desta facção."
            ligada={secreta}
            onMudar={setSecreta}
          />
          <div className="faccoes-conteudo__botoes">
            <button
              type="button"
              className="botao--primario botao--pequeno"
              disabled={!escolhida || ocupado}
              onClick={() =>
                void agir(async () => {
                  await ligarAFaccao(escolhida, { id, tipo }, secreta);
                  fechar();
                })
              }
            >
              Adicionar
            </button>
            <button type="button" className="botao--secundario botao--pequeno" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        livres.length > 0 && (
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => setAdicionando(true)}
          >
            Adicionar facção
          </button>
        )
      )}
    </section>
  );
}
