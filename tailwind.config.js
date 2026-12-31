/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.njk", "./404.njk", "./*-page.njk", "./_includes/*.njk", "./assets/app.js"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Vazirmatn", "sans-serif"]
      },
      colors: {
        forest: {
          50: "#f2f6f4",
          100: "#e3ede8",
          200: "#c7dcd2",
          700: "#16443d",
          800: "#10352f",
          900: "#0d2b27",
          950: "#071917"
        }
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(13, 43, 39, 0.10)",
        "soft-lg": "0 20px 45px -16px rgba(13, 43, 39, 0.18)"
      }
    }
  },
  plugins: []
};
