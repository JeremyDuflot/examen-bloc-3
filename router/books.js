const express = require("express");
const router = express.Router();
const db = require("./../services/database");
const { authenticateToken, isAdmin } = require("../middleware/auth");

const serverError = (res, err) => {
  console.error(err);
  return res.status(500).json({ message: "Erreur serveur" });
};

const v = (value) => (value === undefined ? null : value);

router

  .get("/", (_, res) => {
    const sql = "SELECT * FROM livres";
    db.execute(sql, (err, results) => {
      if (err) return serverError(res, err);
      res.json(results);
    });
  })

  .post("/", authenticateToken, isAdmin, (req, res) => {
    const {
      title,
      author,
      date_publication,
      isbn,
      description,
      status,
      cover,
    } = req.body;
    if (!title || !author || !date_publication || !isbn) {
      return res
        .status(400)
        .json({ message: "Titre, auteur, date et ISBN obligatoires" });
    }
    const sql =
      "INSERT INTO livres (titre, auteur, date_publication, isbn, description, statut, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?)";
    db.execute(
      sql,
      [
        title,
        author,
        date_publication,
        isbn,
        v(description) ?? "",
        status === "emprunté" ? "emprunté" : "disponible",
        v(cover) ?? "",
      ],
      (err) => {
        if (err) return serverError(res, err);
        res.status(201).send("Livre ajouté");
      },
    );
  })

  .get("/:id", (req, res) => {
    const sql = "SELECT * FROM livres WHERE id = ?";
    db.execute(sql, [req.params.id], (err, result) => {
      if (err) return serverError(res, err);
      res.json(result);
    });
  })

  .put("/:id", authenticateToken, isAdmin, (req, res) => {
    const {
      title,
      author,
      published_date,
      isbn,
      description,
      status,
      photo_url,
    } = req.body;
    const sql =
      "UPDATE livres SET titre = ?, auteur = ?, date_publication = ?, isbn = ?, description = ?, statut = ?, photo_url = ? WHERE id = ?";
    db.execute(
      sql,
      [
        v(title),
        v(author),
        v(published_date),
        v(isbn),
        v(description),
        v(status),
        v(photo_url),
        req.params.id,
      ],
      (err) => {
        if (err) return serverError(res, err);
        res.send("Livre mis à jour");
      },
    );
  })

  .delete("/:id", authenticateToken, isAdmin, (req, res) => {
    const sql = "DELETE FROM livres WHERE id = ?";
    db.execute(sql, [req.params.id], (err) => {
      if (err) return serverError(res, err);
      res.send("Livre supprimé");
    });
  });

module.exports = router;
