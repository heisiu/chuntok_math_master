/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",   // 這行一定要加！
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}