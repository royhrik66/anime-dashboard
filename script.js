const API = "https://api.jikan.moe/v4";

// State for pagination & selections
const state = {
  trendingPage: 1,
  category: { filter: "airing", page: 1, hasNext: true },
  genre: { id: 1, page: 1, hasNext: true },
  search: { query: "", page: 1, hasNext: false }
};

// Elements
const spinner = document.getElementById("loadingSpinner");
const trendingList = document.getElementById("trendingList");
const trendingMore = document.getElementById("trendingMore");
const categoryList = document.getElementById("categoryList");
const categoryMore = document.getElementById("categoryMore");
const genreList = document.getElementById("genreList");
const genreMore = document.getElementById("genreMore");
const resultsSection = document.getElementById("results");
const resultsList = document.getElementById("resultsList");
const resultsMore = document.getElementById("resultsMore");
const spotlightContent = document.getElementById("spotlightContent");

// Spinner helpers
const showSpinner = () => spinner.classList.remove("hidden");
const hideSpinner = () => spinner.classList.add("hidden");

// Fetch wrapper
async function fetchData(url) {
  try {
    showSpinner();
    const res = await fetch(url);
    return await res.json();
  } catch (e) {
    console.error(e);
    return null;
  } finally {
    hideSpinner();
  }
}

// Utilities
function placeholder(imgUrl) {
  return imgUrl || "https://via.placeholder.com/300x420?text=No+Image";
}

function cardTemplate(a) {
  const title = a.title || "Untitled";
  const img = placeholder(a?.images?.jpg?.image_url);
  const episodes = a.episodes ?? "?";
  const score = a.score ?? "N/A";
  const id = a.mal_id;
  return `
    <div class="card" data-id="${id}" tabindex="0" aria-label="${title}">
      <img src="${img}" alt="${title} poster" />
      <div class="pad">
        <h3 title="${title}">${title}</h3>
        <div class="meta">⭐ ${score} &nbsp;•&nbsp; 🎬 ${episodes} eps</div>
      </div>
    </div>
  `;
}

function renderList(list, targetEl, append=false) {
  if (!append) targetEl.innerHTML = "";
  if (!list || list.length === 0) {
    if (!append) targetEl.innerHTML = `<div class="empty">Nothing to show right now.</div>`;
    return;
  }
  const html = list.map(cardTemplate).join("");
  targetEl.insertAdjacentHTML("beforeend", html);
}

/* ---------- Spotlight ---------- */
let spotlightId = null;

async function loadSpotlight() {
  const data = await fetchData(`${API}/random/anime`);
  const a = data?.data;
  if (!a) return;
  spotlightId = a.mal_id;
  const img = placeholder(a?.images?.jpg?.image_url);
  const synopsis = a.synopsis ? a.synopsis.slice(0, 260) + (a.synopsis.length > 260 ? "…" : "") : "No synopsis available.";
  spotlightContent.innerHTML = `
    <img src="${img}" alt="${a.title} poster"/>
    <div>
      <h3>${a.title}</h3>
      <p class="meta">⭐ ${a.score ?? "N/A"} &nbsp;•&nbsp; 🎬 ${a.episodes ?? "?"} eps &nbsp;•&nbsp; ${a.type ?? ""}</p>
      <p>${synopsis}</p>
    </div>
  `;
}

// Click spotlight to open modal
spotlightContent.addEventListener("click", () => {
  if (spotlightId) openModal(spotlightId);
});
document.getElementById("refreshSpotlightBtn").addEventListener("click", loadSpotlight);

/* ---------- Trending ---------- */
async function loadTrending({ append=false } = {}) {
  const data = await fetchData(`${API}/top/anime?page=${state.trendingPage}&limit=12`);
  const list = data?.data ?? [];
  renderList(list, trendingList, append);
  const hasNext = data?.pagination?.has_next_page;
  trendingMore.style.display = hasNext ? "inline-block" : "none";
}

/* ---------- Categories ---------- */
async function loadCategory({ append=false } = {}) {
  const { filter, page } = state.category;
  const data = await fetchData(`${API}/top/anime?filter=${filter}&page=${page}&limit=12`);
  const list = data?.data ?? [];
  renderList(list, categoryList, append);
  state.category.hasNext = !!data?.pagination?.has_next_page;
  categoryMore.style.display = state.category.hasNext ? "inline-block" : "none";
}

/* ---------- Genres ---------- */
async function loadGenre({ append=false } = {}) {
  const { id, page } = state.genre;
  const data = await fetchData(`${API}/anime?genres=${id}&page=${page}&limit=12&order_by=score&sort=desc`);
  const list = data?.data ?? [];
  renderList(list, genreList, append);
  state.genre.hasNext = !!data?.pagination?.has_next_page;
  genreMore.style.display = state.genre.hasNext ? "inline-block" : "none";
}

