// cassette.setlist.js
// Cyberpunk Cassette Setlist Loader (Instant + Full Tape Length)

const SETLIST_JSON = "Setlist/Setlist.json";
const setlistBrowser = document.getElementById("setlistBrowser");

let bandsPerPage = 10;
let currentBandPage = 0;
let setlistData = null;

// ------------------------------------------------------------
// INIT — INSTANT LOAD
// ------------------------------------------------------------
document.addEventListener("DOMContentLoaded", initSetlist);

async function initSetlist() {
  try {
    const res = await fetch(SETLIST_JSON);
    setlistData = await res.json();

    window.setlistData = setlistData;

    renderBandPageInstant(0);
  } catch (e) {
    console.error("Failed to load Setlist.json", e);
  }
}

// ------------------------------------------------------------
// CLEAR RIGHT PANEL
// ------------------------------------------------------------
function clearBrowser() {
  setlistBrowser.innerHTML = "";
}

// ------------------------------------------------------------
// INSTANT CARD BUILDER
// ------------------------------------------------------------
function buildCardHTML(coverSrc, titleText) {
  return `
    <div class="setlist-card">
      <div class="cover-container">
        <img src="${coverSrc}" alt="${titleText}">
      </div>
      <div class="title-container">
        <div class="setlist-card-title">${titleText}</div>
      </div>
    </div>
  `;
}

// ------------------------------------------------------------
// RENDER BANDS — INSTANT
// ------------------------------------------------------------
function renderBandPageInstant(pageIndex) {
  currentBandPage = pageIndex;
  clearBrowser();

  const bands = setlistData.bands || [];
  const start = pageIndex * bandsPerPage;
  const end = start + bandsPerPage;
  const pageBands = bands.slice(start, end);

  let html = `<div class="setlist-grid">`;

  pageBands.forEach(band => {
    html += buildCardHTML(band.cover, band.name);
  });

  html += `</div>`;
  html += buildPaginationHTML(bands.length);

  setlistBrowser.innerHTML = html;

  const cards = setlistBrowser.querySelectorAll(".setlist-card");
  cards.forEach((card, i) => {
    card.onclick = () => renderAlbumsInstant(pageBands[i]);
  });

  attachPaginationHandlers(bands.length);
}

// ------------------------------------------------------------
// PAGINATION — ALWAYS SHOW < and >
// ------------------------------------------------------------
function buildPaginationHTML(totalBands) {
  const totalPages = Math.ceil(totalBands / bandsPerPage);

  const disablePrev = currentBandPage === 0 ? "disabled" : "";
  const disableNext = currentBandPage === totalPages - 1 ? "disabled" : "";

  return `
    <div class="setlist-pagination">
      <button class="setlist-prev" ${disablePrev}><</button>
      <span class="setlist-page-label">${currentBandPage + 1}</span>
      <button class="setlist-next" ${disableNext}>></button>
    </div>
  `;
}

function attachPaginationHandlers(totalBands) {
  const totalPages = Math.ceil(totalBands / bandsPerPage);

  const prevBtn = setlistBrowser.querySelector(".setlist-prev");
  const nextBtn = setlistBrowser.querySelector(".setlist-next");

  if (prevBtn) {
    prevBtn.onclick = () => {
      if (currentBandPage > 0) renderBandPageInstant(currentBandPage - 1);
    };
  }

  if (nextBtn) {
    nextBtn.onclick = () => {
      if (currentBandPage < totalPages - 1) renderBandPageInstant(currentBandPage + 1);
    };
  }
}

// ------------------------------------------------------------
// RENDER ALBUMS — INSTANT
// ------------------------------------------------------------
function renderAlbumsInstant(band) {
  clearBrowser();

  let html = `
    <div class="setlist-band-title">${band.name}</div>
    <div class="setlist-grid">
  `;

  band.albums.forEach(album => {
    html += buildCardHTML(album.cover, album.title);
  });

  html += `</div>`;
  html += `<button class="setlist-back-btn"><</button>`;

  setlistBrowser.innerHTML = html;

  const cards = setlistBrowser.querySelectorAll(".setlist-card");
  cards.forEach((card, i) => {
    card.onclick = () => loadAlbumTracksInstant(band.albums[i]);
  });

  const backBtn = setlistBrowser.querySelector(".setlist-back-btn");
  backBtn.onclick = () => renderBandPageInstant(currentBandPage);
}

// ------------------------------------------------------------
// LOAD ALBUM TRACKS — INSTANT + BACKGROUND DURATION SCAN
// ------------------------------------------------------------
async function loadAlbumTracksInstant(album) {
  window.currentAlbum = album;

  trackList.length = 0;
  currentTrackIndex = -1;
  trackListEl.innerHTML = "";

  cassetteUI.setTotalTapeLength(0);
  cassetteUI.setGlobalTapePosition(0);
  cassetteUI.setPlaying(false);

  progressFill.style.width = "0%";
  timeLabel.textContent = "00:00 / 00:00";

  try {
    const res = await fetch(album.path + "setlist.txt");
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter(l => l.trim() !== "");

    // INSTANT: push tracks with no duration
    for (const file of lines) {
      const url = album.path + file;
      const cleanName = file.replace(/\.(mp3|wav|aif|aiff|flac)$/i, "");
      trackList.push({ name: cleanName, url, duration: null });
    }

    renderTrackList();

    // auto-play first track instantly
    if (trackList.length > 0) {
      currentTrackIndex = 0;
      playCurrentTrack();
    }

    // BACKGROUND: scan durations silently
    let totalTapeLength = 0;

    for (let i = 0; i < trackList.length; i++) {
      try {
        const duration = await getFileDuration(trackList[i].url);
        trackList[i].duration = duration;
        totalTapeLength += duration;

        // update tape length live
        cassetteUI.setTotalTapeLength(totalTapeLength);

      } catch (e) {
        console.warn("Duration error:", trackList[i].url, e);
      }
    }

  } catch (e) {
    console.error("Failed to load album setlist:", e);
  }
}
