// src/components/ui/ProjectHeaderCard.jsx
import React from "react";
import { Card, CardContent, Typography } from "@mui/material";

export default function ProjectHeaderCard() {
  return (
    <Card
      elevation={3}
      sx={{
        position: "absolute",
        top: 20,
        left: 20,
        zIndex: 10,
        backdropFilter: "blur(12px)",
        backgroundColor: "rgba(255, 255, 255, 0.85)",
      }}
    >
      <CardContent sx={{ p: "16px !important" }}>
        <Typography variant="h6" fontWeight="bold" color="primary">
          V-Room IoT Project
        </Typography>
        <Typography variant="body2" color="text.secondary">
          JuniorG4ME • React + MUI + MQTT
        </Typography>
      </CardContent>
    </Card>
  );
}
