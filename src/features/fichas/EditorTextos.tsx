import { useEffect, useState } from 'react';
import type { Papel } from '../auth/papel';
import { EditorTextoImagem } from '../texto/EditorTextoImagem';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import './Anotacoes.css';
import {
  buscarTextosFicha,
  criarTextosFichaVazios,
  ORDEM_TEXTOS_FICHA,
  rotuloTextoFicha,
  salvarTextoFicha,
  type TextosFicha,
  type TipoTextoFicha,
} from './textosPersonagem';

type VisaoEditorTextosProps = {
  textos: TextosFicha;
  tipos?: readonly TipoTextoFicha[];
  email: string;
  papel: Papel;
  carregando: boolean;
  erroCarregamento: string | null;
  erroSalvamento: string | null;
  salvando: TipoTextoFicha | null;
  ultimoSalvo: TipoTextoFicha | null;
  onTextoChange: (tipo: TipoTextoFicha, texto: string) => void;
  onSalvar: (tipo: TipoTextoFicha) => void;
  onTentarNovamente: () => void;
  // Falso dentro de um painel da grade, que já mostra o título.
  mostrarTitulo?: boolean;
};

export function VisaoEditorTextos({
  textos,
  tipos = ORDEM_TEXTOS_FICHA,
  email,
  papel,
  carregando,
  erroCarregamento,
  erroSalvamento,
  salvando,
  ultimoSalvo,
  onTextoChange,
  onSalvar,
  onTentarNovamente,
  mostrarTitulo = true,
}: VisaoEditorTextosProps) {
  // Com um bloco só dentro do painel, o título do bloco repetiria o do painel.
  const mostrarTituloBloco = mostrarTitulo || tipos.length > 1;
  return (
    <section className="editor-textos" aria-label="Textos da ficha">
      {mostrarTitulo && (
        <header className="editor-textos__cabecalho">
          <div>
            <span className="sobretitulo">Conteúdo do personagem</span>
            <h3>Textos</h3>
          </div>
          <p className="texto-suave">Edite e salve cada bloco separadamente.</p>
        </header>
      )}
      {carregando && <EstadoCarregando mensagem="Carregando textos..." />}
      {erroCarregamento && (
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar os textos: ${erroCarregamento}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: onTentarNovamente }]}
        />
      )}
      {erroSalvamento && (
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível salvar o bloco: ${erroSalvamento}`}
        />
      )}
      {!carregando && !erroCarregamento && (
        <div className="lista-textos">
          {tipos.map((tipo) => {
            const rotulo = rotuloTextoFicha(tipo);
            return (
              <form
                className="bloco-texto"
                key={tipo}
                aria-label={rotulo}
                onSubmit={(evento) => {
                  evento.preventDefault();
                  onSalvar(tipo);
                }}
              >
                {mostrarTituloBloco && <h4>{rotulo}</h4>}
                {tipo === 'anotacoes' ? (
                  <EditorTextoImagem
                    id={`texto-${tipo}`}
                    valor={textos[tipo].texto_md}
                    rotulo="Conteúdo em markdown"
                    email={email}
                    papel={papel}
                    desabilitado={salvando !== null}
                    onChange={(texto) => onTextoChange(tipo, texto)}
                  />
                ) : (
                  <>
                    <label className="campo" htmlFor={`texto-${tipo}`}>
                      <span>Conteúdo em markdown</span>
                      <textarea
                        id={`texto-${tipo}`}
                        value={textos[tipo].texto_md}
                        rows={8}
                        disabled={salvando !== null}
                        onChange={(evento) => onTextoChange(tipo, evento.target.value)}
                      />
                    </label>
                    {textos[tipo].texto_md.trim() !== '' && (
                      <div className="editor-texto__previa">
                        <span className="sobretitulo">Prévia</span>
                        <MarkdownTexto>{textos[tipo].texto_md}</MarkdownTexto>
                      </div>
                    )}
                  </>
                )}
                <div className="bloco-texto__acoes">
                  <button className="botao--primario botao--pequeno" type="submit" disabled={salvando !== null}>
                    {salvando === tipo ? 'Salvando...' : `Salvar ${rotulo.toLowerCase()}`}
                  </button>
                  {ultimoSalvo === tipo && <span role="status">Bloco salvo.</span>}
                </div>
              </form>
            );
          })}
        </div>
      )}
    </section>
  );
}

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

export function EditorTextos({
  personagemId,
  email,
  papel,
  tipos = ORDEM_TEXTOS_FICHA,
  mostrarTitulo = true,
}: {
  personagemId: string;
  email: string;
  papel: Papel;
  tipos?: readonly TipoTextoFicha[];
  mostrarTitulo?: boolean;
}) {
  const [textos, setTextos] = useState<TextosFicha>(criarTextosFichaVazios);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [erroSalvamento, setErroSalvamento] = useState<string | null>(null);
  const [salvando, setSalvando] = useState<TipoTextoFicha | null>(null);
  const [ultimoSalvo, setUltimoSalvo] = useState<TipoTextoFicha | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setTextos(criarTextosFichaVazios());
    setCarregando(true);
    setErroCarregamento(null);
    setErroSalvamento(null);
    setUltimoSalvo(null);
    buscarTextosFicha(personagemId)
      .then((dados) => {
        if (ativo) setTextos(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErroCarregamento(mensagemErro(falha));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [personagemId, tentativa]);

  function alterarTexto(tipo: TipoTextoFicha, texto: string) {
    setTextos((atuais) => ({ ...atuais, [tipo]: { ...atuais[tipo], texto_md: texto } }));
    setErroSalvamento(null);
    setUltimoSalvo(null);
  }

  async function salvar(tipo: TipoTextoFicha) {
    setErroSalvamento(null);
    setUltimoSalvo(null);
    setSalvando(tipo);
    try {
      await salvarTextoFicha(personagemId, tipo, textos[tipo].texto_md);
      setUltimoSalvo(tipo);
    } catch (falha: unknown) {
      setErroSalvamento(mensagemErro(falha));
    } finally {
      setSalvando(null);
    }
  }

  return (
    <>
      <VisaoEditorTextos
        textos={textos}
        tipos={tipos}
        email={email}
        papel={papel}
        carregando={carregando}
        erroCarregamento={erroCarregamento}
        erroSalvamento={erroSalvamento}
        salvando={salvando}
        ultimoSalvo={ultimoSalvo}
        onTextoChange={alterarTexto}
        onSalvar={(tipo) => void salvar(tipo)}
        onTentarNovamente={() => setTentativa((valor) => valor + 1)}
        mostrarTitulo={mostrarTitulo}
      />
    </>
  );
}
