/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        datepe: {
          50: "#FFF1F3",
          100: "#FFE4E8",
          200: "#FECDD6",
          500: "#FF385C",
          600: "#E11D48",
          700: "#BE123C",
        },
      },
    },
  },
  plugins: [],
};
