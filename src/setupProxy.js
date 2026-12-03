const { createProxyMiddleware } = require("http-proxy-middleware");

const OMADA_HOST = process.env.OMADA_HOST || "192.168.80.128";

module.exports = function (app) {
  app.use(
    "/omada-api/token",
    createProxyMiddleware({
      target: `http://${OMADA_HOST}:8055`,
      changeOrigin: true,
      pathRewrite: { "^/omada-api/token": "/token" },
    }),
  );

  app.use(
    "/omada-api/health",
    createProxyMiddleware({
      target: `http://${OMADA_HOST}:8055`,
      changeOrigin: true,
      pathRewrite: { "^/omada-api/health": "/health" },
    }),
  );

  app.use(
    "/omada-api",
    createProxyMiddleware({
      target: `https://${OMADA_HOST}:8043`,
      changeOrigin: true,
      secure: false, // ข้ามการตรวจสอบ Self-Signed SSL ของ Omada
      pathRewrite: {
        "^/omada-api": "", // ตัดคำว่า /omada-api ออกก่อนส่งไปที่ Omada
      },
    }),
  );
};
