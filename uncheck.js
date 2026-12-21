// Unchecks every viewed file on the current GitHub pull request.
// Injected by popup.js each time the button is clicked.
(async () => {
  if (window.__uncheckViewedRunning) return;
  window.__uncheckViewedRunning = true;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const page = document.scrollingElement;
  const path = location.pathname;

  const uncheckLoadedFiles = () => {
    // Older pull request page: a checkbox per file.
    document.querySelectorAll('input[name="viewed"]:checked').forEach((box) => box.click());
    // Current page: a toggle button per file.
    document
      .querySelectorAll('button[aria-pressed="true"][aria-label="Viewed"]')
      .forEach((button) => button.click());
  };

  // The toolbar shows "3 / 12 viewed". Returns null if it is not on the page.
  const viewedCount = () => {
    for (const el of document.querySelectorAll("span, div")) {
      if (el.textContent.length > 40) continue;
      const match = el.textContent.match(/^\s*([\d,]+)\s*(?:\/|of)\s*[\d,]+\s*(?:files?\s*)?viewed/i);
      if (match) return Number(match[1].replace(/,/g, ""));
    }
    return null;
  };

  const start = page.scrollTop;
  try {
    uncheckLoadedFiles();
    await wait(500);

    // Long pull requests only keep the files near the screen on the page, so
    // scroll through the rest. Going from the bottom up means files that expand
    // when unchecked do not push the remaining ones further away.
    if (viewedCount()) {
      page.scrollTop = page.scrollHeight;
      while (location.pathname === path) {
        await wait(120);
        uncheckLoadedFiles();
        if (page.scrollTop <= 0) {
          await wait(500);
          uncheckLoadedFiles();
          break;
        }
        if (viewedCount() === 0) break;
        page.scrollTop -= window.innerHeight * 0.8;
      }
    }
  } finally {
    if (location.pathname === path) page.scrollTop = start;
    window.__uncheckViewedRunning = false;
  }
})();
