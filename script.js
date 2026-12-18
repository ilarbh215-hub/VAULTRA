
/* =================================
   VAULTRA - DOCUMENT MANAGEMENT
================================= */

const DOC_KEY = "vaultra_documents";
const ACT_KEY = "vaultra_activities";
const DB_NAME = "vaultra_files";

const SERVICES = [
  "Ressources humaines",
  "Comptabilité",
  "Commerce",
  "Juridique",
  "MGX",
  "Gestion de stock",
  "Secrétariat",
  "Archives",
  "Informatique",
  "Investissement"
];

let documents = [];
let activities = [];
let db = null;


/* =================================
   LOAD AND SAVE DATA
================================= */

function loadData() {
  try {
    documents = JSON.parse(localStorage.getItem(DOC_KEY)) || [];
    activities = JSON.parse(localStorage.getItem(ACT_KEY)) || [];
  } catch (error) {
    documents = [];
    activities = [];
  }
}

function saveData() {
  localStorage.setItem(DOC_KEY, JSON.stringify(documents));
  localStorage.setItem(ACT_KEY, JSON.stringify(activities));
}


/* =================================
   DATABASE FOR ATTACHMENTS
================================= */

function initDatabase() {
  return new Promise(function(resolve, reject) {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = function(event) {
      const database = event.target.result;

      if (!database.objectStoreNames.contains("files")) {
        database.createObjectStore("files", { keyPath: "id" });
      }
    };

    request.onsuccess = function(event) {
      db = event.target.result;
      resolve();
    };

    request.onerror = function() {
      reject(request.error);
    };
  });
}

function saveFile(id, file) {
  return new Promise(function(resolve, reject) {
    const transaction = db.transaction("files", "readwrite");
    const store = transaction.objectStore("files");

    store.put({
      id: id,
      name: file.name,
      blob: file
    });

    transaction.oncomplete = function() {
      resolve();
    };

    transaction.onerror = function() {
      reject(transaction.error);
    };
  });
}

function getFile(id) {
  return new Promise(function(resolve, reject) {
    const transaction = db.transaction("files", "readonly");
    const request = transaction.objectStore("files").get(id);

    request.onsuccess = function() {
      resolve(request.result);
    };

    request.onerror = function() {
      reject(request.error);
    };
  });
}

function removeFile(id) {
  return new Promise(function(resolve, reject) {
    if (!db || !id) {
      resolve();
      return;
    }

    const transaction = db.transaction("files", "readwrite");
    transaction.objectStore("files").delete(id);

    transaction.oncomplete = function() {
      resolve();
    };

    transaction.onerror = function() {
      reject(transaction.error);
    };
  });
}


/* =================================
   HELPERS
================================= */

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).substring(2, 9);
}

function safeText(value) {
  return String(value || "").replace(/[&<>"']/g, function(char) {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return map[char];
  });
}

function formatDate(date) {
  if (!date) return "-";

  const parts = date.split("-");
  return parts.length === 3
    ? parts[2] + "/" + parts[1] + "/" + parts[0]
    : date;
}

function validDate(date) {
  const today = new Date().toISOString().slice(0, 10);
  return date >= "2020-01-01" && date <= today;
}

function formatSize(bytes) {
  if (!bytes) return "";

  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";

  return (bytes / 1048576).toFixed(2) + " MB";
}


/* =================================
   ACTIVITIES
================================= */

function addActivity(message) {
  activities.unshift({
    id: createId(),
    message: message,
    date: new Date().toLocaleString("fr-FR")
  });

  activities = activities.slice(0, 100);

  saveData();
  renderActivities();
}


/* =================================
   MODAL
================================= */

function openModal() {
  const modal = document.getElementById("documentModal");
  const form = document.getElementById("documentForm");

  if (!modal) return;

  if (form) form.reset();

  updateFileName();
  modal.classList.add("show");
}

function closeModal() {
  const modal = document.getElementById("documentModal");

  if (modal) {
    modal.classList.remove("show");
  }
}


/* =================================
   FILE INPUT
================================= */

function updateFileName() {
  const input = document.getElementById("docFile");
  const box = document.querySelector(".file-upload");

  if (!input || !box) return;

  let label = box.querySelector(".selected-file");

  if (!label) {
    label = document.createElement("p");
    label.className = "selected-file";
    box.appendChild(label);
  }

  label.textContent = input.files.length
    ? "Fichier sélectionné : " + input.files[0].name
    : "";
}


/* =================================
   ADD DOCUMENT
================================= */

async function saveDoc(event) {
  if (event) event.preventDefault();

  const number = document.getElementById("docNumber").value.trim();
  const title = document.getElementById("docTitle").value.trim();
  const date = document.getElementById("docDate").value;
  const service = document.getElementById("docService").value;
  const input = document.getElementById("docFile");
  const file = input.files[0];

  if (!number || !title || !date || !service) {
    alert("Veuillez remplir tous les champs obligatoires.");
    return;
  }

  if (!validDate(date)) {
    alert("La date doit être comprise entre 2020 et aujourd'hui.");
    return;
  }

  if (SERVICES.indexOf(service) === -1) {
    alert("Service invalide.");
    return;
  }

  const duplicate = documents.some(function(doc) {
    return doc.number.toLowerCase() === number.toLowerCase();
  });

  if (duplicate) {
    alert("Ce numéro de dossier existe déjà.");
    return;
  }

  if (file) {
    const extension = file.name.split(".").pop().toLowerCase();
    const allowed = ["pdf", "doc", "docx", "xls", "xlsx", "jpg", "jpeg", "png"];

    if (allowed.indexOf(extension) === -1) {
      alert("Format de fichier non autorisé.");
      return;
    }

    if (!db) {
      alert("La base de données des fichiers n'est pas disponible. Rechargez la page.");
      return;
    }
  }

  const newDoc = {
    id: createId(),
    number: number,
    title: title,
    date: date,
    service: service,
    fileId: "",
    fileName: "",
    fileSize: 0
  };

  try {
    if (file) {
      newDoc.fileId = createId();

      await saveFile(newDoc.fileId, file);

      newDoc.fileName = file.name;
      newDoc.fileSize = file.size;
    }

    documents.unshift(newDoc);
    saveData();

    addActivity("Ajout du dossier " + number + " - " + title + " (" + service + ")");

    render();
    closeModal();

    alert("Dossier enregistré avec succès.");

  } catch (error) {
    console.error(error);
    alert("Erreur lors de l'enregistrement du dossier.");
  }
}


