const express = require("express");
const Car = require("../models/Car");
const router = express.Router();

// GET /api/cars - retrieve listings, optionally filtered by a search term
router.get("/", async (req, res) => {
  try {
    const searchTerms = (req.query.search || "").trim().split(/\s+/).filter(Boolean);
    const filter = searchTerms.length ? {
      $and: searchTerms.map(term => {
        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return {
          $or: ["make", "model", "condition"].map(field => ({
            [field]: { $regex: escapedTerm, $options: "i" }
          }))
        };
      })
    } : {};
    const cars = await Car.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(cars);
  } catch (error) {
    res.status(500).json({ message: "Unable to retrieve cars." });
  }
});

// GET /api/cars/favorites - retrieve saved/favorite listings
router.get("/favorites", async (req, res) => {
  try {
    const cars = await Car.find({ favorite: true }).sort({ createdAt: -1 });
    res.json(cars);
  } catch (error) {
    res.status(500).json({ message: "Unable to retrieve favorites." });
  }
});

// POST /api/cars - create a listing from the add-car form
router.post("/", async (req, res) => {
  try {
    const { make, model, year, price, mileage, condition, description } = req.body;
    if (!make || !model || !year || price === undefined || mileage === undefined) {
      return res.status(400).json({ message: "Make, model, year, price, and mileage are required." });
    }
    const car = await Car.create({ make, model, year, price, mileage, condition, description });
    res.status(201).json(car);
  } catch (error) {
    res.status(400).json({ message: error.message || "Invalid car listing." });
  }
});

// PATCH /api/cars/:id/favorite - toggle favorite status
router.patch("/:id/favorite", async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ message: "Car not found." });
    car.favorite = !car.favorite;
    await car.save();
    res.json(car);
  } catch (error) {
    res.status(400).json({ message: "Invalid car ID." });
  }
});

// DELETE /api/cars/:id - delete a listing
router.delete("/:id", async (req, res) => {
  try {
    const car = await Car.findByIdAndDelete(req.params.id);
    if (!car) return res.status(404).json({ message: "Car not found." });
    res.json({ message: "Listing deleted." });
  } catch (error) {
    res.status(400).json({ message: "Invalid car ID." });
  }
});

module.exports = router;