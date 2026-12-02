const express = require("express");
const router = express.Router();
const db = require("../services/database").promise();

const { authenticateToken } = require("../middleware/auth");

// GET
router.get("/", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT e.id_emprunt, e.date_emprunt, e.date_retour_prevue, e.date_retour_effective,
              l.id AS id_livre, l.titre, l.auteur,
              (e.date_retour_effective IS NULL AND DATEDIFF(CURRENT_DATE, e.date_emprunt) > 30) AS en_retard
       FROM emprunts e
       JOIN livres l ON l.id = e.id_livre
       WHERE e.id_utilisateur = ?
       ORDER BY e.date_emprunt DESC`,
      [req.user.id],
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Erreur serveur");
  }
});

// POST
router.post("/", authenticateToken, async (req, res) => {
  const { id_livre, date_retour_prevue } = req.body;

  if (!Number.isInteger(Number(id_livre)) || Number(id_livre) <= 0) {
    return res.status(400).send("Livre invalide");
  }
  const retour = new Date(`${date_retour_prevue}T00:00:00`);
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  const jours = (retour - aujourdhui) / (1000 * 60 * 60 * 24);
  if (isNaN(jours) || jours < 0 || jours > 30) {
    return res
      .status(400)
      .send("La date de retour doit être dans les 30 prochains jours");
  }

  let bookReserved = false;
  try {
    const [result] = await db.execute(
      "UPDATE livres SET statut = 'emprunté' WHERE id = ? AND statut = 'disponible'",
      [id_livre],
    );
    if (result.affectedRows === 0) {
      return res.status(409).send("Livre introuvable ou déjà emprunté");
    }
    bookReserved = true;

    await db.execute(
      "INSERT INTO emprunts (id_utilisateur, id_livre, date_retour_prevue) VALUES (?, ?, ?)",
      [req.user.id, id_livre, date_retour_prevue],
    );
    res.status(201).send("Livre emprunté");
  } catch (err) {
    console.error(err);
    // ➕ l'emprunt n'a pas été créé → on rend le livre à nouveau disponible
    if (bookReserved) {
      await db
        .query("UPDATE livres SET statut = 'disponible' WHERE id = ?", [
          id_livre,
        ])
        .catch((e) => console.error(e));
    }
    res.status(500).send("Erreur serveur");
  }
});

// PUT
router.put("/:id/return", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id_utilisateur, id_livre, date_retour_effective FROM emprunts WHERE id_emprunt = ?",
      [req.params.id],
    );
    if (rows.length === 0) return res.status(404).send("Emprunt introuvable");

    const emprunt = rows[0];
    if (emprunt.id_utilisateur !== req.user.id)
      return res.status(403).send("Accès interdit");
    if (emprunt.date_retour_effective)
      return res.status(409).send("Livre déjà rendu");

    await db.execute(
      "UPDATE emprunts SET date_retour_effective = CURRENT_DATE WHERE id_emprunt = ?",
      [req.params.id],
    );
    await db.execute("UPDATE livres SET statut = 'disponible' WHERE id = ?", [
      emprunt.id_livre,
    ]);
    res.send("Retour enregistré");
  } catch (err) {
    console.error(err);
    res.status(500).send("Erreur serveur");
  }
});

module.exports = router;
