import { useEffect, useState } from 'react';
import {
  buscarBonus,
  buscarEfeitosAtivos,
  buscarFichaSistema,
  buscarMaestriasResumo,
  montarVisaoCalculo,
  type FichaSistema,
} from './calculo';
import { buscarAtributos } from './atributos';
import { useVersaoItens } from './versaoItens';
import { CAMPO_RECURSO, type RecursoAjuste } from './ajusteRapido';

export type MaximosRecursos = Record<RecursoAjuste, number>;

/** Ficha e máximos de Vida, Estamina e PM (com bônus), pelo cálculo de regras/. */
export function useRecursosFicha(personagemId: string, recarga?: number) {
  const [sistema, setSistema] = useState<FichaSistema | null>(null);
  const [maximos, setMaximos] = useState<MaximosRecursos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
    ])
      .then(([dados, atributos, bonus, maestrias, efeitos]) => {
        if (!ativo || !dados) return;
        const visao = montarVisaoCalculo({ sistema: dados, atributos, bonus, maestrias, efeitos });
        const total = (campo: RecursoAjuste) => visao.linhas.find((l) => l.campo === campo)?.total ?? 0;
        setErro(null);
        setSistema(dados);
        setMaximos({ hp: total('hp'), estamina: total('estamina'), pm: total('pm') });
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, recarga, versaoItens]);

  /** Mostra na hora o valor que acabou de ser gravado. */
  function definirAtual(recurso: RecursoAjuste, valor: number) {
    setSistema((atual) => (atual ? { ...atual, [CAMPO_RECURSO[recurso]]: valor } : atual));
  }

  return { sistema, maximos, erro, definirAtual };
}
