// Import Firebase functions from the web 
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-app.js";
import {
  getFirestore, collection, addDoc,
  getDocs, getDoc, updateDoc, deleteDoc,
  doc, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.11.1/firebase-firestore.js";

//Firebase Configuration 
const firebaseConfig = {
  apiKey: "AIzaSyDgH_UssVyMiv5MKtr2FwlrxKjIKpm3v2w",
  authDomain: "movies-review-app-79634.firebaseapp.com",
  projectId: "movies-review-app-79634",
  storageBucket: "movies-review-app-79634.firebasestorage.app",
  messagingSenderId: "1045492889038",
  appId: "1:1045492889038:web:7268ca8eed2d1f8dca279f"
};

// Initialize Firebase 
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const COLLECTION = "movies";

// Add a new movie review 
window.addReview = async function () {
  const movieName = document.getElementById("movieName").value.trim();
  const ratingRaw = document.getElementById("rating").value.trim();
  const director = document.getElementById("director").value.trim();
  const releaseDate = document.getElementById("releaseDate").value;
  const editDocId = document.getElementById("editDocId").value;

  // Stop if any field is empty
  if (!movieName || !ratingRaw || !director || !releaseDate) {
    alert("⚠️ Please fill in all fields.");
    return;
  }

  if (editDocId) {
    await updateReview(editDocId, movieName, ratingRaw, director, releaseDate);
    return;
  }

  // Show a "Yes/No" confirmation popup before adding
  const confirmed = await showConfirm(movieName);
  if (!confirmed) return;

  const newReview = {
    movieName,
    rating: parseInt(ratingRaw, 10),
    director,
    releaseDate
  };

  try {
    // Save to Firestore
    await addDoc(collection(db, COLLECTION), newReview);
    alert(`✅ "${movieName}" added!`);
    clearFields();  // Clear the form
    loadReviews();  // Refresh the list
  } catch (error) {
    console.error("Error:", error);
  }
};

//Load and display all reviews
window.loadReviews = async function () {
  const tbody = document.getElementById("reviewsBody");
  const sortField = document.getElementById("sortField").value;
  const sortDirection = document.getElementById("sortDirection").value;

  tbody.innerHTML = "";

  try {
    // Create a query with sorting
    const q = query(collection(db, COLLECTION), orderBy(sortField, sortDirection));
    const snapshot = await getDocs(q);

    //create table rows
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const id = docSnap.id;
      const stars = buildStars(data.rating);

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHtml(data.movieName)}</td>
        <td><span class="rating-pill">${stars} ${data.rating}/5</span></td>
        <td>${escapeHtml(data.director)}</td>
        <td>${escapeHtml(data.releaseDate)}</td>
        <td>
          <button class="btn-edit" onclick="editReview('${id}')">✏️ Edit</button>
          <button class="btn-delete" onclick="deleteReview('${id}', '${escapeHtml(data.movieName)}')">🗑️ Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
    document.getElementById("statusMsg").style.display = "none";
  } catch (error) {
    console.error("Error loading reviews:", error);
  }
};
window.editReview = async function (docId) {
  try {
    const docRef = doc(db, COLLECTION, docId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Put data back into input fields
      document.getElementById("movieName").value = data.movieName;
      document.getElementById("rating").value = data.rating;
      document.getElementById("director").value = data.director;
      document.getElementById("releaseDate").value = data.releaseDate;
      document.getElementById("editDocId").value = docId;

      // Update button text
      document.getElementById("submitBtn").innerHTML = "<span>Update Review</span>";
      document.getElementById("formTitle").textContent = "✏️ Edit Review";
      document.querySelector(".form-card").scrollIntoView({ behavior: "smooth" });
    }
  } catch (error) {
    console.error("Error loading review:", error);
  }
};

// Push the changes to the database
async function updateReview(docId, movieName, rating, director, releaseDate) {
  try {
    const docRef = doc(db, COLLECTION, docId);
    await updateDoc(docRef, {
      movieName,
      rating: parseInt(rating, 10),
      director,
      releaseDate
    });
    alert("✅ Updated!");
    clearFields();
    loadReviews();
  } catch (error) {
    console.error("Error:", error);
  }
}

//Remove a review 
window.deleteReview = async function (docId, movieName) {
  if (!confirm(`Delete "${movieName}"?`)) return;

  try {
    await deleteDoc(doc(db, COLLECTION, docId));
    loadReviews();
  } catch (error) {
    console.error("Error deleting:", error);
  }
};

// Reset the form to blank
window.clearFields = function () {
  document.getElementById("movieName").value = "";
  document.getElementById("rating").value = "";
  document.getElementById("director").value = "";
  document.getElementById("releaseDate").value = "";
  document.getElementById("editDocId").value = "";
  document.getElementById("submitBtn").innerHTML = "<span>Add Review</span>";
  document.getElementById("formTitle").textContent = "➕ Add New Review";
};

// Show our custom confirmation popup
function showConfirm(movieName) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirmModal");
    const movieSpan = document.getElementById("confirmMovieName");
    movieSpan.textContent = movieName;
    modal.style.display = "flex";

    const handleYes = () => { cleanup(); resolve(true); };
    const handleNo = () => { cleanup(); resolve(false); };
    const cleanup = () => {
      modal.style.display = "none";
      document.getElementById("confirmYesBtn").removeEventListener("click", handleYes);
      document.getElementById("confirmNoBtn").removeEventListener("click", handleNo);
    };
    document.getElementById("confirmYesBtn").addEventListener("click", handleYes);
    document.getElementById("confirmNoBtn").addEventListener("click", handleNo);
  });
}

// Create the star rating string
function buildStars(n) {
  return "★".repeat(Math.max(0, Math.min(n, 5))) + "☆".repeat(5 - Math.max(0, Math.min(n, 5)));
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#039;" }[m]));
}

loadReviews();
