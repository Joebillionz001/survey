import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.mjs";
import authRoutes from "./routes/auth.mjs";
import offerRoutes from "./routes/offerRoutes.mjs";
import adminRoutes from "./routes/adminRoutes.mjs";

dotenv.config();

// Connect to Database
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("✅ API is running...");
});

// Mount Routers
app.use("/api/auth", authRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/admin", adminRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});

export default app;

//