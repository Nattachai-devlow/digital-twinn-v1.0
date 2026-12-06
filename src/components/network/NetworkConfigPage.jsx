import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import RouterIcon from "@mui/icons-material/Router";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import RefreshIcon from "@mui/icons-material/Refresh";
import SettingsEthernetIcon from "@mui/icons-material/SettingsEthernet";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";
import LanIcon from "@mui/icons-material/Lan";
import BoltIcon from "@mui/icons-material/Bolt";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";
import HistoryIcon from "@mui/icons-material/History";
import SpeedIcon from "@mui/icons-material/Speed";
import HubIcon from "@mui/icons-material/Hub";
import CloudSyncIcon from "@mui/icons-material/CloudSync";
import DnsIcon from "@mui/icons-material/Dns";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import {
  DEFAULT_CONTROLLER_URL,
  fetchAuditLogs,
  fetchDevices,
  fetchGlobalAuditLogs,
  fetchSites,
  fetchSwitchNetworks,
  fetchSwitchPorts,
  formatPortList,
  getSwitchSnapshot,
  maskToken,
  normalizeOmadaData,
  parsePortList,
  readTokenInfo,
  requestOmadaToken,
  writeTokenInfo,
} from "../../services/omadaApi";
import { pushAudit } from "../../hooks/auditLog";

function PanelHeader({ icon, title, sub, right }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
      {icon}
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="subtitle2"
          className="text-glow-soft"
          sx={{ fontSize: 12, letterSpacing: 1.6, lineHeight: 1.2 }}
        >
          {title}
        </Typography>
        {sub && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 10, letterSpacing: 0.6 }}
          >
            {sub}
          </Typography>
        )}
      </Box>
      <Box sx={{ flexGrow: 1 }} />
      {right}
    </Stack>
  );
}

function Metric({ label, value, color }) {
  return (
    <Box
      sx={{
        p: 1,
        border: "1px solid rgba(var(--accent-rgb),0.18)",
        background: "rgba(10,10,12,0.6)",
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 9 }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        className="data-readout"
        sx={{ fontSize: 12, fontWeight: 700, color: color || "#f5f5f5" }}
      >
        {value}
      </Typography>
    </Box>
  );
}

function SettingRow({ label, description, checked, onChange, disabled }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      sx={{ py: 0.75, borderBottom: "1px solid rgba(255,255,255,0.05)" }}
    >
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="body2" sx={{ fontSize: 11.5, fontWeight: 700 }}>
          {label}
        </Typography>
        {description && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 9.5 }}
          >
            {description}
          </Typography>
        )}
      </Box>
      <Switch
        size="small"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
    </Stack>
  );
}

function formatPortVlan(port) {
  if (port?.taggedVlans?.length) return `T ${port.taggedVlans.join(", ")}`;
  return `VLAN ${port?.vlan ?? "--"}`;
}

function SwitchFrontPanel({ ports, selectedPort, onSelect, source = "TEMPLATE" }) {
  const statusLeds = [
    { label: "PWR", className: "net-link-led" },
    { label: "SYS", className: "net-activity-led" },
    { label: "PoE", className: "net-poe-led" },
  ];

  return (
    <Box
      sx={{
        mt: 1.5,
        p: 2,
        display: "flex",
        alignItems: "stretch",
        gap: 2,
        overflowX: "auto",
        borderRadius: 1,
        border: "1px solid #3f3f46",
        background: "linear-gradient(180deg, #2c2c31 0%, #17171a 100%)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -12px 24px rgba(0,0,0,0.45), 0 14px 30px rgba(0,0,0,0.65)",
      }}
    >
      <Stack spacing={1.2} sx={{ justifyContent: "center", minWidth: 58 }}>
        {statusLeds.map((led) => (
          <Stack key={led.label} direction="row" alignItems="center" spacing={0.7}>
            <Box className={led.className} />
            <Typography
              className="data-readout"
              sx={{ fontSize: 8.5, color: "#a3a3a3" }}
            >
              {led.label}
            </Typography>
          </Stack>
        ))}
      </Stack>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        spacing={1}
        sx={{ flexGrow: 1, minWidth: 470, py: 0.5 }}
      >
        {ports.map((port) => {
          const active = selectedPort === port.id;
          const poeText =
            port.type === "PoE+" ? (port.poe ? "PoE ON" : "PoE OFF") : "UPLINK";
          return (
            <Tooltip
              key={port.id}
              title={`GE${port.id} · ${port.device} · ${port.link ? "UP" : "DOWN"} · ${formatPortVlan(port)} · ${poeText}`}
            >
              <ButtonBase
                onClick={() => onSelect(port.id)}
                sx={{
                  p: 0.6,
                  display: "block",
                  border: "1px solid transparent",
                  background: "transparent",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    borderColor: "rgba(var(--accent-rgb),0.45)",
                    background: "rgba(var(--accent-rgb),0.08)",
                  },
                }}
              >
                <Stack alignItems="center" spacing={0.5}>
                  <Box
                    className={`net-port-bay${active ? " is-selected" : ""}${
                      port.link ? "" : " is-down"
                    }`}
                  >
                    <Box
                      className={`net-port-status-led${
                        port.link ? "" : " is-down"
                      }`}
                    />
                  </Box>
                  <Typography
                    className="data-readout"
                    sx={{ fontSize: 9.5, fontWeight: 800, color: "#d4d4d8" }}
                  >
                    GE{port.id}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 7.2,
                      fontWeight: 800,
                      letterSpacing: 0.4,
                      color: port.poe ? "#fbbf24" : "#737373",
                    }}
                  >
                    {poeText}
                  </Typography>
                </Stack>
              </ButtonBase>
            </Tooltip>
          );
        })}
      </Stack>

      <Stack
        sx={{
          minWidth: 132,
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <Box sx={{ textAlign: "right" }}>
          <Typography
            sx={{ fontSize: 14, fontWeight: 900, letterSpacing: 2, color: "#e5e5e5" }}
          >
            Omada
          </Typography>
          <Typography
            className="data-readout"
            sx={{ fontSize: 10, color: "#a3a3a3" }}
          >
            ES206GPP V2.0
          </Typography>
          <Typography
            sx={{ fontSize: 7.5, color: "#737373", letterSpacing: 0.6 }}
          >
            6-PORT GIGABIT PoE+
          </Typography>
        </Box>
        <Chip
          label={source}
          size="small"
          sx={{
            fontSize: 8,
            height: 16,
            fontWeight: 800,
            color: source === "TEMPLATE" ? "#a3a3a3" : "#10b981",
            border: `1px solid ${
              source === "TEMPLATE" ? "#73737366" : "#10b98166"
            }`,
          }}
        />
      </Stack>
    </Box>
  );
}

