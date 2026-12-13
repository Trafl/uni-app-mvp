-- Reforma da ficha (spec v1.39, F2R.6): itens ganham categoria, dado da arma
-- e bônus. Dado e bônus só valem em equipamento; RLS e funções de item
-- (reivindicar, transferir, retirar) não mudam (plano 3.7).

alter table itens
  add column categoria   text not null default 'item',
  add column dado_arma   text,
  add column bonus       text not null default '';

alter table itens
  add constraint itens_categoria_check
    check (categoria in ('item', 'equipamento')),
  add constraint itens_dado_arma_check
    check (dado_arma is null or dado_arma in ('D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100')),
  add constraint itens_dado_bonus_check
    check (categoria = 'equipamento' or (dado_arma is null and bonus = ''));
