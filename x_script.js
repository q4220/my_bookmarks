let bookmarks = [];
let currentFilter = null;
let searchQuery = "";
let editingIndex = null;

function toggleCategories() {
  document.getElementById("categories").classList.toggle("active");
}

async function loadBookmarks() {
  try {
    const response = await fetch("/x_bookmarks.json");
    bookmarks = await response.json();
    render();
    setupSearch();
  } catch (error) {
    showError("Failed to load bookmarks: " + error.message);
  }
}

function setupSearch() {
  document.getElementById("search").addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase();
    render();
  });
}

function render() {
  renderCategories();
  renderBookmarks();
}

function renderCategories() {
  const filtered = getFilteredBookmarks();
  const categories = [...new Set(filtered.map((b) => b.category).filter((c) => c))].sort();
  const container = document.getElementById("categories");

  const hasUncategorized = filtered.some((b) => !b.category);
  const allCategories = hasUncategorized ? ["uncategorized", ...categories] : categories;

  container.innerHTML = allCategories
    .map(
      (cat) => `
        <button class="category-btn ${currentFilter === cat ? "active" : ""}" data-category="${escapeHtml(cat)}">
            ${escapeHtml(cat)}
        </button>
    `,
    )
    .join("");

  document.querySelectorAll(".category-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      filterCategory(btn.dataset.category);
    });
  });
}

function filterCategory(category) {
  currentFilter = currentFilter === category ? null : category;
  render();
}

function getFilteredBookmarks() {
  let filtered = bookmarks;

  if (searchQuery) {
    filtered = filtered.filter((b) => b.text.toLowerCase().includes(searchQuery) || (b.category && b.category.toLowerCase().includes(searchQuery)) || (b.authorName && b.authorName.toLowerCase().includes(searchQuery)) || (b.authorHandle && b.authorHandle.toLowerCase().includes(searchQuery)));
  }

  if (currentFilter) {
    if (currentFilter === "uncategorized") {
      filtered = filtered.filter((b) => !b.category);
    } else {
      filtered = filtered.filter((b) => b.category === currentFilter);
    }
  }

  return filtered;
}

function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (_) {
    return false;
  }
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function renderBookmarks() {
  const filtered = getFilteredBookmarks();
  const container = document.getElementById("bookmarks");
  const empty = document.getElementById("empty");

  if (filtered.length === 0) {
    container.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  container.innerHTML = filtered
    .map((bookmark) => {
      const actualIdx = bookmarks.indexOf(bookmark);
      const tweetHref = isValidUrl(bookmark.tweetUrl) ? bookmark.tweetUrl : "#";
      const nitterHref = isValidUrl(bookmark.nitterUrl) ? bookmark.nitterUrl : "#";
      const safeText = escapeHtml(bookmark.text);
      const safeCategory = bookmark.category ? escapeHtml(bookmark.category) : "uncategorized";
      const safeAuthorName = escapeHtml(bookmark.authorName || "");
      const safeAuthorHandle = escapeHtml(bookmark.authorHandle || "");
      const safeDate = escapeHtml(bookmark.date || "");

      return `
            <div class="bookmark">
                <div class="bookmark-content">
                    <div class="bookmark-meta">
                        <span class="bookmark-author">${safeAuthorName} ${safeAuthorHandle}</span>
                        <span class="bookmark-date">${safeDate}</span>
                    </div>
                    <div class="bookmark-text">${safeText}</div>
                    <div class="bookmark-category">${safeCategory}</div>
                    <div class="bookmark-links">
                        <a href="${tweetHref}" target="_blank" class="bookmark-link">x</a>
                        <a href="${nitterHref}" target="_blank" class="bookmark-link">nitter</a>
                    </div>
                </div>
                <div class="bookmark-controls">
                    <button class="btn btn-category" data-idx="${actualIdx}">category</button>
                    <button class="btn btn-delete" data-idx="${actualIdx}">delete</button>
                </div>
            </div>
        `;
    })
    .join("");

  container.querySelectorAll(".btn-category").forEach((btn) => {
    btn.addEventListener("click", () => openCategoryModal(btn.dataset.idx));
  });
  container.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => deleteBookmark(btn.dataset.idx));
  });
}

function openCategoryModal(idx) {
  idx = parseInt(idx, 10);
  if (isNaN(idx) || idx < 0 || idx >= bookmarks.length) return;
  editingIndex = idx;
  document.getElementById("newCategory").value = bookmarks[idx].category || "";
  document.getElementById("modal").classList.add("active");
}

function closeModal() {
  document.getElementById("modal").classList.remove("active");
  editingIndex = null;
}

async function saveCategory() {
  const newCategory = document.getElementById("newCategory").value.trim();
  if (!newCategory) {
    showError("category cannot be empty");
    return;
  }

  bookmarks[editingIndex].category = newCategory;
  await saveBookmarks();
  closeModal();
}

async function deleteBookmark(idx) {
  idx = parseInt(idx, 10);
  if (isNaN(idx) || idx < 0 || idx >= bookmarks.length) return;

  if (!confirm("Delete this bookmark?")) return;

  bookmarks.splice(idx, 1);
  await saveBookmarks();
}

async function saveBookmarks() {
  try {
    const response = await fetch("/save_x_bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bookmarks),
    });
    if (!response.ok) throw new Error("failed to save");
    render();
  } catch (error) {
    showError("Failed to save: " + error.message);
  }
}

function showError(msg) {
  const errorEl = document.getElementById("error");
  errorEl.textContent = msg;
  errorEl.style.display = "block";
  setTimeout(() => {
    errorEl.style.display = "none";
  }, 5000);
}

loadBookmarks();
