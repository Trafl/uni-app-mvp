type Props = {
  resets: number;
  maximo?: number;
};

// Um ★ por reset (0 a 7), spec 5.11.
export function EstrelasReset({ resets, maximo = 7 }: Props) {
  return (
    <span className="estrelas-reset" role="img" aria-label={`${resets} de ${maximo} resets`}>
      {Array.from({ length: maximo }, (_, i) => (
        <span key={i} className={i < resets ? 'estrela estrela--acesa' : 'estrela'} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}
