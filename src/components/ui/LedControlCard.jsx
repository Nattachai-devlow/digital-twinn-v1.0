// src/components/ui/LedControlCard.jsx
import React from "react";
import { Card, CardContent, Typography, Stack, Box } from "@mui/material";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";

import { LED_DEVICES, ROOM_LEDS } from "../overview/floorPlanData";

export default function LedControlCard({
  room,
  leds,
  onToggleLED,
  top = 124,
  inline = false,
}) {
  const ledIds = ROOM_LEDS[room.id] || [];
  const onCount = ledIds.filter((id) => Boolean(leds?.[id])).length;

  return (
    <Card
      className={`hud-frame hud-sweep header-entry led-control-card${
        onCount ? " led-card-active" : ""
      }`}
      elevation={0}
      sx={{
        position: inline ? "relative" : "absolute",
        top: inline ? undefined : top,
        left: inline ? undefined : 16,
        width: inline ? 360 : 264,
        flexShrink: 0,
        zIndex: 10,
        borderRadius: 0,
      }}
    >
      <div className="led-ambient" />
      <div className="sweep-line" />
      <CardContent
        sx={{
          p: "14px !important",
          "&:last-child": { pb: "14px !important" },
          position: "relative",
          zIndex: 1,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Stack direction="row" alignItems="center" spacing={0.8}>
            <PowerSettingsNewIcon
              sx={{
                fontSize: 18,
                color: "primary.light",
                filter: "drop-shadow(0 0 6px rgba(var(--accent-light-rgb), 0.55))",
              }}
            />
            <Typography
              variant="subtitle2"
              fontWeight={800}
              letterSpacing="1.2px"
              className="hud-title"
              sx={{ fontSize: 12 }}
            >
              LED CONTROL
            </Typography>
          </Stack>
          <Box className={`led-count${onCount ? " led-count-active" : ""}`}>
            {onCount}/{ledIds.length} ON
          </Box>
        </Stack>

        <Typography
          variant="caption"
          color="text.secondary"
          letterSpacing="1px"
          sx={{ display: "block", mt: 0.5, mb: 1.25, fontSize: 9 }}
        >
          {room.name.toUpperCase()} · 2D BULB ARRAY
        </Typography>

        <Stack spacing={0.75}>
          {ledIds.map((id) => {
            const info = LED_DEVICES[id];
            const isOn = Boolean(leds?.[id]);
            return (
              <Box
                key={id}
                component="button"
                type="button"
                aria-pressed={isOn}
                onClick={() => onToggleLED(id)}
                className={`led-row${isOn ? " led-row-on" : ""}`}
              >
                <Box className="led-bulb2d">
                  <Box className="led-rays" />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography className="led-row-name" noWrap>
                    LED {id} · {info.label}
                  </Typography>
                  <Typography className="led-row-status">
                    {isOn ? "ENERGIZED" : "STANDBY"}
                  </Typography>
                </Box>
                <Box className="led-code">{info.code}</Box>
              </Box>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
