const API_URL =
  "https://script.google.com/macros/s/AKfycbymm-pXFjkeSM4dLrL9VOTdf8ii4b2J7py4qZY_A9RA1AG1usrYVms5v6rlyMGmxL9OZQ/exec";

const PUBLIC_ARRAY_FIELDS = [
  "resume",
  "music",
  "poems",
  "videos",
  "notes",
  "book",
  "contacts",
  "comments",
  "stats"
];

const PUBLIC_PROFILE_FIELDS = ["name", "bio", "tags", "avatar_url", "resume_pdf_url"];

function fail(message) {
  throw new Error("[siteData] " + message + " Refusing to build an empty or invalid site snapshot.");
}

module.exports = async function () {
  let res;
  try {
    res = await fetch(API_URL, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" }
    });
  } catch (err) {
    fail("Public API request failed: " + err.message + ".");
  }

  if (!res.ok) fail("Public API returned HTTP " + res.status + ".");

  let json;
  try {
    json = await res.json();
  } catch (err) {
    fail("Public API did not return valid JSON.");
  }

  if (!json || json.ok !== true || !json.data || typeof json.data !== "object" || Array.isArray(json.data)) {
    fail("Public API payload has an unexpected shape.");
  }

  const data = {};
  for (const field of PUBLIC_ARRAY_FIELDS) {
    const value = json.data[field];
    if (value === undefined) {
      data[field] = [];
    } else if (Array.isArray(value)) {
      data[field] = value;
    } else {
      fail("Public API field \"" + field + "\" is not an array.");
    }
  }

  const rawProfile = json.data.profile;
  if (rawProfile !== undefined && (!rawProfile || typeof rawProfile !== "object" || Array.isArray(rawProfile))) {
    fail("Public API field \"profile\" is not an object.");
  }
  data.profile = {};
  for (const field of PUBLIC_PROFILE_FIELDS) {
    if (rawProfile && typeof rawProfile[field] === "string") {
      data.profile[field] = rawProfile[field];
    }
  }

  const contentCount = PUBLIC_ARRAY_FIELDS.reduce((sum, field) => sum + data[field].length, 0);
  if (contentCount === 0 && !data.profile.name) {
    fail("Public API payload is empty.");
  }

  // Preserve the shape templates/app.js expect, without embedding private data.
  data.pending_comments = [];
  data.all_comments = [];
  data.messages = [];
  data.daily_stats = [];

  return data;
};