function InfoTile({ icon, label, value, sub, color = "#f5f5f5", progress }) {
  return (
    <Box className="net-info-tile">
      <Stack direction="row" alignItems="center" spacing={0.8}>
        <Box sx={{ color, display: "flex" }}>{icon}</Box>
        <Typography
          className="data-readout"
          sx={{ fontSize: 9, fontWeight: 800, letterSpacing: 1, color: "#a3a3a3" }}
        >
          {label}
        </Typography>
      </Stack>
      <Typography
        className="data-readout"
        noWrap
        sx={{ fontSize: 17, fontWeight: 800, color, mt: 0.4 }}
      >
        {value}
      </Typography>
      {sub && (
        <Typography noWrap sx={{ fontSize: 9.5, color: "text.secondary" }}>
          {sub}
        </Typography>
      )}
      {typeof progress === "number" && (
        <LinearProgress
          variant="determinate"
          value={Math.max(0, Math.min(100, progress))}
          sx={{
            mt: 0.8,
            height: 4,
            backgroundColor: "rgba(255,255,255,0.06)",
            "& .MuiLinearProgress-bar": {
              backgroundColor: color,
              boxShadow: `0 0 8px ${color}88`,
            },
          }}
        />
      )}
    </Box>
  );
}

function PoeGauge({ used, budget, percent }) {
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const radius = 40;
  const length = Math.PI * radius;
  const dash = (pct / 100) * length;
  const tone = pct >= 85 ? "#ef4444" : "#ff6b78";

  return (
    <Box className="net-info-tile net-gauge-tile">
      <Stack direction="row" alignItems="center" spacing={0.8}>
        <BoltIcon sx={{ fontSize: 16, color: "primary.main" }} />
        <Typography
          className="data-readout"
          sx={{ fontSize: 9, fontWeight: 800, letterSpacing: 1, color: "#a3a3a3" }}
        >
          PoE LOAD
        </Typography>
      </Stack>

      <Box className="net-gauge-wrap">
        <svg className="net-gauge-svg" viewBox="0 0 100 58" aria-hidden="true">
          <path className="net-gauge-track" d="M 10 50 A 40 40 0 0 1 90 50" />
          <path
            className="net-gauge-arc"
            d="M 10 50 A 40 40 0 0 1 90 50"
            style={{ "--gauge-dash": dash, "--gauge-length": length }}
          />
        </svg>
        <Box className="net-gauge-readout">
          <Typography
            className="data-readout"
            sx={{ fontSize: 19, fontWeight: 800, color: tone, lineHeight: 1 }}
          >
            {used.toFixed(1)}
            <Typography component="span" sx={{ fontSize: 10, ml: 0.3 }}>
              W
            </Typography>
          </Typography>
          <Typography sx={{ fontSize: 8.5, color: "text.secondary" }}>
            {pct.toFixed(0)}% · {budget}W
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

function NetworkInfographic({
  device,
  ports,
  vlans,
  mode,
  liveMeta,
  sites,
  controllerDevices,
  onRefresh,
  onOpenAudit,
  syncing,
}) {
  const upPorts = ports.filter((p) => p.link);
  const poeUsed = ports
    .filter((p) => p.type === "PoE+" && p.link && p.poe)
    .reduce((sum, p) => sum + p.power, 0);
  const poePercent = Math.min(100, (poeUsed / device.poeBudget) * 100);
  const clients = upPorts.slice(0, 4);
  const source = liveMeta.source || mode.toUpperCase();

  return (
    <Paper className="hud-frame hud-sweep header-entry net-infographic" sx={{ p: 2 }}>
      <div className="sweep-line" />
      <PanelHeader
        icon={<HubIcon sx={{ fontSize: 20, color: "primary.main" }} />}
        title="NETWORK INFOGRAPHIC"
        sub={device.site || "Site Template"}
        right={
          <Stack direction="row" alignItems="center" spacing={0.8}>
            <Chip
              size="small"
              label={`${source} · ${liveMeta.syncedAt ? "SYNCED" : "LOCAL"}`}
              sx={{
                fontSize: 9,
                height: 20,
                fontWeight: 800,
                color: source === "TEMPLATE" ? "#a3a3a3" : "#10b981",
                border: `1px solid ${
                  source === "TEMPLATE" ? "#73737366" : "#10b98166"
                }`,
              }}
            />
            <Tooltip title="ดึงข้อมูลล่าสุดจาก Controller">
              <span>
                <IconButton
                  size="small"
                  onClick={onRefresh}
                  disabled={syncing}
                  sx={{
                    color: "primary.light",
                    border: "1px solid rgba(var(--accent-rgb),0.4)",
                  }}
                >
                  <CloudSyncIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="เปิด Audit Log">
              <IconButton size="small" onClick={onOpenAudit} sx={auditIconButtonSx}>
                <OpenInFullIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        }
      />

      <Box className="net-kpi-grid">
        <InfoTile
          icon={<DnsIcon sx={{ fontSize: 16 }} />}
          label="SITE"
          value={device.site || "--"}
          sub={`${sites.length || 1} site · ${controllerDevices.length || 1} device ใน Controller`}
        />
        <InfoTile
          icon={<SpeedIcon sx={{ fontSize: 16 }} />}
          label="PORTS UP"
          value={`${upPorts.length}/${ports.length}`}
          sub={`${upPorts.length ? upPorts.map((p) => `GE${p.id}`).join(" · ") : "ไม่มีลิงก์"}`}
          color="#10b981"
          progress={(upPorts.length / Math.max(1, ports.length)) * 100}
        />
        <PoeGauge
          used={poeUsed}
          budget={device.poeBudget}
          percent={poePercent}
        />
        <InfoTile
          icon={<HubIcon sx={{ fontSize: 16 }} />}
          label="VLAN GROUPS"
          value={vlans.length}
          sub={vlans.map((v) => `VLAN ${v.id}`).join(" · ")}
          color="#38bdf8"
        />
      </Box>

      <Divider sx={{ my: 1.5, borderColor: "rgba(var(--accent-rgb),0.18)" }} />

      <Box className="net-topo">
        <Box className="net-topo-node net-topo-server">
          <DnsIcon sx={{ fontSize: 22, color: "primary.main" }} />
          <Typography className="data-readout" sx={{ fontSize: 11, fontWeight: 800 }}>
            ALMALINUX SERVER
          </Typography>
          <Typography className="data-readout" sx={{ fontSize: 9.5, color: "text.secondary" }}>
            192.168.80.128
          </Typography>
          <Typography sx={{ fontSize: 8, color: "#737373", letterSpacing: 0.6 }}>
            TOKEN BROKER · :8055
          </Typography>
        </Box>

        <Box className="net-topo-line">
          <span />
        </Box>

        <Box className="net-topo-node net-topo-switch">
          <Stack direction="row" alignItems="center" spacing={1}>
            <HubIcon sx={{ fontSize: 26, color: "primary.main" }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                className="text-glow-soft"
                sx={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.8 }}
                noWrap
              >
                {device.alias}
              </Typography>
              <Typography className="data-readout" sx={{ fontSize: 9.5, color: "#a3a3a3" }}>
                {device.model} · {device.ip}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={0.6} sx={{ mt: 1, flexWrap: "wrap" }}>
            <Chip size="small" label={`${ports.length} PORTS`} sx={{ fontSize: 8, height: 17 }} />
            <Chip size="small" label="4× PoE+" sx={{ fontSize: 8, height: 17 }} />
            <Chip size="small" label={device.status} sx={{ fontSize: 8, height: 17 }} />
          </Stack>
        </Box>

        <Box className="net-topo-line">
          <span />
        </Box>

        <Stack className="net-topo-clients" spacing={0.7}>
          {clients.length ? (
            clients.map((port) => (
              <Box key={port.id} className="net-topo-client">
                <Box className="net-link-led" />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography noWrap sx={{ fontSize: 10, fontWeight: 700 }}>
                    {port.device}
                  </Typography>
                  <Typography className="data-readout" sx={{ fontSize: 8.5, color: "#a3a3a3" }}>
                    GE{port.id} · {port.speed} · {formatPortVlan(port)}
                  </Typography>
                </Box>
                <ArrowForwardIcon sx={{ fontSize: 13, color: "#737373" }} />
              </Box>
            ))
          ) : (
            <Box className="net-topo-client">
              <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                ไม่มีอุปกรณ์เชื่อมต่อ
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>

      {liveMeta.error && (
        <Alert severity="warning" sx={{ mt: 1.5, fontSize: 10.5, py: 0.4 }}>
          {liveMeta.error} — แสดงข้อมูล Site Template ล่าสุดแทน
        </Alert>
      )}
    </Paper>
  );
}

const AUDIT_LEVELS = {
  info: { color: "#38bdf8", label: "INFO" },
  warn: { color: "#f59e0b", label: "WARN" },
  alert: { color: "#ef4444", label: "ALERT" },
};

const auditIconButtonSx = {
  p: 0,
  borderRadius: 0,
  color: "primary.light",
  backgroundColor: "transparent",
  "&:hover": {
    backgroundColor: "transparent",
    color: "var(--accent-light)",
  },
};

function AuditRow({ entry, expanded }) {
  const meta = AUDIT_LEVELS[entry.level] || AUDIT_LEVELS.info;
  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      spacing={1}
      className="net-audit-row"
      sx={{ py: expanded ? 1 : 0.7 }}
    >
      <Typography
        className="data-readout"
        sx={{ fontSize: 9.5, color: "#a3a3a3", minWidth: 62, flexShrink: 0 }}
      >
        {entry.time}
      </Typography>
      <Chip
        size="small"
        label={meta.label}
        sx={{
          height: 17,
          fontSize: 8,
          fontWeight: 800,
          color: meta.color,
          border: `1px solid ${meta.color}66`,
          minWidth: 48,
        }}
      />
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography noWrap={!expanded} sx={{ fontSize: 10.5, fontWeight: 700 }}>
          {entry.message}
        </Typography>
        {expanded && (
          <Typography sx={{ fontSize: 10, color: "text.secondary", mt: 0.4 }}>
            {entry.detail}
          </Typography>
        )}
        <Typography noWrap sx={{ fontSize: 9, color: "text.disabled" }}>
          {entry.actor} · {entry.action} · {entry.target}
        </Typography>
      </Box>
    </Stack>
  );
}

function ControllerAuditLogPanel({ entries, source, scope, onExpand }) {
  return (
    <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
      <div className="sweep-line" />
      <PanelHeader
        icon={<HistoryIcon sx={{ fontSize: 20, color: "primary.main" }} />}
        title="CONTROLLER AUDIT LOG"
        sub={
          source === "NO CONTROLLER"
            ? "Still waiting for Controller data · กด REQUEST TOKEN แล้ว REFRESH"
            : `${scope === "controller" ? "Global controller log" : "Site log"} · ${entries.length} events`
        }
        right={
          <Tooltip title="ขยาย Audit Log">
            <IconButton size="small" onClick={onExpand} sx={auditIconButtonSx}>
              <OpenInFullIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        }
      />
      <Box className="net-audit-list">
        {entries.length ? (
          entries.slice(0, 6).map((entry) => <AuditRow key={entry.id} entry={entry} />)
        ) : (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 3 }}>
            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
              ยังไม่มี Audit Log จาก Omada Controller
            </Typography>
            <Typography sx={{ fontSize: 9.5, color: "text.disabled", mt: 0.4 }}>
              กด REFRESH หลังรับ Access Token ผ่าน PROXY หรือ LIVE
            </Typography>
          </Stack>
        )}
      </Box>
    </Paper>
  );
}

function ControllerAuditLogModal({
  open,
  entries,
  source,
  scope,
  onScopeChange,
  onClose,
  onRefresh,
  syncing,
}) {
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const shown = filter === "all" ? entries : entries.filter((e) => e.level === filter);

  return createPortal(
    <Box
      onClick={onClose}
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        backgroundColor: "rgba(4,2,3,0.84)",
        backdropFilter: "blur(10px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 1.5, md: 3 },
        animation: "fade-in-up 0.25s ease-out",
      }}
    >
      <Paper
        onClick={(e) => e.stopPropagation()}
        className="hud-frame hud-sweep"
        elevation={0}
        sx={{
          width: "min(1180px, 96vw)",
          height: "min(760px, 92vh)",
          borderRadius: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 24px 70px rgba(0,0,0,0.8), 0 0 34px rgba(var(--accent-rgb),0.22)",
        }}
      >
        <div className="sweep-line" />
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            px: 2,
            py: 1.25,
            borderBottom: "1px solid rgba(var(--accent-rgb),0.25)",
            flexShrink: 0,
          }}
        >
          <HistoryIcon sx={{ fontSize: 20, color: "primary.main" }} />
          <Typography variant="subtitle1" fontWeight={800} letterSpacing="1.5px" className="text-glow-soft">
            CONTROLLER AUDIT LOG
          </Typography>
          <Chip
            size="small"
            label={
              source === "NO CONTROLLER"
                ? "NO CONTROLLER DATA"
                : scope === "controller"
                ? "GLOBAL CONTROLLER"
                : "SITE CONTROLLER"
            }
            sx={{ fontSize: 9, height: 20, fontWeight: 800 }}
          />
          <Box sx={{ flexGrow: 1 }} />
          <Select
            size="small"
            value={scope}
            onChange={(e) => onScopeChange(e.target.value)}
            sx={{ fontSize: 11, minWidth: 160 }}
          >
            <MenuItem value="controller">CONTROLLER LOG</MenuItem>
            <MenuItem value="site">SITE LOG</MenuItem>
          </Select>
          <Select
            size="small"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            sx={{ fontSize: 11, minWidth: 130 }}
          >
            <MenuItem value="all">ALL EVENTS</MenuItem>
            <MenuItem value="info">INFO</MenuItem>
            <MenuItem value="warn">WARN</MenuItem>
            <MenuItem value="alert">ALERT</MenuItem>
          </Select>
          <Button
            size="small"
            variant="outlined"
            color="primary"
            startIcon={<CloudSyncIcon sx={{ fontSize: 14 }} />}
            onClick={onRefresh}
            disabled={syncing || source === "NO CONTROLLER"}
            sx={{ fontSize: 10, py: 0.35 }}
          >
            REFRESH
          </Button>
          <Tooltip title="ปิด (Esc)">
            <IconButton onClick={onClose} sx={auditIconButtonSx}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>

        <Box sx={{ flexGrow: 1, minHeight: 0, overflow: "auto", p: 2 }}>
          <TableContainer>
            <Table size="small" stickyHeader sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>TIME</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>LEVEL</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>ACTOR</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>EVENT</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>MESSAGE</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>TARGET</TableCell>
                  <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>IP</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((entry) => {
                  const meta = AUDIT_LEVELS[entry.level] || AUDIT_LEVELS.info;
                  return (
                    <TableRow key={entry.id} hover>
                      <TableCell className="data-readout" sx={{ fontSize: 9.5, whiteSpace: "nowrap" }}>
                        {entry.fullTime}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={meta.label}
                          sx={{
                            height: 17,
                            fontSize: 8,
                            fontWeight: 800,
                            color: meta.color,
                            border: `1px solid ${meta.color}66`,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: 10 }}>{entry.actor}</TableCell>
                      <TableCell sx={{ fontSize: 10 }}>{entry.action}</TableCell>
                      <TableCell sx={{ fontSize: 10, maxWidth: 360 }}>
                        <Typography sx={{ fontSize: 10, fontWeight: 700 }}>{entry.message}</Typography>
                        <Typography sx={{ fontSize: 9.5, color: "text.secondary" }}>
                          {entry.detail}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontSize: 10 }}>{entry.target}</TableCell>
                      <TableCell className="data-readout" sx={{ fontSize: 9.5 }}>
                        {entry.ip}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!shown.length && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ fontSize: 11, color: "text.secondary", py: 3 }}>
                      {!entries.length
                        ? "ยังไม่มี Audit Log จาก Omada Controller — กด REFRESH หลังรับ Access Token ผ่าน PROXY หรือ LIVE"
                        : "ไม่มี audit event ที่ตรงกับตัวกรอง"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>
    </Box>,
    document.body
  );
}

