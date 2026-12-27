import { IconePixel } from '../../ui/IconePixel';
import './SeloMorto.css';

// Marca de personagem morto (F17.1). A caveira vai sempre com a palavra
// "Morto": sozinha, ela se confundiria com as caveiras do nível de ameaça.
export function SeloMorto() {
  return (
    <span className="selo-morto">
      <IconePixel nome="caveira" familia="osso" tamanho={24} />
      Morto
    </span>
  );
}
