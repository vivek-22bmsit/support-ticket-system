require("dotenv").config({ quiet: true });

const express = require("express");
const cors = require("cors");
const path = require("node:path");
const authRoutes = require("./routes/auth");
const ticketRoutes = require("./routes/tickets");
const { errorHandler, notFound } = require("./middleware");

const app = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "32kb" }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
if (process.env.NODE_ENV === "production") {
  const frontendPath = path.resolve(__dirname, "../../frontend/dist");
  app.use(express.static(frontendPath));
  app.get("/{*path}", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    return res.sendFile(path.join(frontendPath, "index.html"));
  });
}
app.use(notFound);
app.use(errorHandler);

module.exports = app;
