import './Astro.css';
import './Ceu.css';

// Céu profundo, atrás de todas as telas (F16.7). A arte sai de
// design/modelos/gera_ceu.py --app; não editar os PNG à mão.
// `livre` põe a espiral e o clarão, só em tela com espaço livre (a de entrada).
// `margens` põe planetas nas margens da Ficha, em tela larga na era cósmica.
export function Ceu({ livre = false, margens = false }: { livre?: boolean; margens?: boolean }) {
  return (
    <div className="ceu" aria-hidden="true">
      <i />
      {livre && (
        <>
          <span className="astro astro--espiral" />
          <span className="astro astro--clarao" />
        </>
      )}
      {margens && (
        <>
          <span className="astro astro--margem-esquerda" />
          <span className="astro astro--margem-direita" />
        </>
      )}
      <b className="ceu__cadente" />
    </div>
  );
}
