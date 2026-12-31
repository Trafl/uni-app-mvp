import { useEffect, useState } from 'react';
import { buscarItensFicha, EVENTO_ITENS_ALTERADOS, type ItemFicha } from './AbaItensFicha';
import { Estado } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { EfeitosEquipamento } from '../itens/EfeitosEquipamento';
import { DescricaoItem } from '../itens/DescricaoItem';
import '../itens/Itens.css';

// Equipamentos ativos em leitura na aba Ficha (spec 6.10 e 5.13), com o ícone
// de cada um (F21.4), do modelo aprovado design/modelos/equipamentos-ficha.html.
export function EquipamentosAtivos({ personagemId }: { personagemId: string }) {
  const [equipamentos, setEquipamentos] = useState<ItemFicha[] | null>(null);

  useEffect(() => {
    let ativo = true;
    const carregar = () => {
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
    };
    carregar();
    // A aba Itens avisa quando um item muda (entregar, retirar, criar...).
    const aoMudar = (evento: Event) => {
      if ((evento as CustomEvent<string>).detail === personagemId) carregar();
    };
    window.addEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
    return () => {
      ativo = false;
      window.removeEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
    };
  }, [personagemId]);

  if (!equipamentos) return null;
  if (equipamentos.length === 0) {
    return (
      <Estado
        tipo="vazio"
        titulo=""
        tamanho="pequeno"
        icone={<IconePixel nome="equipamento" tamanho={48} />}
        mensagem="Nenhum equipamento ativo."
      />
    );
  }

  return (
    <section className="equipamentos-ativos" aria-label="Equipamentos ativos">
      <ul className="aba-itens__lista">
        {equipamentos.map((item) => (
          <li key={item.id} className="aba-itens__item">
            <div className="equipamento-ativo">
              {item.imagem?.url ? (
                <span className="equipamento-ativo__quadro">
                  <img src={item.imagem.url} alt={`Ícone de ${item.nome}`} />
                </span>
              ) : (
                <span className="equipamento-ativo__quadro equipamento-ativo__quadro--vazio">
                  <IconePixel nome="equipamento" tamanho={48} familia="lua" />
                </span>
              )}
              <div className="equipamento-ativo__texto">
                <h4>{item.nome}</h4>
                {(item.dado_arma || item.bonus.trim() !== '') && (
                  <p className="aba-itens__detalhes">
                    {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
                    {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
                  </p>
                )}
                <EfeitosEquipamento
                  itemId={item.id}
                  nomeItem={item.nome}
                  atributoDano={item.atributo_dano}
                  efeitos={item.efeitos}
                  textoBonus={item.bonus}
                  podeEditar={false}
                  aoMudar={() => {}}
                />
              </div>
            </div>
            <DescricaoItem>{item.descricao_md}</DescricaoItem>
          </li>
        ))}
      </ul>
    </section>
  );
}
