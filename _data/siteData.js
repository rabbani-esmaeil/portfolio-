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

// Drive-hosted images mirrored into assets/images at build time so visitors
// load them from this site's own domain instead of Google image hosting,
// which is slow or unreachable on some networks. Keep this list in sync
// with LOCAL_IMAGE_IDS in assets/app.js. Images are resized to at most
// 800px and converted to WebP at build time to keep the page light.
const LOCAL_IMAGE_IDS = [
  "19ClMDymTPxqgfqs6mqCyjYlEW8meqoo6",
  "1MQd18lm_-1V89Rf895wkgHPS1kakHn3o",
  "1Ul9SVWpLFZwcVycJ7SYe8BQb8zZljkb_",
  "1cLi5KV8V0HuoRJTxFCg_0MS0WvmPrnc4",
  "1pbOmHCqfF862PlUrUmCXYGzN_F8LKGY4",
  "1rtXYFMrKpsR1DLODrecaC7jfNI_q0ITX",
  "1ryG29eLD_kR0w7-WZosDw2_U8mVtGzSO",
  "1tFdOF-VGr6qW9J0nM9UhjAej7tUr5Akv",
  "1vGLzR2LOyZmNYWxcxrYbmzw5lGfpzmKH",
  "1vqth7KzxFS-DUrAPqRI9jZv14WQtKg06",
  "1xgMsyhDGs5nBDhbH5V07uQ07KBD-_J7w"
];

async function mirrorLocalImages() {
  const fs = require("fs");
  const path = require("path");
  // Write straight into the build output: Eleventy scans passthrough
  // copies before data files run, so mirroring into assets/ would be
  // copied too late. Eleventy does not clean _site, so these survive.
  const dir = path.join(__dirname, "..", "_site", "assets", "images");
  fs.mkdirSync(dir, { recursive: true });
  const sharp = require("sharp");
  await Promise.all(LOCAL_IMAGE_IDS.map(async (id) => {
    const dest = path.join(dir, id + ".webp");
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
    try {
      const res = await fetch("https://lh3.googleusercontent.com/d/" + id, {
        signal: AbortSignal.timeout(15000)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) throw new Error("empty response");
      const optimized = await sharp(buf)
        .rotate()
        .resize({ width: 800, height: 800, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
      fs.writeFileSync(dest, optimized);
    } catch (err) {
      // A missing mirror must not fail the whole build; that one image
      // may be broken until the next successful build mirrors it.
      console.warn("[siteData] Could not mirror image " + id + ": " + err.message);
    }
  }));
}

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

  await mirrorLocalImages();

  // Preserve the shape templates/app.js expect, without embedding private data.
  data.pending_comments = [];
  data.all_comments = [];
  data.messages = [];
  data.daily_stats = [];

  return data;
};
