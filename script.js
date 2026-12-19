
/* =================================
   VAULTRA - DOCUMENT MANAGEMENT
================================= */

const DOC_KEY = "vaultra_documents";
const ACT_KEY = "vaultra_activities";
const COUNTER_KEY = "vaultra_document_counter";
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

    if (!Array.isArray(documents)) documents = [];
    if (!Array.isArray(activities)) activities = [];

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
   AUTOMATIC DOCUMENT NUMBER
================================= */

function getNextDocumentNumber() {
  const savedCounter =
    parseInt(localStorage.getItem(COUNTER_KEY), 10) || 0;

  const existingMax = documents.reduce(function(max, doc) {
    const match = String(doc.number || "").match(/(\d+)$/);

    if (!match) return max;

    return Math.max(max, parseInt(match[1], 10));
  }, 0);

  return Math.max(savedCounter, existingMax) + 1;
}

function updateNextDocumentNumber() {
  const field = document.getElementById("docNumber");

  if (!field) return;

  field.value = String(getNextDocumentNumber()).padStart(3, "0");
}


/* =================================
   DATABASE FOR ATTACHMENTS
================================= */

function initDatabase() {
  return new Promise(function(resolve, reject) {

    if (!window.indexedDB) {
      reject(new Error("IndexedDB non disponible"));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = function(event) {
      const database = event.target.result;

      if (!database.objectStoreNames.contains("files")) {
        database.createObjectStore("files", {
          keyPath: "id"
        });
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

    if (!db) {
      reject(new Error("Database unavailable"));
      return;
    }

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

    if (!db) {
      reject(new Error("Database unavailable"));
      return;
    }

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
  if (!date) return false;

  const now = new Date();

  const today =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");

  return date >= "2020-01-01" && date <= today;
}

function formatSize(bytes) {
  if (!bytes) return "";

  if (bytes < 1024) return bytes + " B";

  if (bytes < 1048576) {
    return (bytes / 1024).toFixed(1) + " KB";
  }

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

  label.textContent = input.files && input.files.length
    ? "Fichier sélectionné : " + input.files[0].name
    : "";
}


/* =================================
   ADD DOCUMENT
================================= */

async function saveDoc(event) {
  if (event) event.preventDefault();

  const numberField = document.getElementById("docNumber");
  const titleField = document.getElementById("docTitle");
  const dateField = document.getElementById("docDate");
  const serviceField = document.getElementById("docService");
  const input = document.getElementById("docFile");

  if (!numberField || !titleField || !dateField || !serviceField) {
    alert("Erreur : un ou plusieurs champs sont introuvables.");
    return;
  }

  const title = titleField.value.trim();
  const date = dateField.value;
  const service = serviceField.value;

  const missing = [];

  if (!numberField.value.trim()) {
    missing.push("Numéro du dossier");
  }

  if (!title) {
    missing.push("Nom du dossier");
  }

  if (!date) {
    missing.push("Date du dossier");
  }

  if (!service) {
    missing.push("Service concerné");
  }

  if (missing.length > 0) {
    alert("Champ(s) manquant(s) : " + missing.join(", "));
    return;
  }

  if (!validDate(date)) {
    alert("La date doit être comprise entre 2020 et aujourd'hui.");
    dateField.focus();
    return;
  }

  if (SERVICES.indexOf(service) === -1) {
    alert("Service invalide : " + service);
    serviceField.focus();
    return;
  }

  const file = input && input.files && input.files.length
    ? input.files[0]
    : null;

  if (file) {
    const extension = file.name.split(".").pop().toLowerCase();

    const allowed = [
      "pdf", "doc", "docx", "xls",
      "xlsx", "jpg", "jpeg", "png"
    ];

    if (allowed.indexOf(extension) === -1) {
      alert("Format de fichier non autorisé.");
      return;
    }

    if (!db) {
      alert("La base de données des fichiers n'est pas disponible. Rechargez la page.");
      return;
    }
  }

  const nextNumber = getNextDocumentNumber();
  const number = String(nextNumber).padStart(3, "0");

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

    localStorage.setItem(COUNTER_KEY, String(nextNumber));

    saveData();

    addActivity(
      "Ajout du dossier " + number +
      " - " + title + " (" + service + ")"
    );

    alert("Dossier " + number + " enregistré avec succès.");

    window.location.href = "index.html#documents";

  } catch (error) {
    console.error("VAULTRA save error:", error);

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
    console.error(error);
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
    console.error(error);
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

  if (total) {
    total.textContent = documents.length;
  }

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
    container.innerHTML =
      '<p class="empty-state">Aucune activité enregistrée.</p>';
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
    updateFileName();
  }

  const dateField = document.getElementById("docDate");

  if (dateField) {
    const now = new Date();

    const today =
      now.getFullYear() + "-" +
      String(now.getMonth() + 1).padStart(2, "0") + "-" +
      String(now.getDate()).padStart(2, "0");

    dateField.max = today;
  }

  updateNextDocumentNumber();
  render();
});


/* =================================
   GLOBAL FUNCTIONS
================================= */

window.saveDoc = saveDoc;
window.searchDocs = searchDocs;
window.deleteDocument = deleteDocument;
window.openDocumentFile = openDocumentFile;
window.updateFileName = updateFileName;
