// src/components/overview/roomIcons.jsx
import HomeIcon from "@mui/icons-material/Home";
import BedIcon from "@mui/icons-material/Bed";
import BathtubIcon from "@mui/icons-material/Bathtub";
import KitchenIcon from "@mui/icons-material/Kitchen";
import DoorFrontIcon from "@mui/icons-material/DoorFront";

export const ROOM_ICONS = {
  master_bedroom: <BedIcon sx={{ fontSize: 15, color: "#ffffff" }} />,
  bathroom: <BathtubIcon sx={{ fontSize: 15, color: "#ffffff" }} />,
  kitchen: <KitchenIcon sx={{ fontSize: 15, color: "#ffffff" }} />,
  living: <HomeIcon sx={{ fontSize: 15, color: "#ffffff" }} />,
  hallway: <DoorFrontIcon sx={{ fontSize: 15, color: "#ffffff" }} />,
};
