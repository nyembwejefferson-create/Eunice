const PHOTO_GALLERY = [
  { src: "eni1.jpg", caption: "Ton sourire qui illumine tout" },
  { src: "eni2.jpg", caption: "Nos fous rires qui ne s'effacent pas" },
  { src: "eni3.jpg", caption: "Chaque instant à tes côtés est précieux" },
  { src: "eni4.jpg", caption: "Mon refuge, ma douceur, mon évidence" }
];

// Mets ton MP3 dans media/eunice-theme.mp3 (ou laisse vide pour utiliser la nappe douce intégrée)
const MUSIC_SRC = "fally.mp3";
const AUTO_INTERVAL_MS = 3800;

const ambient = document.getElementById("ambient");
const progressFill = document.getElementById("progressFill");
const gallerySlides = document.getElementById("gallerySlides");
const galleryDots = document.getElementById("galleryDots");
const photoCaption = document.getElementById("photoCaption");
const prevPhotoBtn = document.getElementById("prevPhoto");
const nextPhotoBtn = document.getElementById("nextPhoto");
const toggleAutoBtn = document.getElementById("toggleAuto");
const galleryViewport = document.getElementById("galleryViewport");

const startCard = document.getElementById("startCard");
const toSlide3 = document.getElementById("toSlide3");
const restartBtn = document.getElementById("restartBtn");

const musicBtn = document.getElementById("musicBtn");
const musicStatus = document.getElementById("musicStatus");
const bgMusic = document.getElementById("bgMusic");

let currentPhoto = 0;
let autoPlay = true;
let timerId = null;
let touchStartX = 0;

// État audio : "mp3" | "synth" | "off"
let audioMode = "off";
let isPlaying = false;
let audioCtx = null;
let synthTimer = null;
let statusTimer = null;

// Lucioles dorées flottantes
for (let i = 0; i < 28; i++) {
  const orb = document.createElement("div");
  orb.className = "orb";
  const size = 4 + Math.random() * 10;
  orb.style.width = `${size}px`;
  orb.style.height = `${size}px`;
  orb.style.left = `${Math.random() * 100}vw`;
  orb.style.animationDuration = `${8 + Math.random() * 10}s`;
  orb.style.animationDelay = `${Math.random() * 8}s`;
  ambient.appendChild(orb);
}

function showStatus(text) {
  musicStatus.textContent = text;
  musicStatus.classList.add("visible");
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => musicStatus.classList.remove("visible"), 2400);
}

function syncMusicUi() {
  musicBtn.classList.toggle("playing", isPlaying);
  musicBtn.textContent = isPlaying ? "❚❚" : "♪";
}

// Nappe romantique douce de secours (Web Audio API)
function startSynthMusic() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;

  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const chords = [
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
    [130.81, 196.0, 246.94], // C/Maj7
    [196.0, 246.94, 293.66]  // G
  ];
  let step = 0;

  const playChord = () => {
    if (!isPlaying || audioMode !== "synth") return;
    const now = audioCtx.currentTime;
    const notes = chords[step % chords.length];
    step += 1;

    notes.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 3.5);
    });
  };

  stopSynthMusic();
  audioMode = "synth";
  isPlaying = true;
  playChord();
  synthTimer = setInterval(playChord, 3200);
  syncMusicUi();
  showStatus("Musique douce (secours)");
  return true;
}

function stopSynthMusic() {
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
}

async function playMusic() {
  if (MUSIC_SRC && audioMode !== "synth_fallback") {
    try {
      if (bgMusic.src !== new URL(MUSIC_SRC, window.location.href).href) {
        bgMusic.src = MUSIC_SRC;
      }
      bgMusic.volume = 0.45;
      await bgMusic.play();
      audioMode = "mp3";
      isPlaying = true;
      syncMusicUi();
      showStatus("Lecture MP3");
      return;
    } catch {
      // Si le fichier MP3 est absent ou bloqué, bascule sur la nappe douce intégrée
      audioMode = "synth_fallback";
    }
  }

  const ok = startSynthMusic();
  if (!ok) {
    isPlaying = false;
    syncMusicUi();
    showStatus("Audio indisponible");
  }
}

