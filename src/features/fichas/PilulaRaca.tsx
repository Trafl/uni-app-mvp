// Pílula da raça ao lado da Classe no cabeçalho da ficha (F17.4). Sem raça,
// não há pílula.
export function PilulaRaca({ raca }: { raca: string | null }) {
  if (!raca) return null;
  return (
    <span className="cabecalho-ficha__raca">
      <span className="visually-hidden">Raça </span>
      {raca}
    </span>
  );
}
