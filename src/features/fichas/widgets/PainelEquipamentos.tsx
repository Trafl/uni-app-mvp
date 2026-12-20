import { type PainelProps } from './registro';
import { EquipamentosAtivos } from '../EquipamentosAtivos';

export function PainelEquipamentos({ personagemId }: PainelProps) {
  return (
    <section className="painel">
      <EquipamentosAtivos personagemId={personagemId} />
    </section>
  );
}