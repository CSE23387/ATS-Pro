/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class", // light is the default; "dark" class on <html> switches to the dark theme
  theme: {
    extend: {
      fontFamily: {
        // System fonts: fast, familiar, nothing to download
        sans: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "Consolas", "Menlo", "monospace"],
      },
      colors: {
        // Every colour reads a CSS variable (index.css), so light and dark themes switch automatically
        brand: {
          DEFAULT: "rgb(var(--brand) / <alpha-value>)",
          2: "rgb(var(--brand2) / <alpha-value>)",
          dark: "#004182",
        },
        // Older class names kept so existing components still work; they map to calm blues and slate
        neon: {
          cyan: "rgb(var(--brand) / <alpha-value>)",
          violet: "rgb(var(--brand2) / <alpha-value>)",
          pink: "rgb(var(--slate) / <alpha-value>)",
        },
        band: {
          red: "rgb(var(--red) / <alpha-value>)",
          amber: "rgb(var(--amber) / <alpha-value>)",
          teal: "rgb(var(--teal) / <alpha-value>)",
          green: "rgb(var(--green) / <alpha-value>)",
        },
      },
      boxShadow: {
        glow: "0 0 0 2px rgb(var(--brand) / 0.55)", // plain blue focus ring (old name kept)
        glowv: "0 0 0 2px rgb(var(--brand2) / 0.45)",
        card: "0 1px 2px rgba(0,0,0,0.06)",
        lift: "0 8px 24px rgb(var(--brand) / 0.12)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
        scan: { "0%": { top: "0%" }, "50%": { top: "96%" }, "100%": { top: "0%" } },
        fadeUp: { "0%": { opacity: 0, transform: "translateY(10px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        scan: "scan 1.8s ease-in-out infinite",
        "fade-up": "fadeUp 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};