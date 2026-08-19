const PUZZLE_API_URL = "https://sbeehub.com/data/today.json";

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request?.type !== "GET_PUZZLE") return;

  (async () => {
    try {
      const response = await fetch(PUZZLE_API_URL);
      if (!response.ok) {
        throw new Error(`API fetch failed (${response.status})`);
      }
      const data = await response.json();
      sendResponse({ ok: true, data });
    } catch (error) {
      sendResponse({ ok: false, error: error.message });
    }
  })();

  return true;
});
