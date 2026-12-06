// src/components/ui/theme.js
// Gaming HUD theme: ดำแดง Escapium + Neon glow + Tech corners
import { createTheme } from "@mui/material/styles";

// Keep in sync with ACCENT_THEMES in src/context/SettingsContext.jsx
const ACCENT_PRESETS = {
  red: {
    main: "#e11d2e",
    light: "#ff4d5a",
    dark: "#8b0f1c",
    rgb: "225, 29, 46",
  },
  orange: {
    main: "#ea580c",
    light: "#fb923c",
    dark: "#9a3412",
    rgb: "234, 88, 12",
  },
  green: {
    main: "#10b981",
    light: "#34d399",
    dark: "#065f46",
    rgb: "16, 185, 129",
  },
  mono: {
    main: "#e4e4e7",
    light: "#ffffff",
    dark: "#71717a",
    rgb: "228, 228, 231",
  },
  purple: {
    main: "#9333ea",
    light: "#c084fc",
    dark: "#581c87",
    rgb: "147, 51, 234",
  },
};

export const createAppTheme = (accentId = "red") => {
  const accent = ACCENT_PRESETS[accentId] || ACCENT_PRESETS.red;

  const ESC = {
    bg: "#0b0b0d",
    paper: "#131316",
    glass: "rgba(18, 18, 20, 0.92)",
    border: `rgba(${accent.rgb}, 0.45)`,
    shadow: `0 8px 32px rgba(0, 0, 0, 0.7), 0 0 15px rgba(${accent.rgb}, 0.18)`,
    red: accent.main,
    redLight: accent.light,
    redDark: accent.dark,
  };

  return createTheme({
    palette: {
      mode: "dark",
      background: {
        default: ESC.bg,
        paper: ESC.paper,
      },
      primary: {
        main: ESC.red,
        light: ESC.redLight,
        dark: ESC.redDark,
      },
      secondary: {
        main: ESC.redLight,
        light: accent.light,
        dark: accent.dark,
      },
      warning: {
        main: "#f59e0b",
      },
      success: {
        main: "#10b981",
      },
      info: {
        main: "#38bdf8",
      },
      text: {
        primary: "#f5f5f5",
        secondary: "#a3a3a3",
      },
    },
    shape: {
      borderRadius: 0,
    },
    typography: {
      fontFamily: '"Chakra Petch", "Kanit", sans-serif',
      h6: {
        letterSpacing: "1px",
        fontWeight: 700,
      },
      subtitle1: {
        letterSpacing: "1px",
        fontWeight: 700,
      },
      subtitle2: {
        letterSpacing: "1.2px",
        fontWeight: 700,
      },
      caption: {
        letterSpacing: "0.4px",
      },
      button: {
        letterSpacing: "1.2px",
        fontWeight: 700,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: ESC.bg,
            color: "#f5f5f5",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage:
              "linear-gradient(160deg, rgba(22, 22, 25, 0.96) 0%, rgba(11, 11, 13, 0.97) 100%)",
            backgroundColor: "transparent",
            border: `1px solid rgba(${accent.rgb}, 0.32)`,
            boxShadow: `0 8px 32px rgba(0, 0, 0, 0.7), 0 0 18px rgba(${accent.rgb}, 0.12)`,
            backdropFilter: "blur(16px)",
            borderRadius: 0,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage:
              "linear-gradient(160deg, rgba(22, 22, 25, 0.96) 0%, rgba(11, 11, 13, 0.97) 100%)",
            backgroundColor: "transparent",
            border: `1px solid rgba(${accent.rgb}, 0.32)`,
            boxShadow: `0 8px 32px rgba(0, 0, 0, 0.7), 0 0 18px rgba(${accent.rgb}, 0.12)`,
            backdropFilter: "blur(16px)",
            borderRadius: 0,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 0,
            textTransform: "none",
            fontWeight: 700,
            transition: "all 0.25s ease",
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 0,
            fontWeight: 700,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            borderRadius: 0,
            textTransform: "none",
            fontWeight: 700,
            letterSpacing: "1.2px",
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            "& .MuiOutlinedInput-root": {
              borderRadius: 0,
              backgroundColor: "rgba(10, 10, 12, 0.7)",
              "& fieldset": {
                borderColor: ESC.border,
              },
              "&:hover fieldset": {
                borderColor: ESC.red,
              },
              "&.Mui-focused fieldset": {
                borderColor: ESC.red,
                boxShadow: `0 0 12px rgba(${accent.rgb}, 0.25)`,
              },
            },
            "& .MuiInputLabel-root": {
              color: "#a3a3a3",
            },
            "& .MuiInputLabel-root.Mui-focused": {
              color: ESC.redLight,
            },
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: `rgba(${accent.rgb}, 0.18)`,
            background: `linear-gradient(90deg, rgba(${accent.rgb}, 0.35), rgba(${accent.rgb}, 0.05))`,
            height: 1,
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            borderRadius: 0,
            backgroundColor: "#101010",
            border: `1px solid ${ESC.border}`,
            color: "#f5f5f5",
            boxShadow: `0 0 12px rgba(${accent.rgb}, 0.25)`,
          },
        },
      },
    },
  });
};

export default createAppTheme;
