// src/theme.js
import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    background: {
      default: "#f8fafc",
      paper: "#ffffff",
    },
    primary: {
      main: "#4f0d5f", // ฟ้าเข้มแบบ Modern
    },
    secondary: {
      main: "#7c3aed",
    },
    warning: {
      main: "#ea580c", // สีส้มสำหรับ LED 1
    },
    success: {
      main: "#16a34a", // สีเขียวสำหรับ LED 2
    },
    info: {
      main: "#0284c7", // สีฟ้าสำหรับ LED 3
    },
    text: {
      primary: "#0f172a",
      secondary: "#64748b",
    },
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: '"Kanit", "Inter", sans-serif',
  },
});

export default theme;
