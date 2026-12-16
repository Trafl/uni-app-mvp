// Cola de comandos markdown (backlog F11.3): texto de ajuda em
// letras pequenas, recolhível, embaixo dos editores de texto.

export function DicaMarkdown() {
  return (
    <details className="dica-markdown">
      <summary>Comandos de markdown</summary>
      <ul>
        <li><code>**negrito**</code> e <code>*itálico*</code></li>
        <li><code>#</code> a <code>######</code> criam cabeçalhos</li>
        <li><code>- item</code> lista com marcadores</li>
        <li><code>1. item</code> lista numerada</li>
        <li><code>&gt; citação</code></li>
        <li><code>`código`</code></li>
        <li><code>[texto](https://...)</code> link externo</li>
        <li><code>/</code> no texto abre a busca de links internos (lore, personagem, item)</li>
        <li><code>![nome](midia:ID)</code> imagem da biblioteca — use "Inserir imagem"</li>
      </ul>
    </details>
  );
}