function pauseMusic(reset = false) {
  bgMusic.pause();
  if (reset) bgMusic.currentTime = 0;
  stopSynthMusic();
  isPlaying = false;
  syncMusicUi();
}

bgMusic.addEventListener("error", () => {
  if (isPlaying) {
    audioMode = "synth_fallback";
    startSynthMusic();
  }
});

musicBtn.addEventListener("click", async () => {
  if (isPlaying) {
    pauseMusic(false);
    showStatus("Musique en pause");
  } else {
    await playMusic();
  }
});

function buildGallery() {
  gallerySlides.innerHTML = "";
  galleryDots.innerHTML = "";

  PHOTO_GALLERY.forEach((item, index) => {
    const slide = document.createElement("div");
    slide.className = `photo-slide${index === 0 ? " active" : ""}`;

    const img = document.createElement("img");
    img.src = item.src;
    img.alt = item.caption || `Photo ${index + 1}`;
    img.loading = index === 0 ? "eager" : "lazy";

    slide.appendChild(img);
    gallerySlides.appendChild(slide);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `dot${index === 0 ? " active" : ""}`;
    dot.setAttribute("aria-label", `Voir la photo ${index + 1}`);
    dot.addEventListener("click", () => {
      showPhoto(index);
      restartAutoTimer();
    });
    galleryDots.appendChild(dot);
  });

  showPhoto(0);
}

function showPhoto(index) {
  const total = PHOTO_GALLERY.length;
  currentPhoto = ((index % total) + total) % total;

  document.querySelectorAll(".photo-slide").forEach((el, i) => {
    el.classList.toggle("active", i === currentPhoto);
  });

  document.querySelectorAll(".dot").forEach((el, i) => {
    el.classList.toggle("active", i === currentPhoto);
  });

  photoCaption.textContent = PHOTO_GALLERY[currentPhoto].caption || "";
}

function startAutoTimer() {
  stopAutoTimer();
  if (!autoPlay) return;
  timerId = setInterval(() => showPhoto(currentPhoto + 1), AUTO_INTERVAL_MS);
}

function stopAutoTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function restartAutoTimer() {
  if (autoPlay) startAutoTimer();
}

function goToSlide(number) {
  document.querySelectorAll(".slide").forEach((s) => s.classList.remove("active"));
  document.getElementById(`slide${number}`).classList.add("active");
  progressFill.style.width = `${(number / 3) * 100}%`;

  if (number === 2) {
    startAutoTimer();
  } else {
    stopAutoTimer();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

prevPhotoBtn.addEventListener("click", () => {
  showPhoto(currentPhoto - 1);
  restartAutoTimer();
});

nextPhotoBtn.addEventListener("click", () => {
  showPhoto(currentPhoto + 1);
  restartAutoTimer();
});

toggleAutoBtn.addEventListener("click", () => {
  autoPlay = !autoPlay;
  toggleAutoBtn.textContent = autoPlay ? "Pause" : "Lecture";
  if (autoPlay) startAutoTimer();
  else stopAutoTimer();
});

galleryViewport.addEventListener("touchstart", (e) => {
  touchStartX = e.changedTouches[0].clientX;
}, { passive: true });

galleryViewport.addEventListener("touchend", (e) => {
  const diff = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(diff) > 40) {
    showPhoto(diff < 0 ? currentPhoto + 1 : currentPhoto - 1);
    restartAutoTimer();
  }
}, { passive: true });

startCard.addEventListener("click", async () => {
  goToSlide(2);
  if (!isPlaying) {
    await playMusic();
  }
});

toSlide3.addEventListener("click", () => goToSlide(3));

restartBtn.addEventListener("click", () => {
  showPhoto(0);
  pauseMusic(true);
  audioMode = "off";
  goToSlide(1);
});

buildGallery();
syncMusicUi();
