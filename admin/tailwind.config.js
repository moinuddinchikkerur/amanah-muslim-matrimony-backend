/** @type {import('tailwindcss').Config} */
export default {
  content: ["./admin/index.html", "./admin/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1d2528",
        mist: "#eef3f4",
        palm: "#1f7a66",
        saffron: "#d88a2d",
        rosewood: "#8f3f46"
      }
    }
  },
  plugins: []
};