/* ---------- Search ---------- */
async function runSearch({ append=false } = {}) {
  if (!state.search.query) return;
  const data = await fetchData(`${API}/anime?q=${encodeURIComponent(state.search.query)}&page=${state.search.page}&limit=12&order_by=score&sort=desc`);
  const list = data?.data ?? [];
  renderList(list, resultsList, append);
  state.search.hasNext = !!data?.pagination?.has_next_page;
  resultsMore.style.display = state.search.hasNext ? "inline-block" : "none";
  resultsSection.style.display = "block";
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- Events: Search ---------- */
document.getElementById("searchBtn").addEventListener("click", () => {
  const q = document.getElementById("searchInput").value.trim();
  if (!q) return;
  state.search = { query: q, page: 1, hasNext: false };
  runSearch({ append:false });
});
document.getElementById("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("searchBtn").click();
});

/* ---------- Events: Pills ---------- */
document.getElementById("categoryPills").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-filter]");
  if (!btn) return;
  [...e.currentTarget.children].forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  state.category = { filter: btn.dataset.filter, page: 1, hasNext: true };
  loadCategory({ append:false });
  document.getElementById("categories").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("genrePills").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-id]");
  if (!btn) return;
  [...e.currentTarget.children].forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  state.genre = { id: btn.dataset.id, page: 1, hasNext: true };
  loadGenre({ append:false });
  document.getElementById("genres").scrollIntoView({ behavior: "smooth" });
});

/* ---------- Events: Load More ---------- */
trendingMore.addEventListener("click", () => {
  state.trendingPage += 1;
  loadTrending({ append:true });
});
categoryMore.addEventListener("click", () => {
  if (!state.category.hasNext) return;
  state.category.page += 1;
  loadCategory({ append:true });
});
genreMore.addEventListener("click", () => {
  if (!state.genre.hasNext) return;
  state.genre.page += 1;
  loadGenre({ append:true });
});
resultsMore.addEventListener("click", () => {
  if (!state.search.hasNext) return;
  state.search.page += 1;
  runSearch({ append:true });
});

/* ---------- Details Modal ---------- */
const modal = document.getElementById("animeModal");
const closeModalBtn = document.getElementById("closeModal");
const modalDetails = document.getElementById("modalDetails");

function buildTrailerEmbed(trailer) {
  if (trailer?.embed_url) return `<iframe src="${trailer.embed_url}" allowfullscreen></iframe>`;
  if (trailer?.youtube_id) return `<iframe src="https://www.youtube.com/embed/${trailer.youtube_id}?rel=0" allowfullscreen></iframe>`;
  return `<div class="muted">No trailer available.</div>`;
}

async function openModal(id) {
  const data = await fetchData(`${API}/anime/${id}/full`);
  const a = data?.data;
  if (!a) return;

  const img = placeholder(a?.images?.jpg?.image_url);
  const studios = (a.studios || []).map(s => s.name).join(", ") || "Unknown";
  const genres = (a.genres || []).map(g => `<span class="chip">${g.name}</span>`).join("") || "";
  const synopsis = a.synopsis || "No synopsis available.";
  const score = a.score ?? "N/A";
  const eps = a.episodes ?? "?";
  const year = a.year ?? "";
  const type = a.type ?? "";
  const trailer = buildTrailerEmbed(a.trailer);

  modalDetails.innerHTML = `
    <img src="${img}" alt="${a.title} poster">
    <div>
      <h3 id="modalTitle">${a.title}</h3>
      <div class="muted">⭐ ${score} • 🎬 ${eps} eps • ${type} ${year ? "• " + year : ""}</div>
      <div class="chips">${genres}</div>
      <p class="muted"><strong>Studios:</strong> ${studios}</p>
      <p>${synopsis}</p>
      <div class="trailer">${trailer}</div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function closeModal(){ modal.classList.add("hidden"); }
closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

/* Event delegation for all cards */
document.addEventListener("click", (e) => {
  const card = e.target.closest(".card[data-id]");
  if (card) openModal(card.dataset.id);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const focused = document.activeElement;
    if (focused?.classList.contains("card") && focused.dataset.id) {
      openModal(focused.dataset.id);
    }
  }
});

/* ---------- Init ---------- */
(async function init(){
  await loadSpotlight();
  await loadTrending({ append:false });
  await loadCategory({ append:false });
  await loadGenre({ append:false });
})();


