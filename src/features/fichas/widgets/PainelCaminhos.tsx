import { type PainelProps } from './registro';
import { Secao } from '../../../ui/Secao';
import { IconePixel } from '../../../ui/IconePixel';

/**
 * Painel de Caminhos (placeholder).
 * Dependia de EditorCaminhos e módulo caminhos que não existem.
 * Implementação mínima para satisfazer o registro de 12 painéis.
 */
export function PainelCaminhos({ tipoPersonagem, papel, readOnly = false }: PainelProps) {
  const podeEditar = papel === 'mestre' || tipoPersonagem === 'PC';

  return (
    <Secao
      titulo="Caminhos"
      acoes={<IconePixel nome="ficha" tamanho={18} />}
      recolhivel
      recolhidaPadrao={false}
    >
      <div className="painel-caminhos">
        <p className="painel-caminhos__aviso">
          Painel de Caminhos em desenvolvimento.
        </p>
        {podeEditar && !readOnly && (
          <button
            type="button"
            className="botao botao--primario botao--pequeno"
            disabled
            title="Funcionalidade em desenvolvimento"
          >
            Adicionar Caminho
          </button>
        )}
      </div>
    </Secao>
  );
}