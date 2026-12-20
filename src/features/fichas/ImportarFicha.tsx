import { useState, type ChangeEvent } from 'react';
import { Gaveta } from '../../ui/Gaveta';
import { importarFicha, validarFichaImportada, type ResultadoValidacao } from './importacaoFicha';
import './ImportarFicha.css';

// Importação de ficha por JSON (sempre cria ficha nova). O mestre importa PC
// (atrelado ao e-mail de um jogador) ou NPC; o jogador sem PC ativo importa
// só o próprio PC (emailJogador).
// Fluxo: baixar o playbook → a IA monta o JSON → colar → conferir → importar.

type Props = {
  // Preenchido quando quem importa é o jogador: só PC, e o dono é ele.
  emailJogador?: string;
  onImportada: (resultado: { id: string; tipo: 'PC' | 'NPC'; nome: string }) => void;
};

export const CAMINHO_PLAYBOOK = '/playbook-importacao-ficha.md';

export function ImportarFicha({ emailJogador, onImportada }: Props) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState('');
  const [conferido, setConferido] = useState<ResultadoValidacao | null>(null);
  const [donoEmail, setDonoEmail] = useState('');
  const [importando, setImportando] = useState(false);
  const [erroServidor, setErroServidor] = useState<string | null>(null);

  function limpar() {
    setTexto('');
    setConferido(null);
    setDonoEmail('');
    setErroServidor(null);
  }

  function fechar() {
    setAberta(false);
    limpar();
  }

  function mudarTexto(valor: string) {
    setTexto(valor);
    setConferido(null);
    setErroServidor(null);
  }

  async function lerArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    mudarTexto(await arquivo.text());
  }

  function conferir() {
    const resultado = validarFichaImportada(texto, { emailJogador });
    setConferido(resultado);
    setErroServidor(null);
    if (resultado.ok) setDonoEmail(resultado.resumo.donoEmail ?? '');
  }

  async function importar() {
    if (!conferido?.ok) return;
    const ficha = { ...conferido.ficha };
    if (conferido.resumo.tipo === 'PC') ficha.dono_email = donoEmail.trim().toLowerCase();
    setImportando(true);
    setErroServidor(null);
    try {
      const id = await importarFicha(ficha);
      onImportada({ id, tipo: conferido.resumo.tipo, nome: conferido.resumo.nome });
      fechar();
    } catch (falha) {
      setErroServidor(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setImportando(false);
    }
  }

  const pcSemDono = conferido?.ok && conferido.resumo.tipo === 'PC' && !donoEmail.trim();

  return (
    <>
      <button type="button" className="botao" onClick={() => setAberta(true)}>
        {emailJogador ? 'Importar ficha pronta (JSON)' : 'Importar JSON'}
      </button>
      <Gaveta aberta={aberta} onFechar={fechar} titulo="Importar ficha por JSON" lado="direita" tamanho="medio">
        <div className="importar-ficha">
          <ol className="importar-ficha__passos">
            <li>
              Baixe o{' '}
              <a href={CAMINHO_PLAYBOOK} download="playbook-importacao-ficha.md">
                playbook de importação
              </a>{' '}
              e envie para uma IA (Claude, por exemplo) junto com a ficha do personagem, em qualquer formato.
              {emailJogador && ' Você só pode importar o seu próprio PC.'}
            </li>
            <li>Responda às perguntas da IA. Ela só preenche o que tiver certeza.</li>
            <li>Cole aqui o JSON final que ela mandar no chat e confira antes de importar.</li>
          </ol>

          <label className="campo" htmlFor="importar-ficha-json">
            <span>JSON da ficha</span>
            <textarea
              id="importar-ficha-json"
              className="importar-ficha__texto"
              rows={12}
              spellCheck={false}
              value={texto}
              onChange={(evento) => mudarTexto(evento.target.value)}
              placeholder='{ "formato": "unipolaris-ficha", "versao": 1, ... }'
            />
          </label>
          <label className="botao importar-ficha__arquivo">
            Abrir arquivo .json
            <input type="file" accept=".json,application/json,text/plain" onChange={lerArquivo} />
          </label>

          <div className="importar-ficha__acoes">
            <button type="button" className="botao--primario" onClick={conferir} disabled={!texto.trim()}>
              Conferir
            </button>
          </div>

          {conferido && !conferido.ok && (
            <div className="importar-ficha__erros" role="alert">
              <p>Corrija antes de importar:</p>
              <ul>
                {conferido.erros.map((mensagem) => (
                  <li key={mensagem}>{mensagem}</li>
                ))}
              </ul>
            </div>
          )}

          {conferido?.ok && (
            <section className="importar-ficha__resumo" aria-label="Resumo da importação">
              <p className="importar-ficha__nome">
                <strong>{conferido.resumo.nome}</strong>
                <span>{conferido.resumo.tipo === 'PC' ? 'PC' : 'NPC'}</span>
              </p>
              {conferido.resumo.tipo === 'PC' && emailJogador && (
                <p className="importar-ficha__nota">A ficha será sua: {emailJogador}.</p>
              )}
              {conferido.resumo.tipo === 'PC' && !emailJogador && (
                <label className="campo" htmlFor="importar-ficha-dono">
                  <span>E-mail do jogador dono</span>
                  <input
                    id="importar-ficha-dono"
                    type="email"
                    required
                    value={donoEmail}
                    onChange={(evento) => setDonoEmail(evento.target.value)}
                  />
                </label>
              )}
              <dl className="importar-ficha__contagens">
                {conferido.resumo.contagens.map((item) => (
                  <div key={item.rotulo}>
                    <dt>{item.rotulo}</dt>
                    <dd>{item.quantidade}</dd>
                  </div>
                ))}
              </dl>
              <p className="importar-ficha__nota">
                A importação cria uma ficha nova e não substitui nenhuma. Imagens, relações, conhecimentos e liberações
                não entram: ajuste depois, na ficha.
              </p>
              {erroServidor && (
                <p className="importar-ficha__erro-servidor" role="alert">
                  {erroServidor}
                </p>
              )}
              <button type="button" className="botao--primario" onClick={importar} disabled={importando || pcSemDono}>
                {importando ? 'Importando...' : 'Importar ficha'}
              </button>
            </section>
          )}
        </div>
      </Gaveta>
    </>
  );
}
