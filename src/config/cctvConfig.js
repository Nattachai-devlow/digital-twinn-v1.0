// กล้องหน้าบ้าน/หลังบ้าน — แก้ URL เป็นกล้องจริงได้ที่นี่
export const DEFAULT_STREAM_CAMS = [
  {
    id: "stream-cam1",
    name: "FRONT YARD (CAM 1)",
    kind: "stream",
    url: "http://192.168.80.128:8889/cam1",
    enabled: true,
    note: "กล้องหน้าบ้าน",
  },
  {
    id: "stream-cam2",
    name: "BACK YARD (CAM 2)",
    kind: "stream",
    url: "http://192.168.80.128:8889/cam2",
    enabled: true,
    note: "กล้องหลังบ้าน",
  },
];

export const STREAM_CAMS_STORAGE_KEY = "embeddedapp_nvr_stream_cams_v2";
export const STREAM_CAMS_DISABLED_KEY = "embeddedapp_nvr_stream_disabled_v1";
