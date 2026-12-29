import { useEffect, useState } from 'react';
import { IconePixel } from '../../ui/IconePixel';
import { ouvirToqueNaNotificacao } from './destino';
import { buscarProximaSessao, textoDoCartao, type Sessao } from './sessao';
import './Notificacoes.css';

// Cartão no alto da Ficha do jogador (F18.1): a próxima sessão que o mestre
// avisou. O jogador recebe só o título, a data e a hora; sem sessão, nada aparece.
export function ProximaSessao() {
  const [sessao, setSessao] = useState<Sessao | null>(null);

  useEffect(() => {
    let ativo = true;
    const ler = () => {
      buscarProximaSessao()
        .then((nova) => {
          if (ativo) setSessao(nova);
        })
        // Sem rede e sem cópia guardada: a ficha segue sem o cartão.
        .catch(() => {});
    };
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') ler();
    };
    ler();
    // Voltar ao app, ou tocar no aviso com ele já na tela, traz a data nova.
    document.addEventListener('visibilitychange', aoVoltar);
    const pararDeOuvir = ouvirToqueNaNotificacao(ler);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      pararDeOuvir();
    };
  }, []);

  const texto = sessao && textoDoCartao(sessao);
  if (!sessao || !texto) return null;
  return (
    <section
      className={`proxima-sessao${texto.hoje ? ' proxima-sessao--hoje' : ''}`}
      aria-labelledby="proxima-sessao-rotulo"
    >
      <IconePixel nome="guia" tamanho={32} />
      <div className="proxima-sessao__texto">
        <h2 id="proxima-sessao-rotulo" className="proxima-sessao__rotulo">Próxima sessão</h2>
        <p className="proxima-sessao__titulo">{sessao.titulo}</p>
        <p className="proxima-sessao__quando">
          <time dateTime={`${sessao.data}T${sessao.hora}`}>{texto.quando}</time>
        </p>
      </div>
    </section>
  );
}
