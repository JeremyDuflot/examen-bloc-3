import React, { useEffect, useState } from "react";
const base = import.meta.env.VITE_BASE_URL || "/";

const formatDate = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

const MyLoans = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLoans = async () => {
    fetch(base + "api/loans", {
      method: "GET",
      credentials: "include",
    })
      .then((res) => {
        if (res.status === 401)
          throw new Error("Connectez-vous pour voir vos emprunts");
        if (!res.ok) {
          throw new Error("Erreur lors du chargement des emprunts");
        }
        return res.json();
      })
      .then((data) => {
        setLoans(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadLoans();
  }, []);

  if (loading) return <p>Chargement...</p>;
  if (error) return <p>Erreur : {error}</p>;

  // signaler les retours

  const handleReturn = async (loanId) => {
    if (!confirm("Êtes-vous sûr de vouloir rendre ce livre ?")) return;
    fetch(base + `api/loans/${loanId}/return`, {
      method: "PUT",
      credentials: "include",
    })
      .then((res) => {
        if (res.status === 401)
          throw new Error("Connectez-vous pour rendre un livre");
        if (res.status === 404) throw new Error("Emprunt introuvable");
        if (res.status === 409) throw new Error("Ce livre a déjà été rendu");
        if (!res.ok) {
          throw new Error("Erreur lors du retour du livre");
        }
        return res.text();
      })
      .then(() => {
        loadLoans();
      })
      .catch((err) => {
        alert(err.message);
      });
  };

  // en retard de plus de 30 jours
  const overdueLoans = loans.filter((e) => e.en_retard);

  return (
    <div className="container">
      <h2>Mes emprunts</h2>

      {overdueLoans.length > 0 && (
        <p className="alerte-retard">
          ⚠️ Vous avez {overdueLoans.length} emprunt(s) de plus de 30 jours.
          Merci de rendre le(s) livre(s).
        </p>
      )}

      {loans.length === 0 ? (
        <p>Aucun emprunt.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Livre</th>
              <th>Auteur</th>
              <th>Emprunté le</th>
              <th>Retour prévu</th>
              <th>Rendu le</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((e) => (
              <tr
                key={e.id_emprunt}
                className={e.en_retard ? "ligne-retard" : ""}
              >
                <td>{e.titre}</td>
                <td>{e.auteur}</td>
                <td>{formatDate(e.date_emprunt)}</td>
                <td>{formatDate(e.date_retour_prevue)}</td>
                <td>{formatDate(e.date_retour_effective)}</td>
                <td>
                  {!e.date_retour_effective && (
                    <button onClick={() => handleReturn(e.id_emprunt)}>
                      Signaler le retour
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default MyLoans;
