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
