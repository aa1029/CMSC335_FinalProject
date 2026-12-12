require("dotenv").config();
const express = require("express");
const path = require("path");
const connectDB = require("./config/db");
const carRoutes = require("./routes/carRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: require("mongoose").connection.readyState === 1 ? "connected" : "disconnected" });
});
app.use("/api/cars", carRoutes);
app.use("/api/vehicles", vehicleRoutes);

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`CarBuy is running on port ${PORT}`));
  } catch (error) {
    console.error("Could not start application:", error.message);
    process.exit(1);
  }
}
start();