import { useId, useState } from 'react';
import { avisoDeSessao } from '../../../supabase/functions/_shared/textosPush';
import { Chave } from '../../ui/Chave';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { avisarSessao } from '../notificacoes/envio';
import { PopupCelular } from '../notificacoes/PopupCelular';
import { carimbo } from '../notificacoes/sessao';
import { buscarGuia, desligarAvisoSessao, type GuiaSessao } from './guias';
import { LembreteSessao } from './LembreteSessao';
import { calcularLembrete, estadoAviso, lembreteNaConfirmacao, sessaoDoGuia } from './regrasGuia';

type Props = {
  guia: GuiaSessao;
  /** Há título, data ou hora por salvar. */
  porSalvar: boolean;
  /** O mestre acabou de desligar o aviso: a tela diz o que aconteceu. */
  acabouDeDesligar: boolean;
  onMudou: (guia: GuiaSessao, desligou: boolean) => void;
};

// O aviso da sessão no guia aberto (F18.1). A chave não depende do botão Salvar e
// só muda depois da confirmação, que mostra o texto exato que vai sair.
export function AvisoSessao({ guia, porSalvar, acabouDeDesligar, onMudou }: Props) {
  const [dialogo, setDialogo] = useState<'avisar' | 'mudanca' | 'desligar' | null>(null);
  const id = useId();
  const estado = estadoAviso(guia, porSalvar);
  const sessao = sessaoDoGuia(guia);
  const mudanca = dialogo === 'mudanca';

  async function avisar() {
    if (!sessao) return;
    try {
      await avisarSessao({ id: guia.id, ...sessao }, mudanca);
    } catch (erro) {
      // O aviso pode ter saído (a resposta se perdeu) ou o guia pode ter mudado em
      // outro aparelho: a tela volta a mostrar o que está guardado.
      await buscarGuia(guia.id).then((atual) => onMudou(atual, false), () => {});
      throw erro;
    }
    const agora = new Date().toISOString();
    onMudou(
      {
        ...guia,
        // Ligar o aviso marca o lembrete; avisar a mudança não mexe nele, que foi
        // refeito ao salvar a data nova.
        ...(mudanca
          ? { aviso_mudanca_em: agora }
          : {
              aviso_em: agora,
              aviso_mudanca_em: null,
              lembrete_em: null,
              lembrete_sai_em: calcularLembrete(guia),
            }),
        aviso_data: sessao.data,
        aviso_hora: sessao.hora,
      },
      false,
    );
  }

  let situacao = '';
  if (guia.aviso_mudanca_em) {
    situacao = `Jogadores avisados da mudança em ${carimbo(guia.aviso_mudanca_em)}.`;
  } else if (guia.aviso_em) {
    situacao = `Jogadores avisados em ${carimbo(guia.aviso_em)}.`;
  } else if (acabouDeDesligar) {
    situacao = 'Aviso desligado. A sessão saiu de "Próxima sessão" dos jogadores.';
  }

  return (
    <div className="aviso-sessao">
      <Chave
        nome="Avisar os jogadores desta sessão"
        ajuda={estado.ajuda}
        ligada={estado.ligada}
        parada={estado.parada}
        descritaPor={`${id}-situacao ${id}-lembrete`}
        onMudar={(ligar) => setDialogo(ligar ? 'avisar' : 'desligar')}
      />
      <p id={`${id}-situacao`} role="status" className="aviso-sessao__situacao">{situacao}</p>
      <LembreteSessao
        guia={guia}
        idFrase={`${id}-lembrete`}
        onMudou={(gravado) => onMudou(gravado, acabouDeDesligar)}
      />
      {estado.mudou && (
        <div className="aviso-sessao__mudou">
          <p>
            A data mudou depois do aviso. O cartão dos jogadores já mostra a nova; o popup só sai se
            você avisar.
          </p>
          <button
            type="button"
            className="botao--secundario"
            disabled={porSalvar}
            onClick={() => setDialogo('mudanca')}
          >
            Avisar a mudança
          </button>
        </div>
      )}

      <DialogoConfirmacao
        aberto={sessao !== null && (dialogo === 'avisar' || dialogo === 'mudanca')}
        titulo={mudanca ? 'Avisar a mudança?' : 'Avisar os jogadores?'}
        rotuloConfirmar={mudanca ? 'Avisar a mudança' : 'Avisar os jogadores'}
        rotuloOcupado="Avisando..."
        perigo={false}
        onConfirmar={avisar}
        onFechar={() => setDialogo(null)}
      >
        <p>Eles recebem este aviso no celular:</p>
        {sessao && <PopupCelular aviso={avisoDeSessao(sessao, mudanca)} />}
        <p className="aviso-sessao__nota">
          Vai para os jogadores com "Sessão marcada" ligada. O conteúdo do guia não vai junto.
        </p>
        <p className="aviso-sessao__nota">{lembreteNaConfirmacao(guia)}</p>
      </DialogoConfirmacao>
      <DialogoPararDeAvisar
        aberto={dialogo === 'desligar'}
        onConfirmar={async () => onMudou(await desligarAvisoSessao(guia.id), true)}
        onFechar={() => setDialogo(null)}
      />
    </div>
  );
}

/** Também aparece ao salvar uma sessão avisada sem data ou sem hora. */
export function DialogoPararDeAvisar({
  aberto,
  onConfirmar,
  onFechar,
}: {
  aberto: boolean;
  onConfirmar: () => Promise<void>;
  onFechar: () => void;
}) {
  return (
    <DialogoConfirmacao
      aberto={aberto}
      titulo="Parar de avisar esta sessão?"
      rotuloCancelar="Manter o aviso"
      rotuloConfirmar="Parar de avisar"
      onConfirmar={onConfirmar}
      onFechar={onFechar}
    >
      <p>Ela sai de "Próxima sessão" na Ficha dos jogadores, e o lembrete é cancelado.</p>
      <p className="dialogo__aviso">Os jogadores não recebem aviso de que a sessão saiu.</p>
    </DialogoConfirmacao>
  );
}
