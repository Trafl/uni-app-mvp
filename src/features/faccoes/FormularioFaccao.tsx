import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { EmblemaFaccao } from './EmblemaFaccao';
import { CORES_PRONTAS, corEscuraDemais, estiloDaCor, type IconeFaccao } from './faccoes';

export type RascunhoFaccao = {
  /** Nulo = facção nova. */
  id: string | null;
  nome: string;
  cor: string;
  descricao: string;
  midiaId: string | null;
  icone?: IconeFaccao;
};

type Props = {
  rascunho: RascunhoFaccao;
  onMudar: (rascunho: RascunhoFaccao) => void;
  onEscolherIcone: () => void;
  onSalvar: () => Promise<void>;
  onFechar: () => void;
};

// Criar ou editar uma facção. O rascunho fica com quem abre: escolher o ícone fecha o
// diálogo por um momento, e nada do que foi digitado se perde.
export function FormularioFaccao({ rascunho, onMudar, onEscolherIcone, onSalvar, onFechar }: Props) {
  const { id, nome, cor, descricao, midiaId, icone } = rascunho;
  const mudar = (campos: Partial<RascunhoFaccao>) => onMudar({ ...rascunho, ...campos });

  return (
    <DialogoConfirmacao
      aberto
      titulo={id ? 'Editar facção' : 'Nova facção'}
      rotuloConfirmar="Salvar"
      rotuloOcupado="Salvando..."
      perigo={false}
      formulario
      onConfirmar={async () => {
        if (!nome.trim()) throw new Error('Escreva o nome da facção.');
        await onSalvar();
      }}
      onFechar={onFechar}
    >
      <div className="faccao-form">
        <label className="campo">
          <span>Nome</span>
          <input type="text" maxLength={60} value={nome} onChange={(e) => mudar({ nome: e.target.value })} />
        </label>
        <div>
          <label className="campo">
            <span>Cor da facção</span>
            {/* O navegador só aceita o código em minúsculas neste campo. */}
            <input
              type="color"
              className="faccao-form__cor"
              value={cor.toLowerCase()}
              onChange={(e) => mudar({ cor: e.target.value })}
            />
          </label>
          <div className="faccao-form__prontas" role="group" aria-label="Cores prontas">
            {CORES_PRONTAS.map((pronta) => (
              <button
                key={pronta.nome}
                type="button"
                className="faccao-form__pronta"
                aria-pressed={pronta.cor === cor.toLowerCase()}
                onClick={() => mudar({ cor: pronta.cor })}
              >
                <span className="faccao-marca" style={estiloDaCor(pronta.cor)} aria-hidden="true" />
                {pronta.nome}
              </button>
            ))}
          </div>
          <div role="status">
            {corEscuraDemais(cor) && (
              <p className="faccao-form__aviso">
                Esta cor é escura demais para o fundo: no desenho ela aparece mais clara. O código guardado continua
                o que você escolheu.
              </p>
            )}
          </div>
        </div>
        <label className="campo">
          <span>Descrição (opcional; os jogadores que veem a facção leem)</span>
          <textarea rows={4} value={descricao} onChange={(e) => mudar({ descricao: e.target.value })} />
        </label>
        <div className="faccao-form__icone">
          <EmblemaFaccao cor={cor} icone={icone} />
          <button type="button" className="botao--secundario botao--pequeno" onClick={onEscolherIcone}>
            Escolher ícone
          </button>
          {midiaId && (
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              onClick={() => mudar({ midiaId: null, icone: undefined })}
            >
              Usar o estandarte
            </button>
          )}
        </div>
      </div>
    </DialogoConfirmacao>
  );
}
