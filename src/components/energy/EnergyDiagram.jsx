import React from "react";
import { GRID, ROOMS, ROOM_DEVICES, roomBounds } from "../overview/floorPlanData";
import { ENERGY_COLORS } from "./energyData";

const PAGE = { width: 420, height: 297 };
const VIEW = { x: 45, y: 58, width: 210, height: 180 };
const MM_PER_M = 20;
const PX0 = 45;
const PY0 = 58;
const XMIN = -(GRID.cols * GRID.cell) / 2;
const ZMIN = -(GRID.rows * GRID.cell) / 2;
const CABINET = { x: -4.55, z: 0.75 };

const sx = (x) => PX0 + (x - XMIN) * MM_PER_M;
const sy = (z) => PY0 + (z - ZMIN) * MM_PER_M;

function devicePosition(room, index, total) {
  const bounds = roomBounds(room);
  if (total <= 1) return { x: bounds.cx, y: bounds.cz };
  const offsets = [
    [-0.9, -0.7],
    [0.9, -0.7],
    [0, 0.75],
    [-0.9, 0.75],
  ];
  const [dx, dy] = offsets[index % offsets.length];
  return { x: bounds.cx + dx, y: bounds.cz + dy };
}

function buildNodes(devices) {
  return devices
    .map((device) => {
      const room = ROOMS.find((item) => item.id === device.roomId);
      if (!room) return null;
      const siblings = ROOM_DEVICES[room.id] || [];
      const shortId = device.id.split(":")[1];
      const index = Math.max(
        0,
        siblings.findIndex((item) => item.id === shortId)
      );
      const point = devicePosition(room, index, siblings.length);
      return {
        ...device,
        room,
        px: sx(point.x),
        py: sy(point.y),
        roomPx: sx(roomBounds(room).cx),
      };
    })
    .filter(Boolean);
}

export default function EnergyDiagram({ snapshot, selectedId, onSelectNode }) {
  const nodes = buildNodes(snapshot.devices);
  const cabinetPx = sx(CABINET.x);
  const cabinetPy = sy(CABINET.z);
  const trunkPy = cabinetPy;

  const handleKeyDown = (event, node) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectNode?.(node);
    }
  };

  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "100%", display: "block" }}
      role="img"
      aria-label="House floor plan with AC feeder entering the control cabinet and thin DC feeder lines to room devices"
    >
      <defs>
        <filter id="energy-plan-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="0.7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x={VIEW.x} y={VIEW.y} width={VIEW.width} height={VIEW.height} fill="#0b0b0d" />
      <image
        className="energy-drawing-image"
        href="/SmartHome_FloorPlan_A3.svg"
        x={0}
        y={0}
        width={PAGE.width}
        height={PAGE.height}
        preserveAspectRatio="xMidYMid meet"
      />

      <g>
        <line x1={VIEW.x} y1={cabinetPy} x2={cabinetPx - 7} y2={cabinetPy} stroke={ENERGY_COLORS.ac} strokeOpacity={0.22} strokeWidth={1.8} />
        <line
          className="energy-plan-flow"
          x1={VIEW.x}
          y1={cabinetPy}
          x2={cabinetPx - 7}
          y2={cabinetPy}
          stroke={ENERGY_COLORS.ac}
          strokeWidth={0.9}
        />
        <text x={VIEW.x + 2} y={cabinetPy - 3} fontFamily="Chakra Petch, monospace" fontSize={2.6} fontWeight={800} fill={ENERGY_COLORS.ac}>
          AC MAINS IN
        </text>
        <rect x={cabinetPx - 7} y={cabinetPy - 7} width={14} height={14} fill="rgba(11,11,13,0.95)" stroke={ENERGY_COLORS.cabinet} strokeWidth={0.7} />
        <rect x={cabinetPx - 7} y={cabinetPy - 7} width={1.8} height={14} fill={ENERGY_COLORS.cabinet} />
        <text x={cabinetPx - 3.8} y={cabinetPy - 1} fontFamily="Chakra Petch, monospace" fontSize={2.4} fontWeight={800} fill="#f5f5f5">
          AC/DC
        </text>
        <text x={cabinetPx - 3.8} y={cabinetPy + 2} fontFamily="Chakra Petch, monospace" fontSize={2.4} fontWeight={800} fill="#f5f5f5">
          PANEL
        </text>
        <text x={cabinetPx - 3.8} y={cabinetPy + 5.2} fontFamily="Chakra Petch, monospace" fontSize={2} fill={ENERGY_COLORS.dc}>
          DC OUT
        </text>
      </g>

      {nodes.map((node) => {
        const path = `M ${cabinetPx + 7} ${trunkPy} L ${sx(0)} ${trunkPy} L ${node.roomPx} ${trunkPy} L ${node.roomPx} ${node.py} L ${node.px} ${node.py}`;
        const active = selectedId === node.id;
        return (
          <g key={node.id}>
            <path d={path} fill="none" stroke={node.color} strokeOpacity={0.16} strokeWidth={1.6} />
            <path
              className="energy-plan-flow"
              d={path}
              fill="none"
              stroke={node.color}
              strokeWidth={0.9}
              strokeOpacity={active ? 1 : 0.88}
              filter={active ? "url(#energy-plan-glow)" : undefined}
            />
            <g
              role="button"
              tabIndex={0}
              aria-label={`${node.roomName} · ${node.label}`}
              onClick={() => onSelectNode?.(node)}
              onKeyDown={(event) => handleKeyDown(event, node)}
              style={{ cursor: onSelectNode ? "pointer" : "default" }}
            >
              <circle cx={node.px} cy={node.py} r={4.2} fill="transparent" />
              <circle
                cx={node.px}
                cy={node.py}
                r={active ? 3.2 : 2.6}
                fill="#0b0b0d"
                stroke={node.color}
                strokeWidth={active ? 1 : 0.7}
              />
              <circle cx={node.px} cy={node.py} r={1} fill={node.color} />
              <text
                x={node.px + 3.8}
                y={node.py + 1.2}
                fontFamily="Chakra Petch, monospace"
                fontSize={2.3}
                fontWeight={800}
                fill={node.color}
              >
                {node.code}
              </text>
              <title>{`${node.roomName} · ${node.label}`}</title>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
