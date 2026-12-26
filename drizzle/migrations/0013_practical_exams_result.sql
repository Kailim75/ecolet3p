-- Décision de l'épreuve pratique : true = admis, false = non admis, null = pas encore connue.
-- La colonne vient d'être créée avec false par défaut : ces valeurs ne sont pas des décisions.
alter table public.practical_exams
  alter column admitted drop not null,
  alter column admitted drop default,
  add column result_path text;
update public.practical_exams set admitted = null where admitted is false;
