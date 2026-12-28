import type { AvisoPush } from '../../../supabase/functions/_shared/textosPush';
import './Notificacoes.css';

/** Como o aviso chega no celular, para a confirmação do mestre. Quem desenha o de verdade é o aparelho. */
export function PopupCelular({ aviso }: { aviso: AvisoPush }) {
  return (
    <div className="popup-celular">
      <img src="/icon.svg" alt="" />
      <div>
        <p className="popup-celular__app">UniPolaris · agora</p>
        <p className="popup-celular__titulo">{aviso.titulo}</p>
        <p className="popup-celular__corpo">{aviso.corpo}</p>
      </div>
    </div>
  );
}
