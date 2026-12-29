// UI Components - Exportações centralizadas

// Abas
export { Abas, AbasSimples, type Aba } from './Abas';

// Secao
export { Secao, SubSecao, DivisorSecao, type PropsSecao, type VarianteSecao, type TamanhoSecao } from './Secao';

// Gaveta
export { Gaveta, useGaveta, type PropsGaveta, type LadoGaveta, type TamanhoGaveta } from './Gaveta';

// DialogoConfirmacao
export { DialogoConfirmacao, type PropsDialogoConfirmacao, type SaidaDialogo } from './DialogoConfirmacao';

// Chave
export { Chave, type PropsChave } from './Chave';

// SeletorPersonagem
export { SeletorPersonagem, type PropsSeletorPersonagem, type OpcaoPersonagem } from './SeletorPersonagem';

// MenuAcoes
export { MenuAcoes, type PropsMenuAcoes, type GrupoMenuAcoes, type ItemMenuAcoes } from './MenuAcoes';

// Parcela
export { Parcela, Parcelas, type PropsParcela, type OrigemParcela } from './Parcela';

// Estado
export {
  Estado,
  EstadoCarregando,
  EstadoVazioInline,
  Toast,
  type PropsEstado,
  type TipoEstado,
  type TamanhoEstado,
  type AcaoEstado,
  type PropsToast,
} from './Estado';

// Shell
export { Shell, type DestinoJogador, type DestinoMestre, type Destino } from './Shell';

// Tokens
export { TOKENS_COR, PARES_TEXTO, PARES_COMPONENTE, type NomeToken } from './tokens';