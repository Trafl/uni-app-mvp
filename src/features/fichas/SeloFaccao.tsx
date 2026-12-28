import { IconePixel } from '../../ui/IconePixel';

// Selo de facção no cabeçalho da ficha (UI.8, spec de interface 6.1): Solar
// no tom do Sol e Lunar no tom da Lua. É um estandarte pendurado na moldura; no
// modo sóbrio, uma pílula (F16.4). Sem facção (nulo) ou valor fora da
// lista fechada, não há selo.
export function SeloFaccao({ faccao }: { faccao: string | null }) {
  if (faccao !== 'solar' && faccao !== 'lunar') return null;
  const solar = faccao === 'solar';
  return (
    <span className={`cabecalho-ficha__faccao cabecalho-ficha__faccao--${faccao}`}>
      <IconePixel nome={solar ? 'sol' : 'lua'} familia={solar ? 'sol' : 'lua'} tamanho={16} />
      <span className="cabecalho-ficha__faccao-nome">
        <span className="visually-hidden">Facção </span>
        {solar ? 'Solar' : 'Lunar'}
      </span>
    </span>
  );
}
