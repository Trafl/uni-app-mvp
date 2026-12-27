import { useState } from 'react';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { devolverItem } from './itens';

// "Apagar" do jogador (F17.5): o item sai da ficha e volta ao armazém do
// mestre. Dá para pegar de volta pelo ID, enquanto ele estiver lá.
export function ApagarItemFicha({
  item,
  aoConcluir,
}: {
  item: { id: string; nome: string; categoria: 'item' | 'equipamento'; ativo: boolean };
  aoConcluir: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <>
      <button
        type="button"
        className="botao--perigo botao--pequeno"
        aria-haspopup="dialog"
        onClick={() => setConfirmando(true)}
      >
        Apagar
      </button>
      <DialogoConfirmacao
        aberto={confirmando}
        titulo={`Apagar ${item.nome}?`}
        rotuloConfirmar="Apagar"
        rotuloOcupado="Apagando..."
        onConfirmar={async () => {
          await devolverItem(item.id);
          aoConcluir();
        }}
        onFechar={() => setConfirmando(false)}
      >
        <p>
          O item sai da sua ficha e volta para o armazém do mestre. Para pegar de volta, use o ID{' '}
          <code>{item.id}</code>.
        </p>
        {item.categoria === 'equipamento' && item.ativo && (
          <p className="dialogo__aviso">
            Este equipamento está ativo: os efeitos dele deixam de valer.
          </p>
        )}
      </DialogoConfirmacao>
    </>
  );
}
