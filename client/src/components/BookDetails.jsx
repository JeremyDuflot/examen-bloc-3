import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
const base = import.meta.env.VITE_BASE_URL || "/";

const toInputDate = (date) => date.toISOString().slice(0, 10);

const BookDetails = () => {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [userRole, setUserRole] = useState("");

  const today = toInputDate(new Date());
  const maxDate = toInputDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  const defaultDate = toInputDate(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
  );
  const [returnDate, setReturnDate] = useState(defaultDate);
  const [loanMessage, setLoanMessage] = useState("");

  useEffect(() => {
    fetch(`${base}api/books/${bookId}`, {
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => setBook(data[0]))
      .catch((error) => console.error("Erreur:", error));

    fetch(base + "api/users/user-role", {
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => setUserRole(data.role))
      .catch((error) => setUserRole("Guest"));
  }, [bookId]);

  const handleBack = () => {
    navigate("/books");
  };

  const handleEdit = () => {
    navigate(`/edit_book/${bookId}`);
  };

  const handleDelete = () => {
    console.log("Supprimer le livre:", bookId);
  };

  const handleLoan = () => {
    fetch(base + "api/loans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        id_livre: Number(bookId),
        date_retour_prevue: returnDate,
      }),
    })
      .then((res) => {
        if (res.status === 401)
          return setLoanMessage("Connectez-vous pour emprunter un livre");
        if (res.ok) return navigate("/loans");
        return res.text().then((text) => setLoanMessage(text));
      })
      .catch(() => setLoanMessage("Erreur de connexion au serveur"));
  };

  if (!book) {
    return <p>Livre non trouvé</p>;
  }

  return (
    <div className="container">
      <div className="details">
        <h3>{book.titre}</h3>
        <img className="book-image" src={book.photo_url} alt={book.titre} />
        <p>Auteur : {book.auteur}</p>
        <p>Année de publication : {book.date_publication}</p>
        <p>ISBN : {book.isbn}</p>
        <p>URL de l'image : {book.photo_url}</p>
      </div>

      {book.statut === "disponible" ? (
        <div className="loan">
          <label>
            Date de retour prévue (30 jours max) :{" "}
            <input
              type="date"
              value={returnDate}
              min={today}
              max={maxDate}
              onChange={(e) => setReturnDate(e.target.value)}
              onClick={(e) => e.target.showPicker?.()}
              style={{ colorScheme: "light" }}
            />
          </label>
          <button onClick={handleLoan}>Emprunter ce livre</button>
          {loanMessage && <p>{loanMessage}</p>}
        </div>
      ) : (
        <p>
          <strong>Ce livre est actuellement emprunté.</strong>
        </p>
      )}

      <div className="back-button">
        <button onClick={handleBack}>Retour à la liste des livres</button>
        {userRole === "admin" && (
          <>
            <button onClick={handleEdit}>Modifier le livre</button>
            <button onClick={handleDelete}>Supprimer le livre</button>
          </>
        )}
      </div>
    </div>
  );
};

export default BookDetails;
