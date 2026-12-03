/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Arial", "Helvetica Neue", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 60px rgba(67, 16, 38, .09)",
      },
    },
  },
  plugins: [],
};
