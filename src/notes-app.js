import Swal from "sweetalert2";
import { gsap } from "gsap";

const NOTES_API_URL = "https://notes-api.dicoding.dev/v2";

class NotesApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.notesData = [];
    this.archivedNotes = [];
    this.isLoading = false;
    this.formError = "";
  }

  async connectedCallback() {
    this.render(); // initial skeleton
    await this.loadAllNotes();
  }

  async loadAllNotes() {
    this.isLoading = true;
    this.render();

    try {
      await Promise.all([this.fetchNotes(), this.fetchArchivedNotes()]);
    } catch (e) {
      // error already handled in fetch* methods
    } finally {
      this.isLoading = false;
      this.render();
      this.animateNotesIn();
    }
  }

  async fetchNotes() {
    try {
      const response = await fetch(`${NOTES_API_URL}/notes`);
      if (!response.ok) throw new Error("Fetch notes failed");
      const result = await response.json();
      this.notesData = result.data || [];
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Failed to fetch active notes!",
      });
      this.notesData = [];
    }
  }

  async fetchArchivedNotes() {
    try {
      const response = await fetch(`${NOTES_API_URL}/notes/archived`);
      if (!response.ok) throw new Error("Fetch archived notes failed");
      const result = await response.json();
      this.archivedNotes = result.data || [];
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Failed to fetch archived notes!",
      });
      this.archivedNotes = [];
    }
  }

  validateForm(title, body) {
    if (!title.trim() || !body.trim()) {
      return "Title dan body wajib diisi.";
    }
    if (title.trim().length < 3) {
      return "Title minimal 3 karakter.";
    }
    if (body.trim().length < 5) {
      return "Body minimal 5 karakter.";
    }
    return "";
  }

  async addNote(event) {
    event.preventDefault();

    const titleEl = this.shadowRoot.querySelector("#title");
    const bodyEl = this.shadowRoot.querySelector("#body");
    const title = titleEl.value;
    const body = bodyEl.value;

    // custom validation UI
    this.formError = this.validateForm(title, body);
    if (this.formError) {
      this.render();
      return;
    }

    this.isLoading = true;
    this.render();

    try {
      const response = await fetch(`${NOTES_API_URL}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });

      if (!response.ok) throw new Error("Add note failed");

      const result = await response.json();
      this.notesData.unshift(result.data);

      Swal.fire({
        icon: "success",
        title: "Success",
        text: "Note added successfully",
      });

      // reset form
      titleEl.value = "";
      bodyEl.value = "";
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Something went wrong!",
      });
    } finally {
      this.isLoading = false;
      this.render();
      this.animateNotesIn();
    }
  }

  animateNotesIn() {
    const items = this.shadowRoot.querySelectorAll(".container note-item");
    if (!items.length) return;

    gsap.from(items, {
      opacity: 0,
      y: 20,
      duration: 0.4,
      stagger: 0.05,
    });
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .title {
          padding: 10px;
          display: flex;
          justify-content: center;
          margin-top: 10px;
          margin-bottom: 10px;
          font-size: 24px;
          background: rgb(49, 140, 244);
          color: white;
          border-radius: 5px;
        }

        form {
          display: flex;
          flex-direction: column;
          margin-bottom: 20px;
          padding: 0 10px;
        }

        input, textarea {
          background: #E8F9FF;
          margin: 5px 0;
          padding: 8px;
          border-radius: 5px;
          border: 1px solid #ddd;
          font-size: 14px;
        }

        .error {
          color: #b00020;
          background: #ffe7ea;
          padding: 8px;
          border-radius: 6px;
          margin-top: 6px;
          font-size: 13px;
        }

        .actions {
          display: flex;
          gap: 8px;
        }

        button {
          padding: 10px;
          background: #C5BAFF;
          color: white;
          border: none;
          cursor: pointer;
          border-radius: 5px;
          margin-top: 10px;
          font-size: 14px;
        }

        button.secondary {
          background: #7aa7ff;
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .container, .archived-container {
          background: #C4D9FF;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 10px;
          padding: 20px;
          min-height: 100px;
        }
      </style>

      <h2 class="title">Add New Note</h2>
      <form id="noteForm">
        <input type="text" id="title" placeholder="Title" />
        <textarea id="body" placeholder="Note body"></textarea>

        <div class="actions">
          <button type="submit" ${
            this.isLoading ? "disabled" : ""
          }>Add Note</button>
          <button id="fetch-archived" type="button" class="secondary" ${
            this.isLoading ? "disabled" : ""
          }>
            Refresh Archived
          </button>
        </div>

        ${this.formError ? `<div class="error">${this.formError}</div>` : ""}
      </form>

      ${this.isLoading ? "<loading-indicator></loading-indicator>" : ""}

      <div class="container">
        ${this.notesData
          .map(
            (note) =>
              `<note-item id="${note.id}" title="${note.title}" body="${note.body}"></note-item>`
          )
          .join("")}
      </div>

      <h2 class="title">Archived Notes</h2>
      <div class="archived-container">
        ${this.archivedNotes
          .map(
            (note) =>
              `<note-item id="${note.id}" title="${note.title}" body="${note.body}"></note-item>`
          )
          .join("")}
      </div>
    `;

    // bind form
    this.shadowRoot
      .querySelector("#noteForm")
      .addEventListener("submit", this.addNote.bind(this));

    // refresh archived manually
    this.shadowRoot
      .querySelector("#fetch-archived")
      .addEventListener("click", async () => {
        await this.loadAllNotes();
      });

    this.addEventListener("noteUpdated", async () => {
      await this.loadAllNotes();
    });
  }
}

customElements.define("notes-app", NotesApp);

// root render
document.body.innerHTML = `<app-bar></app-bar><notes-app></notes-app>`;
