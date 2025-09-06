/* Event listeners with specifics:
   - Submit form to create a note (POST /api/notes)
   - Click on delete button (data-id) to delete a note
   - Keyboard shortcut: Ctrl/Cmd+Enter submits the form
   - Import JSON: fetch('/data/notes.json') and render into #imported-list
*/
const $ = (sel) => document.querySelector(sel);
const listEl = $("#notes-list");
const msgEl = $("#msg");
const formEl = $("#note-form");
const importedListEl = $("#imported-list");

function html(strings, ...values) {
  return strings.reduce((acc, s, i) => acc + s + (values[i] ?? ""), "");
}

async function loadNotes() {
  const res = await fetch("/api/notes");
  const data = await res.json();
  renderNotes(data);
}

function renderNotes(arr) {
  listEl.innerHTML = "";
  arr.forEach(n => {
    const li = document.createElement("li");
    li.className = "note";
    li.innerHTML = html`
      <div class="content">
        <h3>${escapeHtml(n.title || "Untitled")}</h3>
        <p>${escapeHtml(n.content || "")}</p>
      </div>
      <div class="actions">
        <button class="delete-btn" data-title="${escapeHtml(n.title)}" aria-label="Delete note">Delete</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

function timeAgo(ts) {
  const s = Math.floor(Date.now()/1000) - Number(ts || 0);
  if (s < 60) return s + "s ago";
  const m = Math.floor(s/60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m/60);
  if (h < 24) return h + "h ago";
  const d = Math.floor(h/24);
  return d + "d ago";
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","": "&quot;","'":"&#039;"
  })[m]);
}

// Submit listener
formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("#title").value.trim();
  const content = $("#content").value.trim();
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content }),
  });
  if (res.ok) {
    $("#title").value = "";
    $("#content").value = "";
    msg("Note added");
    await loadNotes();
  } else {
    const err = await res.json().catch(() => ({}));
    msg(err.error || "Failed", true);
  }
});

// Keyboard shortcut listener
["keydown"].forEach(ev => {
  formEl.addEventListener(ev, (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      $("#submit-btn").click();
    }
  });
});

// Delegated click listener for delete
listEl.addEventListener("click", async (e) => {
  const btn = e.target.closest(".delete-btn");
  if (!btn) return;
  const title = btn.getAttribute("data-title");
  const res = await fetch(`/api/notes?title=${encodeURIComponent(title)}`, { method: "DELETE" });
  if (res.status === 204) {
    msg("Deleted");
    await loadNotes();
  } else {
    msg("Delete failed", true);
  }
});

// Import JSON and render "Imported from JSON" section
async function loadImported() { // remove this for yet another issue
  const res = await fetch("../data/notes.json");
  const items = await res.json();
  importedListEl.innerHTML = "";
  items.forEach(x => {
    const li = document.createElement("li");
    li.className = "note";
    li.innerHTML = html`
      <div class="content">
        <h3>${escapeHtml(x.title)}</h3>
        <p>${escapeHtml(x.content)}</p>
      </div>
    `;
    importedListEl.appendChild(li);
  });
}

function msg(text, isError=false) {
  msgEl.textContent = text;
  msgEl.style.color = isError ? "#fca5a5" : "#a7f3d0";
  clearTimeout(msgEl._t);
  msgEl._t = setTimeout(() => (msgEl.textContent = ""), 2000);
}

window.addEventListener("DOMContentLoaded", async () => {
  await loadNotes();
  await loadImported();
});
