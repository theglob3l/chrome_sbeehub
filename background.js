const PUZZLE_API_URL = 'https://sbeehub.com/data/today.json';

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request?.type !== 'GET_PUZZLE') return;

  fetch(PUZZLE_API_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`API fetch failed (${response.status})`);
      }
      return response.json();
    })
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});
