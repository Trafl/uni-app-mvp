import { useEffect, useId, useState } from 'react';
import { Chave } from '../../ui/Chave';
import { Secao } from '../../ui/Secao';
import type { Papel } from '../auth/papel';
import { desligarAparelho, estadoAparelho, ligarAparelho, type EstadoAparelho } from './aparelho';
import {
  assuntosDoPapel,
  buscarPreferencias,
  PREFERENCIAS_PADRAO,
  salvarPreferencia,
  type Preferencias,
} from './preferencias';
import './Notificacoes.css';

type Explicacao = { ajuda: string; texto?: string; tom?: 'certo' | 'aviso' };

const EXPLICACAO: Record<EstadoAparelho, Explicacao> = {
  desligado: { ajuda: 'Ao ligar, o celular pede a sua permissão.' },
  ligado: {
    ajuda: 'Ligada neste aparelho.',
    texto: 'Este aparelho recebe os avisos escolhidos abaixo.',
    tom: 'certo',
  },
  bloqueado: {
    ajuda: 'Bloqueada pelo celular.',
    texto:
      'As notificações do UniPolaris estão bloqueadas neste aparelho. Libere nas configurações do celular ou do navegador e volte aqui.',
    tom: 'aviso',
  },
  iphone: {
    ajuda: 'Falta instalar o app.',
    texto: 'No iPhone, as notificações só chegam com o app na Tela de Início.',
    tom: 'aviso',
  },
  'sem-suporte': {
    ajuda: 'Não disponível aqui.',
    texto: 'Este navegador não recebe notificações.',
    tom: 'aviso',
  },
  'sem-configuracao': {
    ajuda: 'Não disponível aqui.',
    texto: 'As notificações ainda não foram configuradas neste site.',
    tom: 'aviso',
  },
};

// Sistema > Notificações (F18.1): a chave deste aparelho e uma por assunto. Tudo
// vale na hora, sem botão de salvar.
export function SecaoNotificacoes({ email, papel }: { email: string; papel: Papel }) {
  const [aparelho, setAparelho] = useState<EstadoAparelho | null>(null);
  const [mudandoAparelho, setMudandoAparelho] = useState(false);
  const [erroAparelho, setErroAparelho] = useState('');
  const [preferencias, setPreferencias] = useState<Preferencias | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [erroPreferencia, setErroPreferencia] = useState('');
  const id = useId();

  useEffect(() => {
    let ativo = true;
    const conferir = () => {
      estadoAparelho(email).then(
        (estado) => {
          if (ativo) setAparelho(estado);
        },
        () => {
          if (ativo) setAparelho('sem-suporte');
        },
      );
    };
    // Quem foi liberar a permissão nas configurações encontra a chave pronta ao voltar.
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') conferir();
    };
    conferir();
    document.addEventListener('visibilitychange', aoVoltar);
    buscarPreferencias(email).then(
      (lidas) => {
        if (ativo) setPreferencias(lidas);
      },
      () => {
        if (ativo) setErroPreferencia('Não foi possível carregar as suas escolhas. Confira a conexão.');
      },
    );
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [email]);

  async function mudarAparelho(ligar: boolean) {
    if (mudandoAparelho) return;
    setMudandoAparelho(true);
    setErroAparelho('');
    try {
      setAparelho(await (ligar ? ligarAparelho(email) : desligarAparelho()));
    } catch {
      setErroAparelho(
        `Não foi possível ${ligar ? 'ligar' : 'desligar'} as notificações neste aparelho. Tente de novo.`,
      );
    } finally {
      setMudandoAparelho(false);
    }
  }

  async function mudarPreferencia(coluna: keyof Preferencias, ligada: boolean) {
    const trocar = (valor: boolean) => setPreferencias((atuais) => atuais && { ...atuais, [coluna]: valor });
    trocar(ligada);
    setSalvo(false);
    setErroPreferencia('');
    try {
      await salvarPreferencia(email, coluna, ligada);
      setSalvo(true);
    } catch {
      trocar(!ligada);
      setErroPreferencia('Não foi possível guardar a sua escolha. Tente de novo.');
    }
  }

  const explicacao = aparelho && EXPLICACAO[aparelho];
  return (
    <Secao titulo="Notificações" nivelTitulo={3} className="moldura-joias sistema-secao notificacoes">
      <p className="notificacoes__legenda">
        Avisos que chegam no celular, mesmo com o app fechado. Você escolhe o que recebe.
      </p>

      <div className="notificacoes__aparelho">
        <Chave
          nome="Receber notificações neste aparelho"
          ajuda={explicacao?.ajuda ?? 'Conferindo este aparelho...'}
          ligada={aparelho === 'ligado'}
          parada={mudandoAparelho || (aparelho !== 'ligado' && aparelho !== 'desligado')}
          descritaPor={`${id}-estado`}
          onMudar={(ligar) => void mudarAparelho(ligar)}
        />
        <p
          id={`${id}-estado`}
          role="status"
          className={`notificacoes__estado notificacoes__estado--${explicacao?.tom ?? 'certo'}`}
        >
          {explicacao?.texto}
        </p>
        {erroAparelho && <p role="alert" className="notificacoes__erro">{erroAparelho}</p>}
        {aparelho === 'iphone' && (
          <div className="notificacoes__passos">
            <strong>Como pôr o app na Tela de Início</strong>
            <ol>
              <li>Abra o UniPolaris no Safari.</li>
              <li>Toque no botão Compartilhar.</li>
              <li>Escolha "Adicionar à Tela de Início".</li>
              <li>Abra o app pelo ícone novo e ligue esta chave.</li>
            </ol>
            <span className="notificacoes__legenda">Precisa do iOS 16.4 ou mais novo.</span>
          </div>
        )}
      </div>

      <div role="group" aria-labelledby={`${id}-assuntos`}>
        <h4 id={`${id}-assuntos`} className="notificacoes__subtitulo">O que avisar</h4>
        <p className="notificacoes__legenda">
          Vale para todos os seus aparelhos.
          {papel === 'mestre' &&
            ' Os avisos de sessão vão para os jogadores: você marca e avisa pelo Guia.'}
        </p>
        <div className="notificacoes__assuntos">
          {assuntosDoPapel(papel).map(({ coluna, nome, ajuda }) => (
            <Chave
              key={coluna}
              nome={nome}
              ajuda={ajuda}
              ligada={(preferencias ?? PREFERENCIAS_PADRAO)[coluna]}
              parada={!preferencias}
              onMudar={(ligada) => void mudarPreferencia(coluna, ligada)}
            />
          ))}
        </div>
      </div>
      {aparelho && aparelho !== 'ligado' && (
        <p className="notificacoes__legenda">
          Este aparelho está com as notificações desligadas. As escolhas ficam guardadas para os seus
          outros aparelhos e para quando você ligar aqui.
        </p>
      )}
      <p role="status" className="notificacoes__legenda">{salvo ? 'Preferência salva.' : ''}</p>
      {erroPreferencia && <p role="alert" className="notificacoes__erro">{erroPreferencia}</p>}
    </Secao>
  );
}
