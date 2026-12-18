const API_URL =
  "https://script.google.com/macros/s/AKfycbymm-pXFjkeSM4dLrL9VOTdf8ii4b2J7py4qZY_A9RA1AG1usrYVms5v6rlyMGmxL9OZQ/exec";

const EMPTY_DATA = {
  resume: [],
  music: [],
  poems: [],
  videos: [],
  notes: [],
  book: [],
  contacts: [],
  comments: [],
  pending_comments: [],
  all_comments: [],
  messages: [],
  daily_stats: [],
  stats: [],
  profile: {}
};

module.exports = async function () {
  try {
    const res = await fetch(API_URL, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" }
    });
    if (!res.ok) return EMPTY_DATA;
    const json = await res.json();
    if (json && json.ok && json.data) {
      return { ...EMPTY_DATA, ...json.data };
    }
    return EMPTY_DATA;
  } catch (err) {
    console.warn("[siteData] Could not prefetch live API data:", err.message);
    return EMPTY_DATA;
  }
};
