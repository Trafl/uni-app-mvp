import { type PainelProps } from './registro';
import { EquipamentosAtivos } from '../EquipamentosAtivos';

export function PainelEquipamentos({ personagemId }: PainelProps) {
  return (
    <section className="painel">
      <h3>Equipamentos</h3>
      <EquipamentosAtivos personagemId={personagemId} />
    </section>
  );
}