import { useEffect, useState, type FormEvent } from 'react';
import {
  concederLiberacaoPc,
  definirParteLiberacaoPc,
  listarLiberacoesPc,
  revogarLiberacaoPc,
  type LiberacaoPcJogador,
  type ParteFichaPc,
} from './liberacaoPc';

type Props = {
  personagemId: string;
};

const PARTES: { chave: ParteFichaPc; rotulo: string }[] = [
  { chave: 'nome', rotulo: 'Nome da ficha' },
  { chave: 'nivel_ameaca', rotulo: 'Cor de ameaça' },
  { chave: 'atributos', rotulo: 'Atributos e cálculo (recursos, passivos, energia, bônus e caminhos)' },
  { chave: 'imagens', rotulo: 'Imagens' },
  { chave: 'secoes', rotulo: 'Seções (inclui as entradas)' },
  { chave: 'anotacoes', rotulo: 'Anotações' },
  { chave: 'maestrias', rotulo: 'Maestrias' },
  { chave: 'pericias', rotulo: 'Perícias' },
  { chave: 'itens', rotulo: 'Itens e equipamentos' },
];

export function PainelLiberacaoPc({ personagemId }: Props) {
  const [liberacoes, setLiberacoes] = useState<LiberacaoPcJogador[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [emailNovo, setEmailNovo] = useState('');
  const [adicionando, setAdicionando] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarLiberacoesPc(personagemId)
      .then((lista) => {
        if (ativo) setLiberacoes(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  async function alternar(liberacao: LiberacaoPcJogador, parte: ParteFichaPc) {
    const chave = `${liberacao.jogadorEmail}-${parte}`;
    setErro(null);
    setOcupado(chave);
    const valor = !liberacao.partes[parte];
    try {
      await definirParteLiberacaoPc(personagemId, liberacao.jogadorEmail, parte, valor);
      setLiberacoes((lista) =>
        lista?.map((l) =>
          l.jogadorEmail === liberacao.jogadorEmail
            ? { ...l, partes: { ...l.partes, [parte]: valor } }
            : l,
        ) ?? lista,
      );
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setOcupado(null);
    }
  }

  async function revogar(liberacao: LiberacaoPcJogador) {
    setErro(null);
    setOcupado(`revogar-${liberacao.jogadorEmail}`);
    try {
      await revogarLiberacaoPc(personagemId, liberacao.jogadorEmail);
      setLiberacoes((lista) => lista?.filter((l) => l.jogadorEmail !== liberacao.jogadorEmail) ?? lista);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setOcupado(null);
    }
  }

  async function handleAdicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const email = emailNovo.trim().toLowerCase();
    if (!email) return;
    setErro(null);
    setAdicionando(true);
    try {
      await concederLiberacaoPc(personagemId, email, { nome: true });
      setEmailNovo('');
      const atualizada = await listarLiberacoesPc(personagemId);
      setLiberacoes(atualizada);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setAdicionando(false);
    }
  }

  if (!liberacoes) {
    return (
      <section className="liberacao-npc">
        <h2>Liberação da ficha</h2>
        {erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}
      </section>
    );
  }

  return (
    <section className="liberacao-npc">
      <h2>Liberação da ficha</h2>
      <p className="liberacao-npc__dica">
        Escolha, por jogador, quais partes desta ficha ele pode ver. A revogação é imediata.
      </p>
      {erro && <p role="alert">{erro}</p>}
      {liberacoes.length === 0 && <p className="texto-suave">Nenhum jogador com acesso.</p>}
      {liberacoes.map((liberacao) => (
        <fieldset key={liberacao.jogadorEmail} className="liberacao-npc__grupo">
          <legend>{liberacao.jogadorEmail}</legend>
          {PARTES.map((parte) => (
            <label key={parte.chave} className="liberacao-npc__item">
              <input
                type="checkbox"
                checked={liberacao.partes[parte.chave]}
                disabled={ocupado === `${liberacao.jogadorEmail}-${parte.chave}`}
                onChange={() => void alternar(liberacao, parte.chave)}
              />
              {parte.rotulo}
            </label>
          ))}
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            disabled={ocupado === `revogar-${liberacao.jogadorEmail}`}
            onClick={() => void revogar(liberacao)}
          >
            Revogar tudo
          </button>
        </fieldset>
      ))}
      <form className="relacao-nova" onSubmit={(evento) => void handleAdicionar(evento)}>
        <label className="campo">
          <span>E-mail do jogador</span>
          <input
            type="email"
            required
            value={emailNovo}
            onChange={(evento) => setEmailNovo(evento.target.value)}
            placeholder="jogador@exemplo.com"
          />
        </label>
        <button type="submit" className="botao--primario" disabled={adicionando}>
          Liberar para jogador
        </button>
      </form>
    </section>
  );
}
