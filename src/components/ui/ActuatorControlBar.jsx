// src/components/ui/ActuatorControlBar.jsx
import React from "react";
import { Paper, Stack, Button } from "@mui/material";
import LightbulbIcon from "@mui/icons-material/Lightbulb";

export default function ActuatorControlBar({ leds, onToggleLED }) {
  return (
    <Paper
      elevation={4}
      sx={{
        position: "absolute",
        bottom: 30,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10,
        padding: "12px 24px",
        borderRadius: "50px",
        backdropFilter: "blur(12px)",
        backgroundColor: "rgba(255, 255, 255, 0.88)",
      }}
    >
      <Stack direction="row" spacing={2}>
        <Button
          variant={leds[1] ? "contained" : "outlined"}
          color="warning"
          startIcon={<LightbulbIcon />}
          onClick={() => onToggleLED(1)}
          sx={{ borderRadius: "20px" }}
        >
          Main Ceiling (L1)
        </Button>
        <Button
          variant={leds[2] ? "contained" : "outlined"}
          color="success"
          startIcon={<LightbulbIcon />}
          onClick={() => onToggleLED(2)}
          sx={{ borderRadius: "20px" }}
        >
          Desk Accent (L2)
        </Button>
        <Button
          variant={leds[3] ? "contained" : "outlined"}
          color="info"
          startIcon={<LightbulbIcon />}
          onClick={() => onToggleLED(3)}
          sx={{ borderRadius: "20px" }}
        >
          Bedside Lamp (L3)
        </Button>
      </Stack>
    </Paper>
  );
}
