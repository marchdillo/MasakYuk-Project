import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  getAllRecipes: vi.fn(),
  findRecipeByIdOrSlug: vi.fn(),
  addRecipe: vi.fn(),
  getCategoriesWithCounts: vi.fn(),
  getRecipeStats: vi.fn(),
}));

vi.mock("../../src/data/recipes.data.js", () => mocks);

import {
  getStats,
  getCategories,
  getAll,
  getById,
  create,
} from "../../src/controllers/recipe.controller.js";

import { mockRecipes } from "../fixtures/recipes.js";

function mockResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };

  res.status.mockReturnValue(res);

  return res;
}

describe("Recipe Controller", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    vi.clearAllMocks();

    req = {
      query: {},
      params: {},
      body: {},
    };

    res = mockResponse();
    next = vi.fn();

    mocks.getAllRecipes.mockReturnValue(mockRecipes);
    mocks.getRecipeStats.mockReturnValue({ total: 2 });
    mocks.getCategoriesWithCounts.mockReturnValue([
      { name: "Makanan Utama", count: 1 },
    ]);
  });

  describe("getStats", () => {
    it("berhasil mengambil statistik resep", () => {
      getStats(req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: { total: 2 },
      });
    });

    it("meneruskan error ke next", () => {
      const error = new Error("Database error");
      mocks.getRecipeStats.mockImplementation(() => {
        throw error;
      });

      getStats(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe("getCategories", () => {
    it("berhasil mengambil kategori resep", () => {
      getCategories(req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: [{ name: "Makanan Utama", count: 1 }],
      });
    });
  });

  describe("getAll", () => {
    it("berhasil mengambil semua resep", () => {
      getAll(req, res, next);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          count: 2,
          data: expect.any(Array),
        })
      );
    });

    it("memfilter berdasarkan kategori", () => {
      req.query.category = "Lauk";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data).toHaveLength(1);
      expect(res.json.mock.calls[0][0].data[0].title)
        .toBe("Ayam Bakar");
    });

    it("memfilter berdasarkan kesulitan", () => {
      req.query.difficulty = "mudah";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data).toHaveLength(1);
    });

    it("memfilter resep kurang dari 20 menit", () => {
      req.query.time = "under20";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data).toHaveLength(1);
    });

    it("mencari resep berdasarkan judul", () => {
      req.query.search = "nasi";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data[0].title)
        .toBe("Nasi Goreng");
    });

    it("mengurutkan berdasarkan rating tertinggi", () => {
      req.query.sortBy = "rating";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data[0].title)
        .toBe("Ayam Bakar");
    });

    it("mengurutkan berdasarkan waktu tercepat", () => {
      req.query.sortBy = "fastest";

      getAll(req, res, next);

      expect(res.json.mock.calls[0][0].data[0].title)
        .toBe("Nasi Goreng");
    });

    it("meneruskan error ke next", () => {
      const error = new Error("Failed");

      mocks.getAllRecipes.mockImplementation(() => {
        throw error;
      });

      getAll(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe("getById", () => {
    it("berhasil menemukan resep", () => {
      req.params.id = "1";
      mocks.findRecipeByIdOrSlug.mockReturnValue(mockRecipes[0]);

      getById(req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: mockRecipes[0],
      });
    });

    it("mengembalikan 404 jika resep tidak ditemukan", () => {
      req.params.id = "999";
      mocks.findRecipeByIdOrSlug.mockReturnValue(null);

      getById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
        })
      );
    });
  });

  describe("create", () => {
    it("berhasil menambahkan resep baru", () => {
      req.body = {
        title: "Sup Sayur",
        category: "Sayuran",
        ingredients: ["Wortel", "Kentang"],
        steps: ["Potong sayuran", "Rebus hingga matang"],
      };

      mocks.addRecipe.mockImplementation((recipe) => ({
        id: "3",
        ...recipe,
      }));

      create(req, res, next);

      expect(mocks.addRecipe).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);

      const savedRecipe = mocks.addRecipe.mock.calls[0][0];

      expect(savedRecipe.ingredients[0]).toEqual({
        name: "Wortel",
        amount: 1,
        unit: "secukupnya",
        note: "",
      });

      expect(savedRecipe.steps[0]).toEqual({
        step: 1,
        title: "Langkah 1",
        instruction: "Potong sayuran",
        timeMinutes: 5,
      });
    });

    it("meneruskan error ke next", () => {
      const error = new Error("Insert failed");

      req.body = {
        title: "Sup",
        ingredients: [],
        steps: [],
      };

      mocks.addRecipe.mockImplementation(() => {
        throw error;
      });

      create(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });
});