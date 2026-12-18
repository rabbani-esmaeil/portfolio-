/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.njk", "./assets/app.js"],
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
      }
    }
  },
  plugins: []
};
