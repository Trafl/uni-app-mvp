import { type PainelProps } from './registro';
import { Secao } from '../../../ui/Secao';
import { IconePixel } from '../../../ui/IconePixel';

/**
 * Painel de Caminhos (placeholder).
 * Placeholder: o registro tem os 12 painéis, mas a listagem e a edição
 * ainda não foram implementadas. A tabela caminhos_personagem já existe.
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
          Edição de caminhos ainda não implementada. Os dados vêm da tabela caminhos_personagem (migração 20261216092500).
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