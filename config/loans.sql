Use library;
SET NAMES utf8mb4;

CREATE TABLE `emprunts` (
  id_emprunt INT AUTO_INCREMENT PRIMARY KEY,
  id_utilisateur INT NOT NULL,
  id_livre INT NOT NULL,
  date_emprunt DATE NOT NULL DEFAULT (CURRENT_DATE),
  date_retour_prevue DATE NOT NULL,
  date_retour_effective DATE NULL,
  FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (id_livre) REFERENCES livres(id) ON DELETE CASCADE,
  CHECK (date_retour_prevue >= date_emprunt),
  CHECK (date_retour_prevue <= DATE_ADD(date_emprunt, INTERVAL 30 DAY)),
  CHECK (date_retour_effective IS NULL OR date_retour_effective >= date_emprunt)
) ENGINE=InnoDB, CHARSET=utf8mb4, COLLATE=utf8mb4_general_ci;

INSERT INTO emprunts (id_utilisateur, id_livre, date_emprunt, date_retour_prevue, date_retour_effective) VALUES
(2, 1, CURRENT_DATE - INTERVAL 10 DAY, CURRENT_DATE + INTERVAL 20 DAY, NULL), -- emprunt en cours
(2, 4, CURRENT_DATE - INTERVAL 40 DAY, CURRENT_DATE - INTERVAL 10 DAY, NULL), -- emprunt en retard
(2, 1, CURRENT_DATE - INTERVAL 60 DAY, CURRENT_DATE - INTERVAL 40 DAY, CURRENT_DATE - INTERVAL 45 DAY); -- emprunt rendu

UPDATE livres SET statut = 'emprunté' WHERE id IN (1, 4);
