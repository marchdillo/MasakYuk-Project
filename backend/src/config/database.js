import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let dbInstance = null;

function resolveDbPath() {
  if (process.env.DB_PATH) {
    return process.env.DB_PATH;
  }
  if (process.env.VERCEL) {
    return "/tmp/masakyuk.db";
  }
  return path.resolve(__dirname, "../../data/masakyuk.db");
}

export function getDb() {
  if (!dbInstance) {
    const dbPath = resolveDbPath();
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    dbInstance = new Database(dbPath);
    dbInstance.pragma("journal_mode = WAL");
    dbInstance.pragma("foreign_keys = ON");
  }
  return dbInstance;
}

export function initDatabase(seedRecipes = [], seedArticles = []) {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS recipes (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      category TEXT NOT NULL,
      categoryLabel TEXT DEFAULT '',
      prepTime TEXT DEFAULT '10 menit',
      cookTime TEXT DEFAULT '15 menit',
      totalMinutes INTEGER DEFAULT 25,
      servings INTEGER DEFAULT 2,
      difficulty TEXT DEFAULT 'Mudah',
      calories TEXT DEFAULT '300 kkal',
      rating REAL DEFAULT 5.0,
      reviewsCount INTEGER DEFAULT 1,
      image TEXT DEFAULT '',
      isPopular INTEGER DEFAULT 0,
      isFeatured INTEGER DEFAULT 0,
      description TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      ingredients TEXT NOT NULL,
      steps TEXT NOT NULL,
      chefTips TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT DEFAULT '',
      date TEXT DEFAULT '',
      readTime TEXT DEFAULT '',
      image TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      content TEXT DEFAULT '',
      tips TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS ai_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ingredients TEXT NOT NULL,
      servings TEXT DEFAULT '2-3 porsi',
      difficulty TEXT DEFAULT 'Mudah',
      maxTime TEXT DEFAULT '25 menit',
      dietary TEXT DEFAULT 'Semua',
      source TEXT NOT NULL,
      recipes TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);

  const countRow = db.prepare("SELECT COUNT(*) AS count FROM recipes").get();
  if (countRow.count === 0 && Array.isArray(seedRecipes) && seedRecipes.length > 0) {
    const insertStmt = db.prepare(`
      INSERT INTO recipes (
        id, slug, title, subtitle, category, categoryLabel,
        prepTime, cookTime, totalMinutes, servings, difficulty,
        calories, rating, reviewsCount, image, isPopular, isFeatured,
        description, tags, ingredients, steps, chefTips, createdAt
      ) VALUES (
        @id, @slug, @title, @subtitle, @category, @categoryLabel,
        @prepTime, @cookTime, @totalMinutes, @servings, @difficulty,
        @calories, @rating, @reviewsCount, @image, @isPopular, @isFeatured,
        @description, @tags, @ingredients, @steps, @chefTips, @createdAt
      )
    `);

    const seedAll = db.transaction((items) => {
      for (const item of items) {
        insertStmt.run({
          id: item.id,
          slug: item.slug,
          title: item.title,
          subtitle: item.subtitle || "",
          category: item.category,
          categoryLabel: item.categoryLabel || item.category,
          prepTime: item.prepTime || "10 menit",
          cookTime: item.cookTime || "15 menit",
          totalMinutes: Number(item.totalMinutes) || 25,
          servings: Number(item.servings) || 2,
          difficulty: item.difficulty || "Mudah",
          calories: item.calories || "300 kkal",
          rating: Number(item.rating) || 5.0,
          reviewsCount: Number(item.reviewsCount) || 1,
          image: item.image || "",
          isPopular: item.isPopular ? 1 : 0,
          isFeatured: item.isFeatured ? 1 : 0,
          description: item.description || "",
          tags: JSON.stringify(item.tags || []),
          ingredients: JSON.stringify(item.ingredients || []),
          steps: JSON.stringify(item.steps || []),
          chefTips: item.chefTips || "",
          createdAt: item.createdAt || new Date().toISOString(),
        });
      }
    });

    seedAll(seedRecipes);
    console.log(`✅ Database SQLite diinisialisasi & auto-seed ${seedRecipes.length} resep awal.`);
  }

  const articleCount = db.prepare("SELECT COUNT(*) AS count FROM articles").get();
  if (articleCount.count === 0 && Array.isArray(seedArticles) && seedArticles.length > 0) {
    const insertArticle = db.prepare(`
      INSERT INTO articles (
        id, slug, category, title, author, date, readTime, image, summary, content, tips
      ) VALUES (
        @id, @slug, @category, @title, @author, @date, @readTime, @image, @summary, @content, @tips
      )
    `);

    const seedArticlesAll = db.transaction((items) => {
      for (const item of items) {
        insertArticle.run({
          id: item.id,
          slug: item.slug,
          category: item.category,
          title: item.title,
          author: item.author || "",
          date: item.date || "",
          readTime: item.readTime || "",
          image: item.image || "",
          summary: item.summary || "",
          content: item.content || "",
          tips: JSON.stringify(item.tips || []),
        });
      }
    });

    seedArticlesAll(seedArticles);
    console.log(`✅ Auto-seed ${seedArticles.length} artikel awal.`);
  }

  return db;
}
