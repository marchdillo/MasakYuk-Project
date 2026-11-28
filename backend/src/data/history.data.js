import { getDb } from "../config/database.js";
import { ensureRecipesInitialized } from "./recipes.data.js";

export function saveAiHistory({
  ingredients,
  servings = "2-3 porsi",
  difficulty = "Mudah",
  maxTime = "25 menit",
  dietary = "Semua",
  source = "gemini-live",
  recipes = [],
}) {
  ensureRecipesInitialized();
  const db = getDb();
  const createdAt = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO ai_history (ingredients, servings, difficulty, maxTime, dietary, source, recipes, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      ingredients,
      servings,
      difficulty,
      maxTime,
      dietary,
      source,
      JSON.stringify(recipes),
      createdAt
    );

  return {
    id: result.lastInsertRowid,
    ingredients,
    servings,
    difficulty,
    maxTime,
    dietary,
    source,
    recipes,
    createdAt,
  };
}

export function getAiHistory(limit = 20) {
  ensureRecipesInitialized();
  const db = getDb();
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const rows = db
    .prepare("SELECT * FROM ai_history ORDER BY id DESC LIMIT ?")
    .all(safeLimit);

  return rows.map((row) => ({
    ...row,
    recipes: JSON.parse(row.recipes || "[]"),
  }));
}
