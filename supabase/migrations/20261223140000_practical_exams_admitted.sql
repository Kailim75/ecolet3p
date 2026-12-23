-- Réussite à l'épreuve pratique, saisie par l'école après la décision de la CMA et
-- affichée à l'élève par exam-results-v2. false = pas de décision connue, jamais « échec ».
alter table public.practical_exams add column admitted boolean not null default false;
