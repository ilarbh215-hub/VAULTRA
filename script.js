
/* VAULTRA - Archive Management */

const VAULTRA = {
  documents: [],

  addDocument(document) {
    const { title, number, date } = document;

    if (!title || !number || !date) {
      throw new Error("يرجى إدخال جميع بيانات الوثيقة");
    }

    if (date < "2020-01-01") {
      throw new Error("التاريخ يجب أن يكون من 2020 فما بعد");
    }

    this.documents.push({
      id: crypto.randomUUID(),
      title: title.trim(),
      number: number.trim(),
      date,
      createdAt: new Date().toISOString()
    });

    return this.documents;
  },

  searchDocuments({ query = "", date = "" } = {}) {
    return this.documents.filter(doc => {
      const matchesQuery =
        doc.title.toLowerCase().includes(query.toLowerCase()) ||
        doc.number.toLowerCase().includes(query.toLowerCase());

      const matchesDate = !date || doc.date === date;

      return matchesQuery && matchesDate;
    });
  },

  getStatistics() {
    return {
      totalDocuments: this.documents.length
    };
  }
};

window.VAULTRA = VAULTRA;
