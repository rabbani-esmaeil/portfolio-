module.exports = function (eleventyConfig) {
  eleventyConfig.addGlobalData("buildVersion", () => Date.now().toString(36));
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("uploads");
  eleventyConfig.addPassthroughCopy("profile.jpg");
  eleventyConfig.addPassthroughCopy("avatar.png");
  eleventyConfig.addPassthroughCopy("CNAME");
  eleventyConfig.addPassthroughCopy("robots.txt");

  eleventyConfig.addFilter("safeJson", function (value) {
    return JSON.stringify(value || {}).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  });

  eleventyConfig.addFilter("localImage", function (value) {
    const match = String(value || "").match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]+)/);
    return match ? "/assets/images/" + match[1] + ".webp" : value;
  });

  // Embeddable player URL for a video page, mirroring getVideoPlayerHtml
  // in assets/app.js. Returns "" when the source cannot be embedded, so
  // the template can fall back to a plain outbound link.
  eleventyConfig.addFilter("videoEmbedUrl", function (value) {
    const url = String(value || "").trim();
    const aparat = url.match(/aparat\.com\/(?:v\/|video\/video\/embed\/videohash\/)([a-zA-Z0-9_-]+)/);
    if (aparat) return "https://www.aparat.com/video/video/embed/videohash/" + aparat[1] + "/vt/frame";
    const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (youtube) return "https://www.youtube.com/embed/" + youtube[1];
    const drive = url.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
    if (url.includes("drive.google.com") && drive) {
      return "https://drive.google.com/file/d/" + drive[1] + "/preview";
    }
    return "";
  });

  // First paragraph of a text, for meta descriptions.
  eleventyConfig.addFilter("firstParagraph", function (value) {
    return String(value || "").split(/\r?\n\s*\r?\n/)[0].trim();
  });

  // Human Persian date for detail pages. Data arrives in three shapes:
  // already-Persian strings («۱۴ آذر ۱۴۰۵», passed through), ISO-like strings
  // whose Y/M/D are already Jalali («1405-09-13T20:34:16.000Z» -> «۱۳ آذر ۱۴۰۵»),
  // and Gregorian ISO dates (converted with the fa-IR calendar).
  eleventyConfig.addFilter("faDate", function (value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    const faDigits = s => String(s).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
    // Bare year (book pages): just Persian digits.
    if (/^\d{4}$/.test(raw)) return faDigits(raw);
    const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/);
    if (!iso) return raw;
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (year > 1300 && year < 1500) {
      const months = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
      if (month < 1 || month > 12 || day < 1 || day > 31) return raw;
      return faDigits(day) + " " + months[month - 1] + " " + faDigits(year);
    }
    if (year > 1900) {
      const date = new Date(Date.UTC(year, month - 1, day));
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat("fa-IR", {
          day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
        }).format(date);
      }
    }
    return raw;
  });

  eleventyConfig.addFilter("splitLines", function (value) {
    return String(value || "")
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
  });

  return {
    dir: {
      input: ".",
      output: "_site"
    }
  };
};
