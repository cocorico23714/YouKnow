import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        paper: "#FFFFFF",
        "paper-soft": "#FAF9F5",
        ink: "#16161A",
        "ink-secondary": "#5B5A55",
        "ink-muted": "#8B8A84",
        line: "#E9E7DE",
        "line-strong": "#D6D3C6",
        accent: "#1D7A8C",
        "accent-soft": "#E4F3F5",
        // Couleurs sémantiques pour les verdicts du registre de scénarios —
        // tons volontairement assourdis (pas les verts/rouges Tailwind par
        // défaut) pour rester dans la même famille que le reste du site.
        success: "#2F7D5B",
        "success-soft": "#E3F3EA",
        danger: "#B23A34",
        "danger-soft": "#FBEAE8"
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;