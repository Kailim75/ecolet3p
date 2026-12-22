# Rappels automatiques de rendez-vous

Avant toute activation, placer un secret aléatoire dédié de 32 octets encodé en hexadécimal dans le coffre du planificateur et dans la variable serveur `APPOINTMENT_REMINDER_SECRET`. Ne jamais le placer dans le navigateur, une URL, GitHub ou les journaux.

Le planificateur appelle `appointment-reminder` en POST avec l’en-tête `x-appointment-reminder-secret` issu de son coffre. Vérifier en test le refus sans clé et l’envoi fictif avec clé avant toute bascule coordonnée. Tant que le planificateur n’est pas configuré, les rappels seront refusés.
