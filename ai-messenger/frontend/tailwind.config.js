/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        whatsapp: {
          green: "#00a884",
          dark: "#075e54",
          teal: "#128c7e",
          chatbg: "#0b141a",
          panel: "#202c33",
          panelLight: "#f0f2f5",
          bubbleOut: "#005c4b",
          bubbleIn: "#202c33",
        },
      },
    },
  },
  plugins: [],
};
