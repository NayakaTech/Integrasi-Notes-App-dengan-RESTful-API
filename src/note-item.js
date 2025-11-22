import Swal from "sweetalert2";
import { gsap } from "gsap";

const NOTES_API_URL = "https://notes-api.dicoding.dev/v2";

class NoteItem extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
    this.bindEvents();
  }

  render() {
    const title = this.getAttribute("title") || "";
    const body = this.getAttribute("body") || "";

    this.shadowRoot.innerHTML = `
      <style>
        .note {
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 16px;
          margin: 8px;
          background-color: #fff;
          box-shadow: 2px 2px 10px rgba(0, 0, 0, 0.1);
          position: relative;
        }
        h3 {
          margin: 0;
          font-size: 18px;
        }
        p {
          margin: 8px 0;
          font-size: 14px;
        }
        .actions {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        button {
          padding: 6px 10px;
          color: white;
          border: none;
          cursor: pointer;
          border-radius: 4px;
          font-size: 14px;
        }
        button.delete-btn {
          background: #e74c3c;
        }
        button.archive-btn {
          background: #4CAF50;
        }
        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .loading {
          margin-top: 8px;
        }
      </style>

      <div class="note">
        <h3>${title}</h3>
        <p>${body}</p>

        <div class="actions">
          <button class="delete-btn">Delete</button>
          <button class="archive-btn">Archive</button>
        </div>

        <div class="loading"></div>
      </div>
    `;
  }

  bindEvents() {
    const deleteBtn = this.shadowRoot.querySelector(".delete-btn");
    const archiveBtn = this.shadowRoot.querySelector(".archive-btn");

    deleteBtn.addEventListener("click", () => this.handleDelete());
    archiveBtn.addEventListener("click", () => this.handleArchive());
  }

  setLoading(isLoading) {
    const loadingContainer = this.shadowRoot.querySelector(".loading");
    const deleteBtn = this.shadowRoot.querySelector(".delete-btn");
    const archiveBtn = this.shadowRoot.querySelector(".archive-btn");

    deleteBtn.disabled = isLoading;
    archiveBtn.disabled = isLoading;

    loadingContainer.innerHTML = isLoading
      ? "<loading-indicator></loading-indicator>"
      : "";
  }

  async handleDelete() {
    const id = this.getAttribute("id");
    if (!id) return;

    this.setLoading(true);

    try {
      const res = await fetch(`${NOTES_API_URL}/notes/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Delete failed");

      gsap.to(this.shadowRoot.querySelector(".note"), {
        opacity: 0,
        y: -20,
        duration: 0.3,
        onComplete: () => this.remove(),
      });

      Swal.fire({
        icon: "success",
        title: "Success",
        text: "Note deleted successfully",
      });

      this.dispatchEvent(
        new CustomEvent("noteUpdated", {
          bubbles: true,
          composed: true,
          detail: { id },
        })
      );
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Something went wrong!",
      });
      this.setLoading(false);
    }
  }

  async handleArchive() {
    const id = this.getAttribute("id");
    if (!id) return;

    this.setLoading(true);

    try {
      const res = await fetch(`${NOTES_API_URL}/notes/${id}/archive`, {
        method: "POST",
      });

      if (!res.ok) throw new Error("Archive failed");

      gsap.to(this.shadowRoot.querySelector(".note"), {
        opacity: 0,
        y: 20,
        duration: 0.3,
        onComplete: () => this.remove(),
      });

      Swal.fire({
        icon: "success",
        title: "Success",
        text: "Note archived successfully",
      });

      this.dispatchEvent(
        new CustomEvent("noteUpdated", {
          bubbles: true,
          composed: true,
          detail: { id },
        })
      );
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Something went wrong!",
      });
      this.setLoading(false);
    }
  }
}

customElements.define("note-item", NoteItem);
