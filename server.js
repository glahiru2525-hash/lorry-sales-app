const express = require("express");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();

// Use environment port for deployment, fallback to 3000
const PORT = process.env.PORT || 3000;

// Database file
const DB_FILE = path.join(__dirname, "database.json");

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public")); // serve frontend

// Ensure database file exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]), "utf8");
}

// Read database
function readDB() {
  try {
    const data = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading DB:", err.message);
    return [];
  }
}

// Write database
function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing DB:", err.message);
  }
}

// Routes

// Get all sales
app.get("/sales", (req, res) => {
  res.json(readDB());
});

// Add new sale
app.post("/addSale", (req, res) => {
  try {
    const db = readDB();
    const newSale = { id: Date.now(), ...req.body };
    db.push(newSale);
    writeDB(db);
    res.json({ success: true, sale: newSale });
  } catch (err) {
    console.error("Add Sale Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// Delete sale by ID
app.delete("/deleteSale/:id", (req, res) => {
  try {
    let db = readDB();
    const id = parseInt(req.params.id);
    const before = db.length;
    db = db.filter(s => s.id !== id);
    if (db.length === before) return res.json({ success: false, error: "Sale not found" });
    writeDB(db);
    res.json({ success: true });
  } catch (err) {
    console.error("Delete Sale Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// Health check
app.get("/health", (req, res) => res.send("Server is healthy 🚀"));

// Start server
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
