import { useSyncExternalStore } from 'react';
import { aplicarVersaoNova, esconderAvisoVersao, lerEstadoVersao, ouvirEstadoVersao } from './atualizacao';
import './Atualizacao.css';

// Aviso de versão nova (F21.5), do modelo aprovado design/modelos/atualizacao.html. Só
// aparece quando há texto não salvo: sem texto, a troca é automática.
export function AvisoVersao() {
  const { avisar } = useSyncExternalStore(ouvirEstadoVersao, lerEstadoVersao);
  return (
    <div role="status">
      {avisar && (
        <div className="aviso-versao">
          <span className="aviso-versao__estrela" aria-hidden="true" />
          <div className="aviso-versao__texto">
            <strong>Versão nova disponível</strong>
            <span>Salve o que está escrevendo antes.</span>
          </div>
          <button type="button" className="botao--primario botao--pequeno" onClick={aplicarVersaoNova}>
            Atualizar
          </button>
          <button
            type="button"
            className="aviso-versao__fechar"
            aria-label="Fechar aviso de versão nova"
            onClick={esconderAvisoVersao}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
