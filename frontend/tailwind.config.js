import daisyui from "daisyui";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1232px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', "system-ui", "sans-serif"],
        mono: ['"Be Vietnam Pro"', "system-ui", "sans-serif"],
      },
      colors: {
        // Jobloria Nordic Petrol Palette (FINN.no inspired):
        // Xanh Biển Bắc Petrol (#004E64 / #006D87) + Vàng Hổ Phách (#D98218) + Xám Băng (#F4F7F9)
        canvas: "#F4F7F9",
        surface: {
          DEFAULT: "#FFFFFF",
          subtle: "#F7FAFB",
          tint: "#EFF6F8",
        },
        paper: {
          DEFAULT: "#F4F7F9",
          raised: "#FFFFFF",
        },
        line: {
          DEFAULT: "#D5E2E7",
          subtle: "#EBF2F5",
        },
        ink: {
          DEFAULT: "#152329",
          soft: "#465860",
          faint: "#6A7C85",
        },
        brand: {
          navy: "#003B4C",
          navyDark: "#00222C",
          ocean: "#004E64",
          blue: "#005F78",
          blueHover: "#004457",
          blueSoft: "#EFF6F8",
          sky: "#006D87",
          ice: "#F4F7F9",
        },
        cta: {
          DEFAULT: "#D98218",
          hover: "#BF6F0E",
          text: "#C97310",
          soft: "#FEF5E7",
        },
        marker: "#D98218",
        signal: "#C83E2B",
        status: {
          applied: "#64748B",
          viewed: "#006D87",
          reviewing: "#D98218",
          interview: "#0F766E",
          hired: "#1E7B44",
          rejected: "#C83E2B",
        },
        border: "#D5E2E7",
        input: "#C4D4DB",
        ring: "#005F78",
        background: "#F4F7F9",
        foreground: "#152329",
        primary: {
          DEFAULT: "#005F78",
          foreground: "#FFFFFF",
          50: "#EFF6F8",
          100: "#DCECF1",
          200: "#B8D7E2",
          300: "#85BACE",
          400: "#4094B0",
          500: "#006D87",
          600: "#005F78",
          700: "#004E64",
          800: "#003B4C",
          900: "#00222C",
        },
        secondary: {
          DEFAULT: "#D98218",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#C83E2B",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#EBF2F5",
          foreground: "#465860",
        },
        accent: {
          DEFAULT: "#D98218",
          foreground: "#FFFFFF",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#152329",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#152329",
        },
      },
      borderRadius: {
        DEFAULT: "4px",
        sm: "4px",
        md: "4px",
        lg: "4px",
        xl: "4px",
      },
      boxShadow: {
        float: "0 10px 25px -5px rgba(0, 34, 44, 0.14), 0 4px 10px -4px rgba(0, 34, 44, 0.08)",
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        joblink: {
          primary: "#005F78",
          "primary-content": "#FFFFFF",
          secondary: "#D98218",
          "secondary-content": "#FFFFFF",
          accent: "#D98218",
          "accent-content": "#FFFFFF",
          neutral: "#003B4C",
          "neutral-content": "#FFFFFF",
          "base-100": "#FFFFFF",
          "base-200": "#F4F7F9",
          "base-300": "#D5E2E7",
          "base-content": "#152329",
          info: "#006D87",
          success: "#1E7B44",
          warning: "#D98218",
          error: "#C83E2B",
          "--rounded-box": "0.25rem",
          "--rounded-btn": "0.25rem",
          "--rounded-badge": "0.25rem",
          "--btn-focus-scale": "1",
          "--animation-btn": "0",
          "--animation-input": "0",
          "--border-btn": "1px",
        },
      },
    ],
    darkTheme: false,
    logs: false,
  },
};
