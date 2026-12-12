const express = require("express");
const router = express.Router();

// External API: NHTSA vPIC (free public vehicle data; no API key required).
// GET /api/vehicles/makes?type=car
router.get("/makes", async (req, res) => {
  try {
    const type = encodeURIComponent(req.query.type || "car");
    const response = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/${type}?format=json`, {
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error("NHTSA API request failed");
    const data = await response.json();
    const makes = (data.Results || []).map(item => item.MakeName).filter(Boolean).sort();
    res.json(makes);
  } catch (error) {
    res.status(502).json({ message: "Vehicle data is temporarily unavailable." });
  }
});

// GET /api/vehicles/models?make=Toyota&year=2022
router.get("/models", async (req, res) => {
  try {
    const make = (req.query.make || "").trim();
    const year = Number(req.query.year);
    if (!make) return res.status(400).json({ message: "A vehicle make is required." });
    const yearPart = Number.isInteger(year) && year >= 1980 && year <= 2100 ? `?year=${year}&vehicleType=car` : "?vehicleType=car";
    const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}${yearPart}&format=json`;
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("NHTSA API request failed");
    const data = await response.json();
    res.json((data.Results || []).map(item => item.Model_Name).filter(Boolean).sort());
  } catch (error) {
    res.status(502).json({ message: "Could not retrieve models. You can still type the model manually." });
  }
});

module.exports = router;