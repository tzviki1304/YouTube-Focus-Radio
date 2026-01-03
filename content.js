const QUOTES = [
  "Back to work, the bug won't fix itself!",
  "Success is the sum of small efforts, repeated day-in and day-out.",
  "Don't stop when you're tired. Stop when you're done.",
  "The secret of getting ahead is getting started.",
  "Focus transforms your workflow into an engine.",
  "Work hard in silence, let your success be your noise.",
  "Your future is created by what you do today, not tomorrow.",
  "Stay focused, go after your dreams and keep moving toward your goals.",
  "Concentrate all your thoughts upon the work at hand.",
];

let graceTimer = null;
let countdownInterval = null;
let isOverlayVisible = false;
let currentGraceSeconds = 60;
let currentTheme = "dark"; // Default

function init() {
  console.log(
    "%c[Focus Radio] Initializing Modern UI...",
    "color: #6366f1; font-weight: bold;"
  );

  // Load theme preference early
  chrome.storage.local.get(["focusTheme"], (result) => {
    currentTheme = result.focusTheme || "dark";
  });

  startFocusLogic();

  document.addEventListener("yt-navigate-finish", () => {
    removeOverlay();
    removeFloatingTimer();
    startFocusLogic();
  });

  window.addEventListener("popstate", () => {
    removeOverlay();
    removeFloatingTimer();
    startFocusLogic();
  });
}

function startFocusLogic(customSeconds = 60) {
  if (graceTimer) clearTimeout(graceTimer);
  if (countdownInterval) clearInterval(countdownInterval);

  const url = window.location.href;
  if (!url.includes("/watch") && !url.includes("/shorts")) return;

  if (url.includes("/shorts")) {
    injectOverlay();
  } else {
    currentGraceSeconds = customSeconds;
    createFloatingTimer(currentGraceSeconds);

    countdownInterval = setInterval(() => {
      currentGraceSeconds--;
      updateFloatingTimer(currentGraceSeconds);
      if (currentGraceSeconds <= 0) {
        clearInterval(countdownInterval);
        removeFloatingTimer();
        injectOverlay();
      }
    }, 1000);
  }
}

function createFloatingTimer(seconds) {
  removeFloatingTimer();
  const timerEl = document.createElement("div");
  timerEl.id = "focus-grace-timer";
  timerEl.innerText = `Focus in ${seconds}s`;

  // Respect current theme for floating timer
  if (currentTheme === "light") timerEl.classList.add("light-mode");

  document.body.appendChild(timerEl);
}

function updateFloatingTimer(seconds) {
  const timerEl = document.getElementById("focus-grace-timer");
  if (timerEl) {
    timerEl.innerText = `Focus in ${seconds}s`;
  }
}

function removeFloatingTimer() {
  const timerEl = document.getElementById("focus-grace-timer");
  if (timerEl) timerEl.remove();
}

function injectOverlay() {
  if (isOverlayVisible) return;

  const video = document.querySelector("video");
  if (!video) {
    setTimeout(injectOverlay, 1000);
    return;
  }

  const videoTitle =
    document.querySelector("h1.ytd-watch-metadata")?.innerText ||
    document.querySelector(".title.ytd-video-primary-info-renderer")
      ?.innerText ||
    "YouTube Video";

  const overlay = document.createElement("div");
  overlay.id = "focus-radio-overlay";
  if (currentTheme === "light") overlay.classList.add("light-mode");

  const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];

  overlay.innerHTML = `
        <div id="focus-quote-section">
            <h1>Focus Mode</h1>
            <div id="focus-radio-quote">"${randomQuote}"</div>
        </div>
        
        <div id="focus-todo-container">
            <h3>Current Tasks</h3>
            <input type="text" id="focus-todo-input" placeholder="What are you working on?">
            <ul id="focus-todo-list"></ul>
        </div>

        <div id="focus-player-section">
            <div id="focus-radio-player">
                <div id="focus-radio-title">${videoTitle}</div>
                <div class="focus-radio-controls">
                    <button class="focus-radio-btn" id="focus-rewind">-10s</button>
                    <button class="focus-radio-btn" id="focus-play-pause">Pause</button>
                    <button class="focus-radio-btn" id="focus-forward">+10s</button>
                </div>
                <div class="focus-radio-speed">
                    <span class="speed-link" data-speed="1">1x</span>
                    <span class="speed-link" data-speed="1.25">1.25x</span>
                    <span class="speed-link" data-speed="1.5">1.5x</span>
                    <span class="speed-link" data-speed="2">2x</span>
                </div>
            </div>
        </div>

        <div id="focus-footer">
            <button class="focus-radio-btn secondary" id="focus-theme-toggle">Switch Theme</button>
            <button class="focus-radio-btn secondary" id="focus-unlock-10">Free 10s</button>
            <button class="focus-radio-btn secondary" id="focus-unlock-60">Free 60s</button>
        </div>
    `;

  document.body.appendChild(overlay);
  isOverlayVisible = true;
  setupOverlayListeners(video);
  loadTasks();
}