export default function NetworkConfigPage() {
  const demoSnapshot = useMemo(() => getSwitchSnapshot(), []);
  const [device, setDevice] = useState(demoSnapshot.device);
  const [ports, setPorts] = useState(demoSnapshot.ports);
  const [vlans, setVlans] = useState(demoSnapshot.vlans);
  const [settings, setSettings] = useState(demoSnapshot.settings);
  const [selectedPort, setSelectedPort] = useState(1);

  const [mode, setMode] = useState("proxy");
  const [auth, setAuth] = useState({
    controllerUrl: "/omada-api",
    omadaId: "",
    clientId: "",
    clientSecret: "",
  });
  const [showSecret, setShowSecret] = useState(false);
  const [tokenInfo, setTokenInfo] = useState(readTokenInfo);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [now, setNow] = useState(Date.now());

  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState("");
  const [controllerDevices, setControllerDevices] = useState([]);
  const [switchMac, setSwitchMac] = useState("");
  const [controllerLogs, setControllerLogs] = useState([]);
  const [liveMeta, setLiveMeta] = useState({
    source: "TEMPLATE",
    syncedAt: null,
    error: "",
  });
  const [syncing, setSyncing] = useState(false);
  const [auditExpanded, setAuditExpanded] = useState(false);
  const [auditScope, setAuditScope] = useState("controller");

  const [vlanDraft, setVlanDraft] = useState({
    id: "",
    name: "",
    subnet: "",
    tagged: "",
    untagged: "",
  });

  const [snack, setSnack] = useState("");
  const [snackSeverity, setSnackSeverity] = useState("success");

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    writeTokenInfo(tokenInfo);
  }, [tokenInfo]);

  const remaining = tokenInfo
    ? Math.max(0, Math.ceil((tokenInfo.expiresAt - now) / 60000))
    : 0;

  const poeUsed = ports
    .filter((p) => p.type === "PoE+" && p.link && p.poe)
    .reduce((sum, p) => sum + p.power, 0);
  const poePercent = Math.min(100, (poeUsed / (device.poeBudget || 65)) * 100);
  const selectedPortData = ports.find((p) => p.id === selectedPort) || ports[0];

  const auditSource = controllerLogs.length ? "OMADA" : "NO CONTROLLER";
  const auditEntries = controllerLogs;

  const notify = (message, severity = "success") => {
    setSnack(message);
    setSnackSeverity(severity);
  };

  const requireToken = () => {
    if (tokenInfo && remaining > 0) return true;
    notify("ต้องมี Access Token ที่ยังไม่หมดอายุก่อนใช้งาน", "warning");
    return false;
  };

  const resetToDemo = () => {
    setDevice(demoSnapshot.device);
    setPorts(demoSnapshot.ports);
    setVlans(demoSnapshot.vlans);
    setSettings(demoSnapshot.settings);
    setControllerLogs([]);
    setSites([]);
    setSiteId("");
    setControllerDevices([]);
    setSwitchMac("");
  };

  const syncControllerData = async (
    info = tokenInfo,
    selectedMode = mode,
    selectedScope = auditScope
  ) => {
    const effectiveOmadaId = String(
      auth.omadaId || info?.omadacId || tokenInfo?.omadacId || ""
    ).trim();
    if (!info?.token || !effectiveOmadaId) {
      notify("ต้องมี Access Token และ Omada ID ก่อนดึงข้อมูล", "warning");
      return;
    }

    setSyncing(true);
    setLiveMeta((prev) => ({ ...prev, error: "" }));
    try {
      const baseUrl = selectedMode === "proxy" ? "/omada-api" : auth.controllerUrl;
      const warnings = [];
      const siteList = await fetchSites({
        baseUrl,
        token: info.token,
        omadaId: effectiveOmadaId,
      });
      setSites(siteList);
      const chosenSiteId = siteId || siteList[0]?.id;
      if (!chosenSiteId) throw new Error("Controller ไม่มี Site ที่ใช้งานได้");

      const deviceList = await fetchDevices({
        baseUrl,
        token: info.token,
        omadaId: effectiveOmadaId,
        siteId: chosenSiteId,
      });
      setControllerDevices(deviceList);

      const seedInfo = normalizeOmadaData({
        sites: siteList,
        devices: deviceList,
        seed: demoSnapshot,
        siteId: chosenSiteId,
      });
      const chosenSwitchMac = switchMac || seedInfo.switchMac;
      const portRows = await fetchSwitchPorts({
        baseUrl,
        token: info.token,
        omadaId: effectiveOmadaId,
        siteId: chosenSiteId,
      });

      let netRows = [];
      try {
        netRows = await fetchSwitchNetworks({
          baseUrl,
          token: info.token,
          omadaId: effectiveOmadaId,
          siteId: chosenSiteId,
          switchMac: chosenSwitchMac,
        });
      } catch (err) {
        warnings.push(`VLAN ${err.message}`);
      }

      let logRows = [];
      try {
        logRows =
          selectedScope === "controller"
            ? await fetchGlobalAuditLogs({
                baseUrl,
                token: info.token,
                omadaId: effectiveOmadaId,
              })
            : await fetchAuditLogs({
                baseUrl,
                token: info.token,
                omadaId: effectiveOmadaId,
                siteId: chosenSiteId,
              });
      } catch (err) {
        warnings.push(`Audit ${err.message}`);
      }

      const normalized = normalizeOmadaData({
        sites: siteList,
        devices: deviceList,
        portRows,
        networks: netRows,
        auditLogs: logRows,
        siteId: chosenSiteId,
        switchMac: chosenSwitchMac,
        seed: demoSnapshot,
      });

      setDevice(normalized.device);
      setPorts(normalized.ports);
      setVlans(normalized.vlans);
      setControllerLogs(normalized.auditLogs);
      setSiteId(normalized.siteId);
      setSwitchMac(normalized.switchMac);
      setLiveMeta({
        source: selectedMode.toUpperCase(),
        syncedAt: Date.now(),
        error: warnings.join(" · "),
      });
      pushAudit(
        "NETWORK",
        `Synced Omada data via ${selectedMode} · ${selectedScope} audit · ${normalized.device.alias}`,
        "success"
      );
      notify(`ดึงข้อมูล Controller ผ่าน ${selectedMode.toUpperCase()} แล้ว`);
    } catch (err) {
      setLiveMeta((prev) => ({
        ...prev,
        source: selectedMode.toUpperCase(),
        error: err.message,
      }));
      pushAudit("NETWORK", `Omada sync failed: ${err.message}`, "warn");
      notify(err.message, "warning");
    } finally {
      setSyncing(false);
    }
  };

  const handleModeChange = (_, value) => {
    if (!value) return;
    setMode(value);
    setTokenInfo(null);
    resetToDemo();
    setLiveMeta({ source: value.toUpperCase(), syncedAt: null, error: "" });
    setAuth((prev) => ({
      ...prev,
      controllerUrl:
        value === "proxy"
          ? "/omada-api"
          : prev.controllerUrl === "/omada-api"
          ? DEFAULT_CONTROLLER_URL
          : prev.controllerUrl,
    }));
    pushAudit("NETWORK", `Switched Omada mode to ${value.toUpperCase()}`, "info");
    notify(`เปลี่ยนโหมดเป็น ${value.toUpperCase()} — กรุณาขอ Access Token ใหม่`, "info");
  };

  const handleGetToken = async () => {
    setAuthError("");
    if (mode === "live" && (!auth.omadaId.trim() || !auth.clientId.trim() || !auth.clientSecret)) {
      setAuthError("โหมด LIVE ต้องกรอก Omada ID, Client ID และ Client Secret ให้ครบถ้วน");
      return;
    }

    setTokenLoading(true);
    try {
      const result = await requestOmadaToken({
        ...auth,
        controllerUrl: mode === "proxy" ? "/omada-api" : auth.controllerUrl,
        viaBroker: mode === "proxy",
      });
      if (!result.token) throw new Error("Broker ไม่ส่ง accessToken กลับมา");
      const info = {
        token: result.token,
        expiresAt: Date.now() + result.expiresIn * 1000,
        mode,
        tokenType: result.tokenType,
        omadacId: result.omadacId,
      };
      setTokenInfo(info);
      pushAudit("NETWORK", `Omada access token issued via ${mode}`, "success");
      await syncControllerData(info, mode);
      notify(
        mode === "proxy"
          ? "รับ Access Token จาก Broker บน AlmaLinux และดึงข้อมูลแล้ว"
          : "รับ Access Token และดึงข้อมูลจาก Omada Controller แล้ว"
      );
    } catch (err) {
      setAuthError(err.message);
      pushAudit("NETWORK", `Omada token request failed: ${err.message}`, "warn");
    } finally {
      setTokenLoading(false);
    }
  };

  const handleCopyToken = async () => {
    if (!tokenInfo) return;
    try {
      await navigator.clipboard.writeText(tokenInfo.token);
      notify("คัดลอก Access Token แล้ว");
    } catch {
      notify("คัดลอกไม่ได้ กรุณาเลือกข้อความเอง", "warning");
    }
  };

  const togglePortField = (portId, field) => {
    setPorts((prev) =>
      prev.map((port) => {
        if (port.id !== portId) return port;
        if (field === "poe" && port.type !== "PoE+") return port;
        const next = !port[field];
        if (field === "link" && !next) {
          return { ...port, link: false, poe: false };
        }
        return { ...port, [field]: next };
      })
    );
  };

  const toggleSetting = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplySettings = () => {
    if (!requireToken()) return;
    pushAudit("NETWORK", "Applied ES206GPP V2.0 settings (template preview)", "info");
    notify("บันทึกการตั้งค่าลง Site Template จำลองแล้ว");
  };

  const handleAddVlan = () => {
    if (!requireToken()) return;
    const id = Number(vlanDraft.id);
    if (!Number.isInteger(id) || id < 1 || id > 4094) {
      notify("VLAN ID ต้องเป็นตัวเลข 1–4094", "warning");
      return;
    }
    if (vlans.some((v) => v.id === id)) {
      notify(`VLAN ${id} มีอยู่แล้ว`, "warning");
      return;
    }
    if (!vlanDraft.name.trim()) {
      notify("กรอกชื่อ VLAN ก่อน", "warning");
      return;
    }
    setVlans((prev) => [
      ...prev,
      {
        id,
        name: vlanDraft.name.trim(),
        subnet: vlanDraft.subnet.trim() || "--",
        tagged: parsePortList(vlanDraft.tagged),
        untagged: parsePortList(vlanDraft.untagged),
      },
    ]);
    setVlanDraft({ id: "", name: "", subnet: "", tagged: "", untagged: "" });
    pushAudit("NETWORK", `Created VLAN ${id} (template preview)`, "info");
    notify(`เพิ่ม VLAN ${id} แล้ว`);
  };

  const handleDeleteVlan = (id) => {
    if (!requireToken()) return;
    setVlans((prev) => prev.filter((v) => v.id !== id));
    pushAudit("NETWORK", `Removed VLAN ${id} (template preview)`, "warn");
    notify(`ลบ VLAN ${id} แล้ว`, "info");
  };

  return (
    <Box
      className="hud-grid net-page"
      sx={{
        position: "absolute",
        inset: 0,
        pt: "74px",
        px: 2,
        pb: 3,
        overflowY: "auto",
        backgroundColor: "#0b0b0d",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
        <RouterIcon
          sx={{
            fontSize: 30,
            color: "primary.main",
              filter: "drop-shadow(0 0 7px rgba(var(--accent-light-rgb), 0.7))",
          }}
        />
        <Box>
          <Typography
            variant="h6"
            className="text-glow"
            sx={{ lineHeight: 1.15, letterSpacing: 2 }}
          >
            NETWORK CONFIGURATION
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 10.5, letterSpacing: 0.8 }}
          >
            Omada SDN · {device.alias} · {liveMeta.source}{" "}
            {liveMeta.syncedAt ? "SYNCED" : "LOCAL"}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Chip
          label={mode === "proxy" ? "/omada-api" : auth.controllerUrl || DEFAULT_CONTROLLER_URL}
          size="small"
          className="data-readout"
          sx={{ fontSize: 10, color: "#a3a3a3" }}
        />
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<CloudSyncIcon sx={{ fontSize: 14 }} />}
          onClick={() => syncControllerData()}
          disabled={syncing || !tokenInfo}
          sx={{ fontSize: 10, py: 0.35 }}
        >
          {syncing ? "SYNCING" : "REFRESH"}
        </Button>
        <Tooltip title="เปิด Controller Audit Log">
          <IconButton
            size="small"
            onClick={() => setAuditExpanded(true)}
            sx={auditIconButtonSx}
          >
            <HistoryIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Chip
          icon={
            tokenInfo && remaining > 0 ? (
              <CheckCircleOutlinedIcon sx={{ fontSize: 14 }} />
            ) : (
              <ErrorOutlinedIcon sx={{ fontSize: 14 }} />
            )
          }
          label={tokenInfo && remaining > 0 ? "TOKEN READY" : "NO TOKEN"}
          size="small"
          sx={{
            fontSize: 10,
            fontWeight: 800,
            color: tokenInfo && remaining > 0 ? "#10b981" : "#f59e0b",
            border: `1px solid ${
              tokenInfo && remaining > 0 ? "#10b98166" : "#f59e0b66"
            }`,
          }}
        />
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" },
          gap: 2,
          alignItems: "start",
        }}
      >
        <Stack spacing={2}>
          <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
            <div className="sweep-line" />
            <PanelHeader
              icon={<VpnKeyIcon sx={{ fontSize: 20, color: "primary.main" }} />}
              title="OMADA ACCESS TOKEN"
              sub="Client Credentials · /openapi/authorize/token"
              right={
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={mode}
                  onChange={handleModeChange}
                  sx={{
                    "& .MuiToggleButton-root": {
                      color: "#a3a3a3",
                      border: "1px solid rgba(var(--accent-rgb),0.3)",
                      fontSize: 10,
                      fontWeight: 800,
                      px: 1.2,
                      py: 0.3,
                    },
                    "& .MuiToggleButton-root.Mui-selected": {
                      color: "#fff",
                      backgroundColor: "rgba(var(--accent-rgb),0.3)",
                      boxShadow: "0 0 12px rgba(var(--accent-rgb),0.35)",
                    },
                  }}
                >
                  <ToggleButton value="proxy">PROXY</ToggleButton>
                  <ToggleButton value="live">LIVE</ToggleButton>
                </ToggleButtonGroup>
              }
            />

            <Stack spacing={1.2}>
              <TextField
                label="Controller URL"
                size="small"
                fullWidth
                value={auth.controllerUrl}
                onChange={(e) =>
                  setAuth((prev) => ({ ...prev, controllerUrl: e.target.value }))
                }
                disabled={mode === "proxy"}
                helperText={
                  mode === "proxy"
                    ? "Same-origin proxy บน AlmaLinux (/omada-api)"
                    : "เช่น https://192.168.80.128:8043"
                }
              />
              {mode === "live" ? (
                <>
                  <TextField
                    label="Omada ID (omadacId)"
                    size="small"
                    fullWidth
                    value={auth.omadaId}
                    onChange={(e) =>
                      setAuth((prev) => ({ ...prev, omadaId: e.target.value }))
                    }
                  />
                  <TextField
                    label="Client ID"
                    size="small"
                    fullWidth
                    value={auth.clientId}
                    onChange={(e) =>
                      setAuth((prev) => ({ ...prev, clientId: e.target.value }))
                    }
                  />
                  <TextField
                    label="Client Secret"
                    size="small"
                    fullWidth
                    type={showSecret ? "text" : "password"}
                    value={auth.clientSecret}
                    onChange={(e) =>
                      setAuth((prev) => ({ ...prev, clientSecret: e.target.value }))
                    }
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={() => setShowSecret((v) => !v)}
                            edge="end"
                          >
                            {showSecret ? (
                              <VisibilityOffIcon sx={{ fontSize: 16 }} />
                            ) : (
                              <VisibilityIcon sx={{ fontSize: 16 }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </>
              ) : (
                <Alert
                  severity="success"
                  sx={{
                    fontSize: 10.5,
                    lineHeight: 1.5,
                    py: 0.5,
                    "& .MuiAlert-message": { py: 0.5 },
                  }}
                >
                  เก็บ <b>OMADA_ID</b>, <b>CLIENT_ID</b>, <b>CLIENT_SECRET</b> ไว้ที่{" "}
                  <b>/etc/omada-broker/omada.env</b> บน AlmaLinux แล้ว restart{" "}
                  <b>omada-token-broker</b> — Browser ไม่ต้องใส่หรือเก็บ secret
                </Alert>
              )}

              <Button
                variant="contained"
                color="primary"
                fullWidth
                startIcon={<VpnKeyIcon />}
                onClick={handleGetToken}
                disabled={tokenLoading}
                className="btn-glow-outlined"
                sx={{ mt: 0.5, py: 0.9, fontWeight: 800, letterSpacing: 1.2 }}
              >
                {tokenLoading
                  ? "REQUESTING..."
                  : mode === "proxy"
                  ? "REQUEST VIA BROKER"
                  : "REQUEST ACCESS TOKEN"}
              </Button>

              {authError && (
                <Alert severity="error" sx={{ fontSize: 11, py: 0 }}>
                  {authError}
                </Alert>
              )}

              <Box
                sx={{
                  p: 1.1,
                  border: "1px dashed rgba(var(--accent-rgb),0.32)",
                  background: "rgba(10,10,12,0.7)",
                }}
              >
                <Stack direction="row" alignItems="center" spacing={0.8}>
                  <Typography
                    className="data-readout"
                    sx={{ fontSize: 11, flexGrow: 1, wordBreak: "break-all" }}
                  >
                    {tokenInfo ? maskToken(tokenInfo.token) : "—— —— ——"}
                  </Typography>
                  <Chip
                    size="small"
                    label={tokenInfo ? tokenInfo.mode.toUpperCase() : "NONE"}
                    sx={{ fontSize: 9, height: 18, fontWeight: 800 }}
                  />
                  <Tooltip title="คัดลอก token">
                    <span>
                      <IconButton
                        size="small"
                        onClick={handleCopyToken}
                        disabled={!tokenInfo}
                      >
                        <ContentCopyIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontSize: 9.5 }}
                >
                  {tokenInfo && remaining > 0
                    ? `เหลือ ${remaining} นาที · ${tokenInfo.tokenType}`
                    : "ยังไม่มี Access Token ที่ใช้ได้"}
                </Typography>
              </Box>

              <Alert
                severity={mode === "live" ? "warning" : "info"}
                sx={{
                  fontSize: 10.5,
                  lineHeight: 1.5,
                  py: 0.5,
                  "& .MuiAlert-message": { py: 0.5 },
                }}
              >
                {mode === "live"
                  ? "การยิง token โดยตรงจาก-browser อาจถูก CORS/SSL self-signed ปฏิเสธ แนะนำให้ใช้โหมด PROXY/BROKER แทน"
                  : "nginx ส่ง /omada-api/token ไป Broker (127.0.0.1:8055) และ /omada-api/ ไป Controller (127.0.0.1:8043)"}
              </Alert>
            </Stack>
          </Paper>

          <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
            <div className="sweep-line" />
            <PanelHeader
              icon={<RouterIcon sx={{ fontSize: 20, color: "primary.main" }} />}
              title="DEVICE SNAPSHOT"
              sub={device.alias}
              right={
                <Chip
                  label="ONLINE"
                  size="small"
                  sx={{
                    fontSize: 9,
                    height: 18,
                    fontWeight: 800,
                    color: "#10b981",
                    border: "1px solid #10b98166",
                  }}
                />
              }
            />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 1,
              }}
            >
              <Metric label="MODEL" value={device.model} />
              <Metric label="SITE" value={device.site} />
              <Metric label="MAC" value={device.mac} />
              <Metric label="MANAGEMENT IP" value={device.ip} />
              <Metric label="FIRMWARE" value={device.firmware} />
              <Metric label="UPTIME" value={device.uptime} />
            </Box>
            <Divider sx={{ my: 1.5 }} />
            <Stack direction="row" alignItems="center" spacing={1}>
              <BoltIcon sx={{ fontSize: 17, color: "#f59e0b" }} />
              <Typography variant="caption" sx={{ fontSize: 10, fontWeight: 700 }}>
                PoE BUDGET
              </Typography>
              <Box sx={{ flexGrow: 1 }} />
              <Typography
                variant="caption"
                className="data-readout"
                sx={{ fontSize: 10.5, color: "#fbbf24" }}
              >
                {poeUsed.toFixed(1)} / {device.poeBudget} W
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={poePercent}
              sx={{
                mt: 0.8,
                height: 6,
                backgroundColor: "rgba(245,158,11,0.12)",
                "& .MuiLinearProgress-bar": {
                  backgroundColor: "#f59e0b",
                  boxShadow: "0 0 10px rgba(245,158,11,0.55)",
                },
              }}
            />
          </Paper>

          <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
            <div className="sweep-line" />
            <PanelHeader
              icon={
                <SettingsEthernetIcon sx={{ fontSize: 20, color: "primary.main" }} />
              }
              title="SWITCH SETTINGS"
              sub="Feature toggles · Site Template"
              right={
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
                  onClick={handleApplySettings}
                  sx={{ fontSize: 10, py: 0.4 }}
                >
                  APPLY
                </Button>
              }
            />
            <SettingRow
              label="PoE Auto Recovery"
              description="Restart unresponsive PoE devices"
              checked={settings.poeAutoRecovery}
              onChange={() => toggleSetting("poeAutoRecovery")}
            />
            <SettingRow
              label="Loop Prevention"
              description="Block switching loops automatically"
              checked={settings.loopPrevention}
              onChange={() => toggleSetting("loopPrevention")}
            />
            <SettingRow
              label="IGMP Snooping"
              description="Optimize multicast forwarding"
              checked={settings.igmpSnooping}
              onChange={() => toggleSetting("igmpSnooping")}
            />
            <SettingRow
              label="Storm Control"
              description="Limit broadcast / multicast storms"
              checked={settings.stormControl}
              onChange={() => toggleSetting("stormControl")}
            />
            <SettingRow
              label="Flow Control"
              description="IEEE 802.3x pause frames"
              checked={settings.flowControl}
              onChange={() => toggleSetting("flowControl")}
            />
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.2 }}>
              <Typography variant="body2" sx={{ fontSize: 11.5, fontWeight: 700 }}>
                QoS MODE
              </Typography>
              <Box sx={{ flexGrow: 1 }} />
              <Select
                size="small"
                value={settings.qos}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, qos: e.target.value }))
                }
                sx={{ fontSize: 11, minWidth: 150 }}
              >
                <MenuItem value="Port-based">Port-based</MenuItem>
                <MenuItem value="802.1p">802.1p</MenuItem>
                <MenuItem value="DSCP">DSCP</MenuItem>
              </Select>
            </Stack>
          </Paper>
        </Stack>

        <Stack spacing={2}>
          <NetworkInfographic
            device={device}
            ports={ports}
            vlans={vlans}
            mode={mode}
            liveMeta={liveMeta}
            sites={sites}
            controllerDevices={controllerDevices}
            syncing={syncing}
            onRefresh={() => syncControllerData()}
            onOpenAudit={() => setAuditExpanded(true)}
          />

          <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
            <div className="sweep-line" />
            <PanelHeader
              icon={<LanIcon sx={{ fontSize: 20, color: "primary.main" }} />}
              title="PORT STATUS"
              sub="Front panel · คลิกพอร์ตเพื่อดูรายละเอียด"
              right={
                <Chip
                  label="6 PORTS · 4 PoE+"
                  size="small"
                  sx={{ fontSize: 9, height: 18, fontWeight: 800 }}
                />
              }
            />
            <SwitchFrontPanel
              ports={ports}
              selectedPort={selectedPort}
              onSelect={setSelectedPort}
              source={liveMeta.source}
            />
            <TableContainer sx={{ maxHeight: 330 }}>
              <Table size="small" stickyHeader sx={{ minWidth: 880 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>PORT</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>LINK</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>
                      SPEED / DUPLEX
                    </TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>VLAN</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>
                      CONNECTED DEVICE
                    </TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>PoE</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>RX / TX</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ports.map((port) => (
                    <TableRow
                      key={port.id}
                      hover
                      selected={selectedPort === port.id}
                      onClick={() => setSelectedPort(port.id)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={0.8}>
                          <Box
                            className={`net-link-led${port.link ? "" : " is-down"}`}
                          />
                          <Typography
                            className="data-readout"
                            sx={{ fontSize: 11, fontWeight: 800 }}
                          >
                            GE{port.id}
                          </Typography>
                          <Chip
                            label={port.type}
                            size="small"
                            sx={{ fontSize: 8, height: 16 }}
                          />
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography
                          sx={{
                            fontSize: 10,
                            fontWeight: 800,
                            color: port.link ? "#10b981" : "#737373",
                          }}
                        >
                          {port.link ? "UP" : "DOWN"}
                        </Typography>
                      </TableCell>
                      <TableCell className="data-readout" sx={{ fontSize: 10.5 }}>
                        {port.speed} / {port.duplex}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={formatPortVlan(port)}
                          size="small"
                          sx={{ fontSize: 9, height: 18, fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: 10.5 }}>
                        {port.device}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {port.type === "PoE+" ? (
                          <Stack direction="row" alignItems="center" spacing={0.5}>
                            <Switch
                              size="small"
                              checked={Boolean(port.poe)}
                              onChange={() => togglePortField(port.id, "poe")}
                            />
                            <Typography
                              className="data-readout"
                              sx={{ fontSize: 9.5, color: port.poe ? "#fbbf24" : "#737373" }}
                            >
                              {port.poe ? `${port.power.toFixed(1)}W` : "OFF"}
                            </Typography>
                          </Stack>
                        ) : (
                          <Typography sx={{ fontSize: 10, color: "#737373" }}>
                            --
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell className="data-readout" sx={{ fontSize: 10 }}>
                        {port.rx} / {port.tx}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {selectedPortData && (
              <Box
                sx={{
                  mt: 1.5,
                  p: 1.2,
                  border: "1px solid rgba(var(--accent-rgb),0.2)",
                  background: "rgba(8,8,10,0.55)",
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography
                    variant="caption"
                    className="hud-title"
                    sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 1 }}
                  >
                    GE{selectedPortData.id} · DETAIL
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  <Button
                    size="small"
                    variant="outlined"
                    color={selectedPortData.link ? "primary" : "success"}
                    onClick={() => togglePortField(selectedPortData.id, "link")}
                    sx={{ fontSize: 10, py: 0.3 }}
                  >
                    {selectedPortData.link ? "DISABLE PORT" : "ENABLE PORT"}
                  </Button>
                </Stack>
                <Box
                  sx={{
                    mt: 1,
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "repeat(2, minmax(0,1fr))",
                      sm: "repeat(4, minmax(0,1fr))",
                    },
                    gap: 1,
                  }}
                >
                  <Metric label="DEVICE" value={selectedPortData.device} />
                  <Metric label="VLAN" value={formatPortVlan(selectedPortData)} />
                  <Metric label="RX" value={selectedPortData.rx} color="#38bdf8" />
                  <Metric label="TX" value={selectedPortData.tx} color="#10b981" />
                  <Metric
                    label="ERRORS"
                    value={selectedPortData.errors}
                    color={selectedPortData.errors ? "#f59e0b" : "#10b981"}
                  />
                  <Metric
                    label="DUPLEX"
                    value={selectedPortData.duplex}
                  />
                </Box>
              </Box>
            )}
          </Paper>

          <Paper className="hud-frame hud-sweep header-entry" sx={{ p: 2 }}>
            <div className="sweep-line" />
            <PanelHeader
              icon={<LanIcon sx={{ fontSize: 20, color: "primary.main" }} />}
              title="VLAN CONFIGURATION"
              sub="802.1Q tag · Port-based · MTU VLAN"
              right={
                <Chip
                  label={`${vlans.length} GROUPS`}
                  size="small"
                  sx={{ fontSize: 9, height: 18, fontWeight: 800 }}
                />
              }
            />
            <TableContainer>
              <Table size="small" sx={{ minWidth: 620 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>VID</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>NAME</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>SUBNET</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>TAGGED</TableCell>
                    <TableCell sx={{ fontSize: 10, fontWeight: 800 }}>
                      UNTAGGED
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {vlans.map((vlan) => (
                    <TableRow key={vlan.id} hover>
                      <TableCell className="data-readout" sx={{ fontSize: 11, fontWeight: 800 }}>
                        {vlan.id}
                      </TableCell>
                      <TableCell sx={{ fontSize: 10.5 }}>{vlan.name}</TableCell>
                      <TableCell className="data-readout" sx={{ fontSize: 10 }}>
                        {vlan.subnet}
                      </TableCell>
                      <TableCell sx={{ fontSize: 10 }}>
                        {formatPortList(vlan.tagged)}
                      </TableCell>
                      <TableCell sx={{ fontSize: 10 }}>
                        {formatPortList(vlan.untagged)}
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="ลบ VLAN">
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteVlan(vlan.id)}
                            sx={{ color: "#ef4444" }}
                          >
                            <DeleteOutlinedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Divider sx={{ my: 1.5 }} />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, minmax(0,1fr))",
                  md: "70px 1fr 1fr 1fr 1fr auto",
                },
                gap: 1,
                alignItems: "end",
              }}
            >
              <TextField
                label="VID"
                size="small"
                type="number"
                value={vlanDraft.id}
                onChange={(e) =>
                  setVlanDraft((prev) => ({ ...prev, id: e.target.value }))
                }
              />
              <TextField
                label="Name"
                size="small"
                value={vlanDraft.name}
                onChange={(e) =>
                  setVlanDraft((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <TextField
                label="Subnet"
                size="small"
                value={vlanDraft.subnet}
                onChange={(e) =>
                  setVlanDraft((prev) => ({ ...prev, subnet: e.target.value }))
                }
              />
              <TextField
                label="Tagged"
                size="small"
                placeholder="5,6"
                value={vlanDraft.tagged}
                onChange={(e) =>
                  setVlanDraft((prev) => ({ ...prev, tagged: e.target.value }))
                }
              />
              <TextField
                label="Untagged"
                size="small"
                placeholder="1-4"
                value={vlanDraft.untagged}
                onChange={(e) =>
                  setVlanDraft((prev) => ({ ...prev, untagged: e.target.value }))
                }
              />
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={handleAddVlan}
                sx={{ height: 40, px: 1.5, fontSize: 11, fontWeight: 800 }}
              >
                ADD VLAN
              </Button>
            </Box>
          </Paper>

          <ControllerAuditLogPanel
            entries={auditEntries}
            source={auditSource}
            scope={auditScope}
            onExpand={() => setAuditExpanded(true)}
          />
        </Stack>
      </Box>

      <ControllerAuditLogModal
        open={auditExpanded}
        entries={auditEntries}
        source={auditSource}
        scope={auditScope}
        onScopeChange={(nextScope) => {
          setAuditScope(nextScope);
          syncControllerData(tokenInfo, mode, nextScope);
        }}
        onClose={() => setAuditExpanded(false)}
        onRefresh={() => syncControllerData()}
        syncing={syncing}
      />

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={3400}
        onClose={() => setSnack("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snackSeverity}
          onClose={() => setSnack("")}
          sx={{
            fontSize: 12,
            border: "1px solid rgba(var(--accent-rgb),0.35)",
            background: "#141416",
          }}
        >
          {snack}
        </Alert>
      </Snackbar>
    </Box>
  );
}
