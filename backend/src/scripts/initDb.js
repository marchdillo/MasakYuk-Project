import { loadEnv } from "../config/env.js";
import { initDatabase } from "../config/database.js";
import { RECIPES_DATA } from "../data/recipes.data.js";
import { ARTICLES_DATA } from "../data/articles.data.js";

loadEnv();

initDatabase(RECIPES_DATA, ARTICLES_DATA);
console.log("✅ Inisialisasi tabel SQLite & seeding selesai.");
