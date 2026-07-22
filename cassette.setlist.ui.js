// cassette.setlist.ui.js
// Adds 3-dot menu (...) to each track row: Lyrics / Related

(function () {

  const trackListEl = document.getElementById("trackList");

  // floating context menu
  const menu = document.createElement("div");
  menu.className = "track-context-menu";
  menu.style.position = "absolute";
  menu.style.display = "none";
  menu.style.zIndex = "9999";
  menu.innerHTML = `
    <div class="track-context-item" data-action="lyrics">Lyrics</div>
    <div class="track-context-item" data-action="related">Related</div>
  `;
  document.body.appendChild(menu);

  let currentMenuTrackIndex = null;

  // attach menu to each track row
  window.attachTrackMenus = function () {
    const rows = trackListEl.querySelectorAll("li");

    rows.forEach((row, index) => {

      // create dots if missing
      let dots = row.querySelector(".track-menu-dots");
      if (!dots) {
        dots = document.createElement("span");
        dots.className = "track-menu-dots";
        dots.textContent = "...";
        dots.style.marginLeft = "10px";
        dots.style.cursor = "pointer";
        dots.style.color = "#ccc";
        dots.style.fontWeight = "bold";
        dots.style.float = "right";

        row.appendChild(dots);
      }

      dots.onclick = (e) => {
        e.stopPropagation();
        currentMenuTrackIndex = index;

        const rect = dots.getBoundingClientRect();
        menu.style.left = rect.right + 4 + "px";
        menu.style.top = rect.top + "px";
        menu.style.display = "block";
      };
    });
  };

  // hide menu when clicking outside
  document.addEventListener("click", () => {
    menu.style.display = "none";
  });

  // handle menu actions
  menu.addEventListener("click", (e) => {
    const item = e.target.closest(".track-context-item");
    if (!item) return;

    const action = item.dataset.action;
    menu.style.display = "none";

    if (currentMenuTrackIndex == null) return;

    if (action === "lyrics") {
      // ⭐ OPEN LYRICS OVERLAY
      if (window.openLyricsForTrack) {
        window.openLyricsForTrack(currentMenuTrackIndex);
      }
    }

    if (action === "related") {
      if (window.buildRelatedPlaylistForTrack) {
        window.buildRelatedPlaylistForTrack(currentMenuTrackIndex);
      }
    }
  });

})();
