import { useSyncExternalStore } from 'react';
import { Secao } from '../../ui/Secao';
import {
  aplicarVersaoNova,
  lerEstadoVersao,
  ouvirEstadoVersao,
  procurarVersaoNova,
  type SituacaoVersao,
} from './atualizacao';
import { dataDaVersao, VERSAO_APP } from './versao';
import './Atualizacao.css';

const TEXTO: Record<SituacaoVersao, string> = {
  'em-dia': 'O app está em dia.',
  procurando: 'Procurando versão nova...',
  nova: 'Há uma versão nova.',
  falhou: 'Não foi possível procurar agora. Confira a internet e tente de novo.',
};

// "Sobre o app" na aba Sistema (F21.5): a versão deste aparelho e a troca à mão.
export function SecaoSobre() {
  const { situacao } = useSyncExternalStore(ouvirEstadoVersao, lerEstadoVersao);
  return (
    <Secao titulo="Sobre o app" nivelTitulo={3} className="moldura-joias sistema-secao">
      <div className="sobre-app">
        <p className="sobre-app__versao">
          <strong>Versão de {dataDaVersao(VERSAO_APP.data)}</strong>
          <span className="sobre-app__codigo">código {VERSAO_APP.codigo}</span>
        </p>
        <p className="sobre-app__estado" role="status">
          <span className="sobre-app__estrela" aria-hidden="true" />
          {TEXTO[situacao]}
        </p>
        {situacao === 'nova' ? (
          <button type="button" className="botao--primario" onClick={aplicarVersaoNova}>Atualizar</button>
        ) : (
          <button
            type="button"
            className="botao--secundario"
            disabled={situacao === 'procurando'}
            onClick={() => void procurarVersaoNova(true)}
          >
            Procurar versão nova
          </button>
        )}
      </div>
    </Secao>
  );
}