/* =================================
   SEARCH
================================= */

function searchDocuments() {
  const search = document.getElementById("search");
  const date = document.getElementById("dateSearch");
  const service = document.getElementById("serviceFilter");

  const query = search ? search.value.toLowerCase().trim() : "";
  const selectedDate = date ? date.value : "";
  const selectedService = service ? service.value : "";

  return documents.filter(function(doc) {
    const text = (
      doc.number + " " +
      doc.title + " " +
      doc.service
    ).toLowerCase();

    return text.indexOf(query) !== -1 &&
      (!selectedDate || doc.date === selectedDate) &&
      (!selectedService || doc.service === selectedService);
  });
}

function searchDocs() {
  renderDocuments(searchDocuments());
}


/* =================================
   DELETE DOCUMENT
================================= */

async function deleteDocument(id) {
  const doc = documents.find(function(item) {
    return item.id === id;
  });

  if (!doc) return;

  if (!confirm("Voulez-vous supprimer ce dossier ?")) return;

  try {
    if (doc.fileId) {
      await removeFile(doc.fileId);
    }

    documents = documents.filter(function(item) {
      return item.id !== id;
    });

    saveData();
    addActivity("Suppression du dossier " + doc.number);

    render();

  } catch (error) {
    alert("Impossible de supprimer le dossier.");
  }
}


/* =================================
   DOWNLOAD ATTACHMENT
================================= */

async function openDocumentFile(id) {
  try {
    const result = await getFile(id);

    if (!result || !result.blob) {
      alert("Fichier introuvable sur cet appareil.");
      return;
    }

    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = result.name;
    link.click();

    setTimeout(function() {
      URL.revokeObjectURL(url);
    }, 30000);

  } catch (error) {
    alert("Impossible d'ouvrir le fichier.");
  }
}


/* =================================
   STATISTICS
================================= */

function renderStatistics() {
  const total = document.getElementById("total");
  const yearTotal = document.getElementById("yearTotal");
  const serviceTotal = document.getElementById("serviceTotal");

  const year = new Date().getFullYear();

  if (total) total.textContent = documents.length;

  if (yearTotal) {
    yearTotal.textContent = documents.filter(function(doc) {
      return doc.date.substring(0, 4) === String(year);
    }).length;
  }

  if (serviceTotal) {
    serviceTotal.textContent = SERVICES.length;
  }
}


/* =================================
   DOCUMENT TABLE
================================= */

function renderDocuments(list) {
  const tbody = document.getElementById("results");

  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="empty-state">Aucun dossier trouvé.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(function(doc) {
    let fileContent = '<span>Aucun fichier</span>';

    if (doc.fileId) {
      fileContent =
        '<button type="button" onclick="openDocumentFile(\'' +
        safeText(doc.fileId) +
        '\')">Télécharger : ' +
        safeText(doc.fileName) +
        '</button><small>' + formatSize(doc.fileSize) + '</small>';
    }

    return `
      <tr>
        <td>${safeText(doc.number)}</td>
        <td>${safeText(doc.title)}</td>
        <td>${formatDate(doc.date)}</td>
        <td><span class="service-badge">${safeText(doc.service)}</span></td>
        <td>${fileContent}</td>
        <td>
          <button type="button" class="delete-button"
            onclick="deleteDocument('${safeText(doc.id)}')">
            Supprimer
          </button>
        </td>
      </tr>
    `;
  }).join("");
}


/* =================================
   ACTIVITY HISTORY
================================= */

function renderActivities() {
  const container = document.getElementById("activityList");

  if (!container) return;

  if (!activities.length) {
    container.innerHTML = '<p class="empty-state">Aucune activité enregistrée.</p>';
    return;
  }

  container.innerHTML = activities.map(function(item) {
    return `
      <div class="activity-item">
        <div class="activity-indicator"></div>
        <div class="activity-details">
          <p>${safeText(item.message)}</p>
          <span>${safeText(item.date)}</span>
        </div>
      </div>
    `;
  }).join("");
}


/* =================================
   REFRESH
================================= */

function render() {
  renderStatistics();
  renderDocuments(searchDocuments());
  renderActivities();
}


/* =================================
   START VAULTRA
================================= */

document.addEventListener("DOMContentLoaded", async function() {
  loadData();

  try {
    await initDatabase();
  } catch (error) {
    console.error("Database error:", error);
  }

  const fileInput = document.getElementById("docFile");

  if (fileInput) {
    fileInput.addEventListener("change", updateFileName);
  }

  const modal = document.getElementById("documentModal");

  if (modal) {
    modal.addEventListener("click", function(event) {
      if (event.target === modal) closeModal();
    });
  }

  document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") closeModal();
  });

  render();
});


/* =================================
   GLOBAL FUNCTIONS
================================= */

window.openModal = openModal;
window.closeModal = closeModal;
window.saveDoc = saveDoc;
window.searchDocs = searchDocs;
window.deleteDocument = deleteDocument;
window.openDocumentFile = openDocumentFile;
