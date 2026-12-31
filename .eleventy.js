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
