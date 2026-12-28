import { MarkdownTexto } from '../texto/MarkdownTexto';
import './Itens.css';

/** A descrição de um item ou equipamento, em destaque. Vazia, não ocupa lugar. */
export function DescricaoItem({ children }: { children: string }) {
  if (children.trim() === '') return null;
  return <MarkdownTexto className="item-descricao">{children}</MarkdownTexto>;
}
