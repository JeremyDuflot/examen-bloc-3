const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./../services/database");

const {
  authenticateToken,
  isAdmin,
  JWT_SECRET,
} = require("../middleware/auth");

const PUBLIC_COLUMNS = "id, nom, prenom, email, date_inscription, role";

const serverError = (res, err) => {
  console.error(err);
  return res.status(500).json({ message: "Erreur serveur" });
};

router
  .get("/", authenticateToken, isAdmin, (_, res) => {
    const sql = `SELECT ${PUBLIC_COLUMNS} FROM utilisateurs`;
    db.execute(sql, (err, results) => {
      if (err) return serverError(res, err);
      res.json(results);
    });
  })

  .post("/register", async (req, res) => {
    const { name, prenom, email, password } = req.body;

    if (!name || !prenom || !email || !password) {
      return res
        .status(400)
        .json({ message: "Tous les champs sont obligatoires" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Email invalide" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Mot de passe : 8 caractères minimum" });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const sql =
        "INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, 'utilisateur')";
      db.execute(sql, [name, prenom, email, hashedPassword], (err) => {
        if (err) {
          console.error(err);
          return res
            .status(500)
            .json({ message: "Erreur lors de l'inscription" });
        }
        res.status(201).json({ message: "Utilisateur enregistré" });
      });
    } catch (err) {
      serverError(res, err);
    }
  })

  .put("/:id", authenticateToken, (req, res) => {
    const id = Number(req.params.id);
    const isAdminUser = req.user.role === "admin";
    if (req.user.id !== id && !isAdminUser) {
      return res.status(403).json({ message: "Accès interdit" });
    }
    const { nom, prenom, email, role } = req.body;
    if (!nom || !prenom || !email) {
      return res
        .status(400)
        .json({ message: "Nom, prénom et email obligatoires" });
    }
    const sql =
      isAdminUser && role
        ? "UPDATE utilisateurs SET nom = ?, prenom = ?, email = ?, role = ? WHERE id = ?"
        : "UPDATE utilisateurs SET nom = ?, prenom = ?, email = ? WHERE id = ?";
    const params =
      isAdminUser && role
        ? [nom, prenom, email, role, id]
        : [nom, prenom, email, id];
    db.execute(sql, params, (err) => {
      if (err) return serverError(res, err);
      res.json({ message: "Utilisateur mis à jour" });
    });
  })

  .post("/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email et mot de passe obligatoires" });
    }
    const sql = "SELECT * FROM utilisateurs WHERE email = ?";
    db.execute(sql, [email], async (err, results) => {
      if (err) return serverError(res, err);
      if (results.length === 0) {
        return res
          .status(401)
          .json({ message: "Email ou mot de passe incorrect" });
      }
      const user = results[0];
      const isMatch = await bcrypt.compare(password, user.mot_de_passe);
      if (!isMatch) {
        return res
          .status(401)
          .json({ message: "Email ou mot de passe incorrect" });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: "2h" },
      );
      res.cookie("token", token, {
        httpOnly: true,
        secure: false, // Utiliser 'true' si HTTPS
        sameSite: "strict",
      });
      res.json({
        message: "Connexion réussie",
        user: { id: user.id, email: user.email, role: user.role },
      });
    });
  })

  .get("/user-role", authenticateToken, (req, res) => {
    res.json({ role: req.user.role });
  })

  .get("/:id", authenticateToken, (req, res) => {
    const id = Number(req.params.id);
    if (req.user.id !== id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Accès interdit" });
    }
    const sql = `SELECT ${PUBLIC_COLUMNS} FROM utilisateurs WHERE id = ?`;
    db.execute(sql, [id], (err, result) => {
      if (err) return serverError(res, err);
      if (result.length === 0) {
        return res.status(404).json({ message: "Utilisateur introuvable" });
      }
      res.json(result[0]);
    });
  });

module.exports = router;
