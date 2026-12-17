
/* =================================
   VAULTRA - Smart Archive System
================================= */

const VAULTRA = {
  documents: JSON.parse(localStorage.getItem("vaultra_documents")) || [],
  activities: JSON.parse(localStorage.getItem("vaultra_activities")) || [],

  save() {
    localStorage.setItem(
      "vaultra_documents",
      JSON.stringify(this.documents)
    );

    localStorage.setItem(
      "vaultra_activities",
      JSON.stringify(this.activities)
    );
  },

  addActivity(message) {
    this.activities.unshift({
      message,
      date: new Date().toLocaleString("ar-DZ")
    });

    this.activities = this.activities.slice(0, 10);
    this.save();
    this.renderActivities();
  },

  addDocument(data) {
    const title = data.title.trim();
    const number = data.number.trim();
    const date = data.date;

    if (!title || !number || !date) {
      throw new Error("يرجى إدخال جميع بيانات الوثيقة");
    }

    if (date < "2020-01-01") {
      throw new Error("التاريخ يجب أن يكون من 2020 فما بعد");
    }

    const duplicate = this.documents.some(
      doc => doc.number.toLowerCase() === number.toLowerCase()
    );

    if (duplicate) {
      throw new Error("رقم الوثيقة موجود مسبقاً");
    }

    const document = {
      id: crypto.randomUUID(),
      title,
      number,
      date,
      createdAt: new Date().toISOString()
    };

    this.documents.push(document);
    this.save();
    this.addActivity("تمت إضافة الوثيقة: " + title);

    this.render();
    return document;
  },

  deleteDocument(id) {
    const document = this.documents.find(doc => doc.id === id);

    if (!document) return;

    this.documents = this.documents.filter(doc => doc.id !== id);
    this.save();

    this.addActivity("تم حذف الوثيقة: " + document.title);
    this.render();
  },

  searchDocuments({ query = "", date = "" } = {}) {
    query = query.trim().toLowerCase();

    return this.documents.filter(doc => {
      const matchesQuery =
        doc.title.toLowerCase().includes(query) ||
        doc.number.toLowerCase().includes(query);

      const matchesDate = !date || doc.date === date;

      return matchesQuery && matchesDate;
    });
  },

  getStatistics() {
    return {
      totalDocuments: this.documents.length,
      yearDocuments: this.documents.filter(
        doc => doc.date.startsWith("2026")
      ).length
    };
  },

  renderDocuments(list = this.documents) {
    const results = document.getElementById("results");
    if (!results) return;

    if (list.length === 0) {
      results.innerHTML = `
        <tr>
          <td colspan="4" class="empty">
            لا توجد وثائق مطابقة
          </td>
        </tr>
      `;
      return;
    }

    results.innerHTML = list.map(doc => `
      <tr>
        <td>${this.escapeHTML(doc.number)}</td>
        <td>${this.escapeHTML(doc.title)}</td>
        <td>${this.escapeHTML(doc.date)}</td>
        <td>
          <button class="delete-btn"
            onclick="VAULTRA.deleteDocument('${doc.id}')">
            حذف
          </button>
        </td>
      </tr>
    `).join("");
  },

  renderStatistics() {
    const stats = this.getStatistics();

    const total = document.getElementById("total");
    const yearTotal = document.getElementById("yearTotal");

    if (total) total.textContent = stats.totalDocuments;
    if (yearTotal) yearTotal.textContent = stats.yearDocuments;
  },

  renderActivities() {
    const list = document.getElementById("activityList");
    if (!list) return;

    if (this.activities.length === 0) {
      list.innerHTML = '<p class="empty">لا توجد نشاطات بعد.</p>';
      return;
    }

    list.innerHTML = this.activities.map(activity => `
      <div class="activity-item">
        <p>${this.escapeHTML(activity.message)}</p>
        <small>${this.escapeHTML(activity.date)}</small>
      </div>
    `).join("");
  },

  render() {
    this.renderDocuments();
    this.renderStatistics();
    this.renderActivities();
  },

  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }
};

/* Modal */

function openModal() {
  document.getElementById("documentModal").classList.add("show");
}

function closeModal() {
  document.getElementById("documentModal").classList.remove("show");
}

/* Save document */

function saveDoc() {
  const title = document.getElementById("docTitle").value;
  const number = document.getElementById("docNumber").value;
  const date = document.getElementById("docDate").value;

  try {
    VAULTRA.addDocument({ title, number, date });

    document.getElementById("docTitle").value = "";
    document.getElementById("docNumber").value = "";
    document.getElementById("docDate").value = "";

    closeModal();
    alert("تم حفظ الوثيقة بنجاح");
  } catch (error) {
    alert(error.message);
  }
}

/* Search */

function searchDocs() {
  const query = document.getElementById("search").value;
  const date = document.getElementById("dateSearch").value;

  const results = VAULTRA.searchDocuments({ query, date });
  VAULTRA.renderDocuments(results);
}

/* Start system */

document.addEventListener("DOMContentLoaded", () => {
  VAULTRA.render();
});

window.VAULTRA = VAULTRA;
window.openModal = openModal;
window.closeModal = closeModal;
window.saveDoc = saveDoc;
window.searchDocs = searchDocs;