function removeOverlay() {
  const overlay = document.getElementById("focus-radio-overlay");
  if (overlay) {
    overlay.remove();
    isOverlayVisible = false;
  }
}

function setupOverlayListeners(video) {
  const playPauseBtn = document.getElementById("focus-play-pause");
  const rewindBtn = document.getElementById("focus-rewind");
  const forwardBtn = document.getElementById("focus-forward");
  const unlock10 = document.getElementById("focus-unlock-10");
  const unlock60 = document.getElementById("focus-unlock-60");
  const themeToggle = document.getElementById("focus-theme-toggle");
  const todoInput = document.getElementById("focus-todo-input");
  const speedLinks = document.querySelectorAll(".speed-link");

  if (!playPauseBtn) return;

  // Theme Toggle Logic
  themeToggle.addEventListener("click", () => {
    const overlay = document.getElementById("focus-radio-overlay");
    if (currentTheme === "dark") {
      currentTheme = "light";
      overlay.classList.add("light-mode");
    } else {
      currentTheme = "dark";
      overlay.classList.remove("light-mode");
    }
    chrome.storage.local.set({ focusTheme: currentTheme });
  });

  const updateSpeedUI = () => {
    speedLinks.forEach((l) => {
      if (parseFloat(l.dataset.speed) === video.playbackRate) {
        l.classList.add("active");
      } else {
        l.classList.remove("active");
      }
    });
  };
  updateSpeedUI();

  const updatePlayBtn = () => {
    playPauseBtn.innerText = video.paused ? "Play" : "Pause";
  };
  video.addEventListener("play", updatePlayBtn);
  video.addEventListener("pause", updatePlayBtn);
  updatePlayBtn();

  playPauseBtn.addEventListener("click", () => {
    if (video.paused) video.play();
    else video.pause();
  });

  rewindBtn.addEventListener("click", () => (video.currentTime -= 10));
  forwardBtn.addEventListener("click", () => (video.currentTime += 10));

  speedLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const speed = parseFloat(e.target.dataset.speed);
      video.playbackRate = speed;
      updateSpeedUI();
    });
  });

  unlock10.addEventListener("click", () => {
    removeOverlay();
    startFocusLogic(10);
  });

  unlock60.addEventListener("click", () => {
    removeOverlay();
    startFocusLogic(60);
  });

  todoInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && todoInput.value.trim() !== "") {
      addTask(todoInput.value.trim());
      todoInput.value = "";
    }
  });
}

function loadTasks() {
  chrome.storage.local.get(["focusTasks"], (result) => {
    const tasks = result.focusTasks || [];
    const list = document.getElementById("focus-todo-list");
    if (list) {
      list.innerHTML = "";
      tasks.forEach((task, index) => renderTask(task, index));
    }
  });
}

function addTask(text) {
  chrome.storage.local.get(["focusTasks"], (result) => {
    const tasks = result.focusTasks || [];
    tasks.push({ text, completed: false });
    chrome.storage.local.set({ focusTasks: tasks }, () => {
      loadTasks();
    });
  });
}

function renderTask(task, index) {
  const list = document.getElementById("focus-todo-list");
  if (!list) return;
  const li = document.createElement("li");
  li.className = `focus-todo-item ${task.completed ? "completed" : ""}`;

  // Explicit style for checked task text
  const textStyle = task.completed
    ? "text-decoration: line-through; color: #888;"
    : "";

  li.innerHTML = `
        <input type="checkbox" ${
          task.completed ? "checked" : ""
        } style="width: 30px; height: 30px;">
        <span class="task-text" style="flex-grow:1; margin: 0 15px; font-size: 1.6rem; ${textStyle}">${
    task.text
  }</span>
        <button class="focus-radio-delete" style="background:none; border:none; color:#ff4d4d; cursor:pointer; font-size: 2.2rem;">×</button>
    `;

  li.querySelector("input").addEventListener("change", () => toggleTask(index));
  li.querySelector(".focus-radio-delete").addEventListener("click", () =>
    deleteTask(index)
  );

  list.appendChild(li);
}

function toggleTask(index) {
  chrome.storage.local.get(["focusTasks"], (result) => {
    const tasks = result.focusTasks || [];
    tasks[index].completed = !tasks[index].completed;
    chrome.storage.local.set({ focusTasks: tasks }, () => {
      loadTasks();
    });
  });
}

function deleteTask(index) {
  chrome.storage.local.get(["focusTasks"], (result) => {
    const tasks = result.focusTasks || [];
    tasks.splice(index, 1);
    chrome.storage.local.set({ focusTasks: tasks }, () => {
      loadTasks();
    });
  });
}

init();
