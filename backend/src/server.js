import express from "express";
import cors from "cors";
import { loadEnv } from "./config/env.js";
import recipeRoutes from "./routes/recipe.routes.js";
import articleRoutes from "./routes/article.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import { ensureRecipesInitialized } from "./data/recipes.data.js";
import { getAllArticles } from "./data/articles.data.js";

loadEnv();

// Inisialisasi SQLite & auto-seed resep + artikel awal
ensureRecipesInitialized();
getAllArticles();

const app = express();

// Percaya 1 hop proxy (Vercel/NGINX) agar rate limit membaca IP klien dengan benar.
app.set("trust proxy", 1);

// Konfigurasi CORS terbatas pada origin frontend yang diizinkan
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Tambahkan domain deployment Vercel (production & preview) agar request same-origin tidak diblokir.
const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => `https://${host}`);
allowedOrigins.push(...vercelOrigins);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol === "https:" && hostname.endsWith(".vercel.app")) return true;
  } catch {
    return false;
  }
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      const corsError = new Error("Origin tidak diizinkan oleh kebijakan CORS.");
      corsError.status = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// API Endpoints
app.use("/api/recipes", recipeRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api", aiRoutes);

// Root greeting endpoint
app.get("/", (req, res) => {
  res.json({
    message: "🍳 MasakYuk Backend API Server Aktif!",
    status: "online",
    frontend: allowedOrigins[0] || "http://localhost:5173",
    endpoints: {
      health: "/api/health",
      recipes: "/api/recipes",
      articles: "/api/articles",
      aiRecommend: "POST /api/recommend",
      aiHistory: "GET /api/recommend/history",
    },
  });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "MasakYuk Backend API",
    database: "sqlite",
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
    ),
    port: Number(process.env.PORT) || 5001,
    timestamp: new Date().toISOString(),
  });
});

// 404 & Global Error Handler (tidak membocorkan stack trace ke client)
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    console.error("Unhandled Server Error:", err);
  }
  res.status(status).json({
    success: false,
    message:
      status >= 500
        ? "Terjadi kesalahan internal pada server."
        : err.message || "Permintaan tidak valid.",
  });
});

const PORT = Number(process.env.PORT) || 5001;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🍳 MasakYuk Backend API aktif di http://localhost:${PORT}`);
  });
}

export default app;
