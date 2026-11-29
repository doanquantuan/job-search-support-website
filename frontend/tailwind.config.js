import daisyui from "daisyui";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      colors: {
        // Hệ màu "Petrol & Saffron" — Jobloria
        mist: "#F4F6F5",
        surface: "#FFFFFF",
        line: {
          DEFAULT: "#DDE3E1",
          strong: "#C3CCC9",
        },
        ink: {
          DEFAULT: "#11201F",
          soft: "#4A5957",
          faint: "#6E7C7A",
        },
        petrol: {
          50: "#EEF6F6",
          100: "#DCEEEE",
          600: "#146A70",
          700: "#0E4D52",
          800: "#0A3A3E",
        },
        saffron: {
          100: "#FCEFD0",
          500: "#F2A71B",
          600: "#D98E0A",
        },
        danger: {
          bg: "#FBE9E5",
          DEFAULT: "#B3402F",
        },
        status: {
          applied: "#6E7C7A",
          viewed: "#4F7A93",
          reviewing: "#C98A0D",
          interview: "#146A70",
          hired: "#2E7D32",
          rejected: "#B3402F",
        },
        // Tương thích ngược với các lớp cũ để không lộ màu kem/vàng chanh/xanh dương
        paper: {
          DEFAULT: "#F4F6F5",
          raised: "#FFFFFF",
        },
        marker: "#F2A71B",
        signal: "#B3402F",
        border: "#DDE3E1",
        input: "#C3CCC9",
        ring: "#146A70",
        background: "#F4F6F5",
        foreground: "#11201F",
        brand: {
          navy: "#0A3A3E",
          ocean: "#0E4D52",
          sky: "#EEF6F6",
          ice: "#F4F6F5",
        },
        primary: {
          DEFAULT: "#0E4D52",
          foreground: "#FFFFFF",
          50: "#EEF6F6",
          100: "#DCEEEE",
          200: "#B8DCDC",
          300: "#8EC3C4",
          400: "#549DA0",
          500: "#146A70",
          600: "#0E4D52",
          700: "#0A3A3E",
          800: "#082C2F",
          900: "#051F21",
        },
        secondary: {
          DEFAULT: "#F2A71B",
          foreground: "#11201F",
        },
        destructive: {
          DEFAULT: "#B3402F",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#F4F6F5",
          foreground: "#4A5957",
        },
        accent: {
          DEFAULT: "#146A70",
          foreground: "#FFFFFF",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#11201F",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#11201F",
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        control: "8px",
        surface: "12px",
        tag: "6px",
        tile: "10px",
        DEFAULT: "8px",
        sm: "6px",
        md: "8px",
        lg: "12px",
      },
      boxShadow: {
        pop: "0 10px 28px -14px rgba(17,32,31,.35)",
        float: "0 10px 28px -14px rgba(17,32,31,.35)",
      },
      maxWidth: {
        page: "1200px",
        prose: "68ch",
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        jobloria: {
          primary: "#0E4D52",
          "primary-content": "#FFFFFF",
          secondary: "#F2A71B",
          "secondary-content": "#11201F",
          accent: "#146A70",
          "accent-content": "#FFFFFF",
          neutral: "#11201F",
          "neutral-content": "#FFFFFF",
          "base-100": "#FFFFFF",
          "base-200": "#F4F6F5",
          "base-300": "#DDE3E1",
          "base-content": "#11201F",
          info: "#4F7A93",
          success: "#2E7D32",
          warning: "#C98A0D",
          error: "#B3402F",
          "--rounded-box": "0.75rem",
          "--rounded-btn": "0.5rem",
          "--rounded-badge": "0.375rem",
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
