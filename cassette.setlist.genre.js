// cassette.setlist.genre.js
// Build "Related" playlist based on genre from Setlist/Setlist.json
// Instant UI + background duration scan + full tape length

(function () {

  // shuffle helper
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // find band + genre for the track
  function getGenresForTrack(trackIndex) {

    if (!window.currentAlbum || !window.setlistData) return [];

    const album = window.currentAlbum;
    const bands = window.setlistData.bands || [];

    const band = bands.find(b =>
      b.albums && b.albums.some(a => a.path === album.path)
    );

    if (!band || !band.genre) return [];

    return band.genre;   // e.g. ["hard rock", "blues rock", "glam metal"]
  }

  // collect all tracks from all albums that match ANY genre
  async function collectTracksByGenres(genres) {
    const bands = window.setlistData.bands || [];
    const candidates = [];

    for (const band of bands) {
      const bandGenres = band.genre || [];
      const hasMatch = bandGenres.some(g => genres.includes(g));
      if (!hasMatch) continue;

      for (const album of band.albums || []) {
        try {
          const res = await fetch(album.path + "setlist.txt");
          const text = await res.text();
          const lines = text.split(/\r?\n/).filter(l => l.trim() !== "");

          for (const file of lines) {
            const url = album.path + file;
            const cleanName = file.replace(/\.(mp3|wav|aif|aiff|flac)$/i, "");
            candidates.push({ name: cleanName, url });
          }
        } catch (e) {
          console.warn("Failed to read setlist for", album.path, e);
        }
      }
    }

    return candidates;
  }

  // main: build related playlist
  window.buildRelatedPlaylistForTrack = async function (trackIndex) {

    const genres = getGenresForTrack(trackIndex);
    if (!genres.length) {
      console.log("No genres found for track.");
      return;
    }

    const candidates = await collectTracksByGenres(genres);
    if (!candidates.length) {
      console.log("No related tracks found.");
      return;
    }

    shuffle(candidates);

    // build 20-track playlist using chunks of 2,3,5
    const related = [];
    let i = 0;

    while (related.length < 20 && i < candidates.length) {
      const chunkSize = [2, 3, 5][Math.floor(Math.random() * 3)];
      const chunk = candidates.slice(i, i + chunkSize);
      related.push(...chunk);
      i += chunkSize;
    }

    // reset playlist
    trackList.length = 0;
    currentTrackIndex = -1;
    trackListEl.innerHTML = "";

    cassetteUI.setTotalTapeLength(0);
    cassetteUI.setGlobalTapePosition(0);
    cassetteUI.setPlaying(false);

    progressFill.style.width = "0%";
    timeLabel.textContent = "00:00 / 00:00";

    // INSTANT: push tracks with no duration
    for (const item of related) {
      trackList.push({
        name: item.name,
        url: item.url,
        duration: null
      });
    }

    renderTrackList();

    // auto-play first track instantly
    if (trackList.length > 0) {
      currentTrackIndex = 0;
      playCurrentTrack();
    }

    // BACKGROUND: duration scan (fire-and-forget, no blocking)
    (async () => {
      let totalTapeLength = 0;

      const durationPromises = trackList.map(async (track) => {
        try {
          const duration = await getFileDuration(track.url);
          track.duration = duration;
          totalTapeLength += duration;

          // update tape length live as durations arrive
          cassetteUI.setTotalTapeLength(totalTapeLength);

        } catch (e) {
          console.warn("Duration error:", track.url, e);
        }
      });

      await Promise.all(durationPromises);

      // reattach 3-dot menus after durations are known
      if (window.attachTrackMenus) {
        window.attachTrackMenus();
      }
    })();
  };

})();
