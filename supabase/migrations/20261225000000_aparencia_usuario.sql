-- Aparência por usuário (UI.9, spec de interface 3.2 e 3.4): era visual e
-- modo sóbrio em preferencias_usuario, tabela que já existe.
--
-- - era: lista fechada. 'medieval' é o padrão; 'cosmico' é a segunda era.
--   Uma era nova entra nesta lista e em tokens.css, sem editar componente.
-- - modo_sobrio: tira molduras e ilustrações, mantém paleta e tipografia.
--
-- RLS: a política preferencias_proprias (email = email_atual()) já cobre as
-- colunas novas. Preferência é pessoal, inclusive para o mestre.
-- Backup: preferencias_usuario já entra no backup com select('*').

alter table preferencias_usuario
  add column era text not null default 'medieval'
    check (era in ('medieval', 'cosmico')),
  add column modo_sobrio boolean not null default false;
