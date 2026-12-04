import React from "react";
import { Dialog, DialogTitle, DialogContent, IconButton, Box, Typography, Stack, Button, Divider } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import TuneIcon from "@mui/icons-material/Tune";
import { useSettings } from "../../context/SettingsContext";

export default function SystemSettingsDialog({ open, onClose }) {
  const { language, setLanguage, accentId, setAccentId, accents, t } = useSettings();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 0,
          backgroundImage: "linear-gradient(160deg, rgba(22,22,25,0.98) 0%, rgba(11,11,13,0.98) 100%)",
          border: "1px solid rgba(var(--accent-rgb), 0.45)",
          boxShadow: "0 12px 40px rgba(0,0,0,0.75), 0 0 24px rgba(var(--accent-rgb), 0.18)",
        },
      }}
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, pr: 6, py: 1.5 }}>
        <TuneIcon sx={{ color: "primary.main", fontSize: 20 }} />
        <Typography sx={{ fontWeight: 800, letterSpacing: "1px", fontSize: 14, color: "#f5f5f5" }}>
          {t("systemSettings")}
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ position: "absolute", right: 10, top: 10, color: "text.secondary", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 0 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <Divider sx={{ borderColor: "rgba(var(--accent-rgb), 0.2)" }} />
      <DialogContent sx={{ pt: 2.2, pb: 2.5 }}>
        <Typography sx={{ fontSize: 10, fontWeight: 800, letterSpacing: "1px", color: "text.secondary", mb: 1 }}>
          {t("language").toUpperCase()}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 2.5 }}>
          {[
            { id: "th", label: t("thai") },
            { id: "en", label: t("english") },
          ].map((opt) => {
            const active = language === opt.id;
            return (
              <Button
                key={opt.id}
                onClick={() => setLanguage(opt.id)}
                sx={{
                  flex: 1,
                  py: 0.9,
                  borderRadius: 0,
                  fontSize: 11,
                  fontWeight: 800,
                  color: active ? "#0b0b0d" : "#d4d4d8",
                  backgroundColor: active ? "primary.main" : "rgba(255,255,255,0.02)",
                  border: "1px solid",
                  borderColor: active ? "primary.main" : "rgba(255,255,255,0.12)",
                  boxShadow: active ? "0 0 14px rgba(var(--accent-rgb), 0.35)" : "none",
                  "&:hover": { backgroundColor: active ? "primary.light" : "rgba(var(--accent-rgb), 0.12)", borderColor: "primary.main" },
                }}
              >
                {opt.label}
              </Button>
            );
          })}
        </Stack>

        <Typography sx={{ fontSize: 10, fontWeight: 800, letterSpacing: "1px", color: "text.secondary", mb: 1 }}>
          {t("themeColor").toUpperCase()}
        </Typography>
        <Stack spacing={0.8}>
          {accents.map((a) => {
            const active = accentId === a.id;
            return (
              <Box
                key={a.id}
                onClick={() => setAccentId(a.id)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.2,
                  px: 1.2,
                  py: 0.9,
                  cursor: "pointer",
                  border: "1px solid",
                  borderColor: active ? a.main : "rgba(255,255,255,0.1)",
                  backgroundColor: active ? `rgba(${a.rgb}, 0.12)` : "rgba(255,255,255,0.015)",
                  boxShadow: active ? `inset 0 0 0 1px rgba(${a.rgb}, 0.25), 0 0 12px rgba(${a.rgb}, 0.12)` : "none",
                  transition: "all 0.2s ease",
                  "&:hover": { borderColor: a.main, backgroundColor: `rgba(${a.rgb}, 0.08)` },
                }}
              >
                <Box sx={{ width: 18, height: 18, background: `linear-gradient(135deg, ${a.light}, ${a.main})`, border: "1px solid rgba(255,255,255,0.25)", boxShadow: `0 0 10px rgba(${a.rgb}, 0.45)` }} />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#f5f5f5", lineHeight: 1.2 }}>
                    {a.name[language] || a.name.en}
                  </Typography>
                  <Typography sx={{ fontSize: 9, color: "text.secondary", letterSpacing: "0.4px" }}>{a.main.toUpperCase()}</Typography>
                </Box>
                <Box sx={{ width: 10, height: 10, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.35)", backgroundColor: active ? a.main : "transparent", boxShadow: active ? `0 0 8px ${a.main}` : "none" }} />
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
