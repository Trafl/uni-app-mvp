import { useEffect, useState } from 'react';
import { buscarItensFicha, type ItemFicha } from './AbaItensFicha';

// Equipamentos ativos em leitura na aba Ficha (spec 6.10 e 5.13).
export function EquipamentosAtivos({ personagemId }: { personagemId: string }) {
  const [equipamentos, setEquipamentos] = useState<ItemFicha[] | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarItensFicha(personagemId)
      .then((itens) => {
        if (ativo) {
          setEquipamentos(
            itens.filter((item) => item.categoria === 'equipamento' && item.ativo),
          );
        }
      })
      .catch(() => {
        if (ativo) setEquipamentos([]);
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  if (!equipamentos || equipamentos.length === 0) return null;

  return (
    <section className="equipamentos-ativos">
      <h2>Equipamentos</h2>
      <ul className="aba-itens__lista">
        {equipamentos.map((item) => (
          <li key={item.id} className="aba-itens__item">
            <h4>{item.nome}</h4>
            <p className="aba-itens__detalhes">
              {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
              {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
