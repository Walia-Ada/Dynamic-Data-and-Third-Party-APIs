// main.js — fetch a random activity from the Bored API and display it
document.addEventListener('DOMContentLoaded', () => {
  const buttons = Array.from(document.querySelectorAll('.activity-btn'));
  const activityEl = document.getElementById('activity');

  // Disable/enable all buttons and update text for the clicked button when loading
  function setLoading(isLoading, activeBtn) {
    buttons.forEach((b) => {
      b.disabled = isLoading;
      if (!isLoading) {
        // restore original label from data-type (capitalized) for all buttons
        const t = b.dataset.type;
        b.textContent = t ? (t.charAt(0).toUpperCase() + t.slice(1)) : b.textContent;
      }
    });

    if (isLoading && activeBtn) {
      activeBtn.textContent = 'Loading...';
    }
  }

  function escapeHTML(str){
    if (!str) return '';
    return str.replace(/[&"'<>]/g, (c) => ({'&':'&amp;','"':'&quot;','\'':'&#39;','<':'&lt;','>':'&gt;'})[c]);
  }

  async function fetchActivityByType(type, activeBtn){
    setLoading(true, activeBtn);
    activityEl.innerHTML = '';

    // Build endpoint: random vs filter
    const base = 'https://bored-api.appbrewery.com';
    const endpoint = type === 'random' ? '/random' : `/filter?type=${encodeURIComponent(type)}`;
    // Use a CORS proxy to avoid CORS errors while developing locally.
    const url = `https://corsproxy.io/?${base}${endpoint}`;

    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();

      let item = null;

      // The /random endpoint returns an object, /filter returns an array
      if (Array.isArray(data)) {
        if (data.length === 0) {
          activityEl.textContent = 'No activities found for this category.';
          return;
        }
        // pick a random item from the returned array
        item = data[Math.floor(Math.random() * data.length)];
      } else if (data && typeof data === 'object') {
        item = data;
      }

      if (!item) {
        activityEl.textContent = 'No activity returned.';
        return;
      }

      const activityText = escapeHTML(item.activity || 'No activity text');

      // Display as a single-line reward string per user request
      activityEl.innerHTML = `\
        <p class="reward">Reward: ${activityText}</p>`;
    } catch (err) {
      console.error('Failed to fetch activity', err);
      activityEl.textContent = 'Failed to fetch an activity. Please try again.';
    } finally {
      setLoading(false);
    }
  }

  // attach handlers
  buttons.forEach((b) => {
    b.addEventListener('click', (e) => {
      const type = b.dataset.type || 'random';
      fetchActivityByType(type, b);
    });
  });

  // Next button: reset heading and description, clear activity, restore button labels
  const nextBtn = document.getElementById('next-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      // Capture the current reward HTML shown on the page
      const rewardHTML = activityEl ? activityEl.innerHTML : '';


      // Keep header and description visible but set their text to the requested values
      const header = document.querySelector('h1');
      const desc = document.getElementById('description');
      const buttonsDiv = document.querySelector('.buttons');
      const timerArea = document.getElementById('timer-area');

      if (header) header.textContent = 'Reward Quest';
      if (desc) desc.textContent = 'Set your focus time below.';

      // Hide only the activity buttons and the Next button so the page shows only the reward
      if (buttonsDiv) buttonsDiv.style.display = 'none';
      nextBtn.style.display = 'none';

      // Show the timer area when Next is clicked
      if (timerArea) timerArea.style.display = 'flex';

      // Replace activity area with the captured reward (or a fallback message)
      if (activityEl) {
        activityEl.innerHTML = rewardHTML || '<p class="reward">No reward available.</p>';
      }

      // Defensive: ensure no button remains in loading state (they're hidden, but tidy up)
      try { setLoading(false); } catch (e) { /* ignore */ }

      // Scroll to the reward so the user sees it
      try { window.scrollTo({ top: activityEl ? activityEl.offsetTop : 0, behavior: 'smooth' }); } catch (e) { /* ignore */ }
    });
  }

  // ===== Focus timer implementation =====
  const timeInput = document.getElementById('time-input');
  const startPauseBtn = document.getElementById('start-pause-btn');
  const countdownEl = document.getElementById('countdown');

  let timerInterval = null;
  let remainingSeconds = 0;
  let isRunning = false;

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function parseTimeInput(str) {
    if (!str) return 0;
    str = str.trim();
    // MM:SS
    const mmss = /^\s*(\d{1,3}):(\d{1,2})\s*$/;
    const mOnly = /^\s*(\d{1,3})\s*$/;
    let match = str.match(mmss);
    if (match) {
      const mm = parseInt(match[1], 10);
      const ss = parseInt(match[2], 10);
      return mm * 60 + Math.min(ss, 59);
    }
    match = str.match(mOnly);
    if (match) {
      const mm = parseInt(match[1], 10);
      return mm * 60;
    }
    // invalid
    return NaN;
  }

  function updateCountdownDisplay() {
    if (countdownEl) countdownEl.textContent = formatTime(remainingSeconds);
    if (timeInput && !isRunning) timeInput.value = formatTime(remainingSeconds);
  }

  function tick() {
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      isRunning = false;
      if (startPauseBtn) startPauseBtn.textContent = 'Start';
      // final display 00:00
      remainingSeconds = 0;
      updateCountdownDisplay();
      // optional: notify user
      try { alert("Time's up!"); } catch (e) { /* ignore */ }
      if (timeInput) timeInput.disabled = false;
      return;
    }
    remainingSeconds -= 1;
    updateCountdownDisplay();
  }

  function startTimer(seconds) {
    if (isRunning) return;
    remainingSeconds = seconds;
    if (remainingSeconds <= 0) return;
    updateCountdownDisplay();
    timerInterval = setInterval(tick, 1000);
    isRunning = true;
    if (startPauseBtn) startPauseBtn.textContent = 'Pause';
    if (timeInput) timeInput.disabled = true;
  }

  function pauseTimer() {
    if (!isRunning) return;
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;
    if (startPauseBtn) startPauseBtn.textContent = 'Start';
    if (timeInput) timeInput.disabled = false;
  }

  if (startPauseBtn) {
    startPauseBtn.addEventListener('click', () => {
      if (!isRunning) {
        // starting: parse input or resume if we have remainingSeconds > 0
        const inputVal = timeInput ? timeInput.value : '';
        const parsed = parseTimeInput(inputVal);
        if (Number.isNaN(parsed)) {
          // invalid
          if (timeInput) timeInput.value = '00:00';
          return;
        }
        if (remainingSeconds > 0 && parsed === 0) {
          // resume
          startTimer(remainingSeconds);
        } else {
          // start fresh
          if (parsed <= 0) return;
          startTimer(parsed);
        }
      } else {
        // pause
        pauseTimer();
      }
    });
  }

  // initialize display from the input value
  try {
    const initial = parseTimeInput(timeInput ? timeInput.value : '00:00');
    if (!Number.isNaN(initial)) {
      remainingSeconds = initial;
      updateCountdownDisplay();
    }
  } catch (e) { /* ignore */ }
});



