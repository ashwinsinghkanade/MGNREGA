import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/mgnrega";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

app.get("/", (req, res) => {
  res.json({ message: "MGNREGA API is working 🚀" });
});

app.get("/api/districts", (req, res) => {
  res.json([
    { name: "Pune" },
    { name: "Nagpur" },
    { name: "Mumbai" },
  ]);
});

app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
