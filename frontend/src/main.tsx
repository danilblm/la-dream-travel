import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App";

// Identité visuelle : bleu canard (confiance) + orange coucher de soleil (voyage)
const theme = createTheme({
  palette: {
    primary: { main: "#0b5d6b" },
    secondary: { main: "#e8833a", contrastText: "#fff" },
    background: { default: "#f6f8fa" },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, Arial, sans-serif',
    button: { textTransform: "none", fontWeight: 600 },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
