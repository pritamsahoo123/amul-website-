(() => {
  const TOTAL_FRAMES = 240;
  const FRAME_DIR = "frames";
  const pad3 = (n) => String(n).padStart(3, "0");
  const frameSrc = (index) => `${FRAME_DIR}/ezgif-frame-${pad3(index)}.jpg`;

  // DOM References
  const preloader = document.getElementById("preloader");
  const preloaderBar = document.getElementById("preloader-bar");
  const preloaderStatus = document.getElementById("preloader-status");
  const preloaderPercent = document.getElementById("preloader-percent");

  const runway = document.getElementById("story-runway");
  const canvas = document.getElementById("swirl-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const beats = Array.from(document.querySelectorAll(".story-beat"));
  const chapterBtns = Array.from(document.querySelectorAll(".chapter-btn"));
  const hudTrack = document.getElementById("hud-track");
  const hudFill = document.getElementById("hud-fill");
  const hudFrame = document.getElementById("hud-frame");

  const autoplayBtn = document.getElementById("autoplay-btn");
  const autoplayLabel = document.getElementById("autoplay-label");
  const replayBtn = document.getElementById("replay-btn");

  // State
  const images = new Array(TOTAL_FRAMES + 1);
  let loadedCount = 0;
  let targetProgress = 0;
  let currentProgress = 0;
  let lastDrawnFrame = -1;
  let viewportW = 0;
  let viewportH = 0;

  let isAutoPlaying = false;
  let isDraggingHud = false;

  // Resize canvas to crisp high-DPI dimensions
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    canvas.width = Math.round(viewportW * dpr);
    canvas.height = Math.round(viewportH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnFrame = -1;
    drawFrame(getFrameIndex(currentProgress));
  }

  function getFrameIndex(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    return Math.min(TOTAL_FRAMES, Math.max(1, Math.round(clamped * (TOTAL_FRAMES - 1)) + 1));
  }

  // Draw cover-fitted frame centered on the bottle
  function drawFrame(frameNum) {
    const img = images[frameNum];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const cw = viewportW;
    const ch = viewportH;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Cover scaling with subtle 1.03 bleed for crisp full-bleed framing
    const scale = Math.max(cw / iw, ch / ih) * 1.03;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.drawImage(img, dx, dy, dw, dh);
    lastDrawnFrame = frameNum;
  }

  // Compute target scroll progress from page scroll position
  function updateTargetFromScroll() {
    const runwayTop = runway.offsetTop;
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    const raw = (window.scrollY - runwayTop) / maxScroll;
    targetProgress = Math.max(0, Math.min(1, raw));
  }

  function scrollToProgress(progress, instant = false) {
    const runwayTop = runway.offsetTop;
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    const top = runwayTop + Math.max(0, Math.min(1, progress)) * maxScroll;
    window.scrollTo({
      top,
      behavior: instant ? "auto" : "smooth",
    });
  }

  // Update editorial beats & scrub HUD
  function updateUI(progress, frameNum) {
    hudFill.style.width = `${(progress * 100).toFixed(2)}%`;
    hudFrame.textContent = `${pad3(frameNum)} / ${TOTAL_FRAMES}`;
    hudTrack.setAttribute("aria-valuenow", String(frameNum));

    for (const beat of beats) {
      const start = parseFloat(beat.dataset.start);
      const end = parseFloat(beat.dataset.end);
      const visible = progress >= start && progress <= end;
      beat.classList.toggle("is-visible", visible);
    }

    let activeBtn = chapterBtns[0];
    for (const btn of chapterBtns) {
      const p = parseFloat(btn.dataset.progress);
      if (progress + 0.04 >= p) {
        activeBtn = btn;
      }
    }
    for (const btn of chapterBtns) {
      btn.classList.toggle("is-active", btn === activeBtn);
    }
  }

  function setAutoPlay(enabled) {
    isAutoPlaying = enabled;
    autoplayBtn.classList.toggle("is-playing", enabled);
    autoplayBtn.setAttribute("aria-pressed", String(enabled));
    autoplayLabel.textContent = enabled ? "Pause" : "Auto-Play";
  }

  // Animation loop with silky lerp
  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (isAutoPlaying) {
      const runwayTop = runway.offsetTop;
      const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
      // Complete full 240-frame swirl in ~9 seconds of smooth playback
      const nextProgress = Math.min(1, targetProgress + dt / 9.0);
      window.scrollTo({
        top: runwayTop + nextProgress * maxScroll,
        behavior: "auto",
      });
      targetProgress = nextProgress;
      if (nextProgress >= 1) {
        setAutoPlay(false);
      }
    }

    // Smoothly interpolate toward scroll target
    const diff = targetProgress - currentProgress;
    if (Math.abs(diff) > 0.00015) {
      currentProgress += diff * Math.min(1, dt * 11);
    } else {
      currentProgress = targetProgress;
    }

    const frameNum = getFrameIndex(currentProgress);
    if (frameNum !== lastDrawnFrame) {
      drawFrame(frameNum);
      updateUI(currentProgress, frameNum);
    }

    requestAnimationFrame(tick);
  }

  // Preload all 240 JPEG frames in parallel
  function preloadFrames() {
    let finished = false;

    const completeLoading = () => {
      if (finished) return;
      finished = true;
      preloaderBar.style.width = "100%";
      preloaderPercent.textContent = "100%";
      preloaderStatus.textContent = "Ready to swirl";
      resizeCanvas();
      updateTargetFromScroll();
      currentProgress = targetProgress;
      const initialFrame = getFrameIndex(currentProgress);
      drawFrame(initialFrame);
      updateUI(currentProgress, initialFrame);

      setTimeout(() => {
        preloader.classList.add("is-hidden");
      }, 180);

      requestAnimationFrame(tick);
    };

    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = img.onerror = () => {
        loadedCount++;
        const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
        preloaderBar.style.width = `${pct}%`;
        preloaderPercent.textContent = `${pct}%`;
        if (loadedCount >= TOTAL_FRAMES) {
          completeLoading();
        }
      };
      img.src = frameSrc(i);
      images[i] = img;
    }

    // Safety fallback in case a local image stalls
    setTimeout(completeLoading, 8000);
  }

  // Event Listeners
  window.addEventListener("scroll", updateTargetFromScroll, { passive: true });
  window.addEventListener("resize", resizeCanvas);

  // Stop auto-play if user takes manual wheel/touch control
  const interruptAutoPlay = () => {
    if (isAutoPlaying) setAutoPlay(false);
  };
  window.addEventListener("wheel", interruptAutoPlay, { passive: true });
  window.addEventListener("touchstart", interruptAutoPlay, { passive: true });

  autoplayBtn.addEventListener("click", () => {
    if (!isAutoPlaying && targetProgress >= 0.99) {
      scrollToProgress(0, true);
      targetProgress = 0;
      currentProgress = 0;
    }
    setAutoPlay(!isAutoPlaying);
  });

  for (const btn of chapterBtns) {
    btn.addEventListener("click", () => {
      setAutoPlay(false);
      const p = parseFloat(btn.dataset.progress);
      scrollToProgress(p, false);
    });
  }

  // Interactive Scrubbing on HUD track
  function scrubFromPointer(clientX) {
    const rect = hudTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setAutoPlay(false);
    scrollToProgress(ratio, true);
    updateTargetFromScroll();
  }

  hudTrack.addEventListener("pointerdown", (e) => {
    isDraggingHud = true;
    hudTrack.setPointerCapture(e.pointerId);
    scrubFromPointer(e.clientX);
  });

  hudTrack.addEventListener("pointermove", (e) => {
    if (isDraggingHud) {
      scrubFromPointer(e.clientX);
    }
  });

  hudTrack.addEventListener("pointerup", () => {
    isDraggingHud = false;
  });

  hudTrack.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setAutoPlay(false);
      const step = e.key === "ArrowRight" ? 0.04 : -0.04;
      scrollToProgress(Math.max(0, Math.min(1, targetProgress + step)), true);
    }
  });

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      setAutoPlay(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Boot
  preloadFrames();
})();
