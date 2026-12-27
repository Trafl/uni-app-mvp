import { IconePixel } from '../../ui/IconePixel';
import './Coracoes.css';

// Afinidade de 1 a 10 em corações pixel: cheios na cor da vida, vazios só
// com contorno. Leitor de tela ouve "Afinidade N de 10".
export function Coracoes({ afinidade, tamanho = 14 }: { afinidade: number; tamanho?: number }) {
  const cheios = Math.max(0, Math.min(10, afinidade));
  const rotulo = `Afinidade ${cheios} de 10`;
  return (
    <span className="aba-relacoes__afinidade" role="img" aria-label={rotulo} title={rotulo}>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={`aba-relacoes__coracao aba-relacoes__coracao--${i < cheios ? 'cheio' : 'vazio'}`}
        >
          <IconePixel nome="vida" familia="vida" tamanho={tamanho} />
        </span>
      ))}
    </span>
  );
}
