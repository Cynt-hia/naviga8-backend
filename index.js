const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config();

const app = express();

app.get("/", (req, res) => {
  res.send("Backend is running!");
});

// ====== MIDDLEWARE ======
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Quick CORS allowance for dev (adjust or remove in production)
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*"); // change to specific origin in prod
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// ====== MONGODB CONNECTION ======
const mongoURI = process.env.MONGO_URI;
mongoose
  .connect(mongoURI)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log(err));

// ====== ROUTE SCHEMA ======
const routeSchema = new mongoose.Schema(
  {
    origin: { address: String },
    destination: { address: String },
  },
  { timestamps: true }
);

const Route = mongoose.model("Route", routeSchema);

// ====== API ROUTES ======

// Save a route
app.post("/save-route", async (req, res) => {
  const { origin, destination } = req.body;
  if (!origin || !destination)
    return res.status(400).json({ msg: "Origin and destination required" });

  try {
    const originObj = typeof origin === "string" ? { address: origin } : origin;
    const destinationObj =
      typeof destination === "string" ? { address: destination } : destination;

    const newRoute = new Route({
      origin: originObj,
      destination: destinationObj,
    });
    const savedRoute = await newRoute.save();
    res.json(savedRoute);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to save route" });
  }
});

// Get all saved routes
app.get("/routes", async (req, res) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 });
    res.json(routes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to fetch routes" });
  }
});

// Delete a route
app.delete("/delete-route/:id", async (req, res) => {
  try {
    const deleted = await Route.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: "Route not found" });
    res.json({ msg: "Deleted", id: req.params.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to delete route" });
  }
});

// ====== GOOGLE MAPS KEY ROUTE ======
app.get("/api/google-key", (req, res) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return res.status(500).json({ msg: "API key not configured" });

  res.json({ key });
});

// ====== SERVE STATIC FRONTEND ======
const publicPath = path.join(__dirname, "../public");
app.use(express.static(publicPath));

// ====== START SERVER ======
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
