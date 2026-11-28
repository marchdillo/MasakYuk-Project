import { getAllArticles, findArticleByIdOrSlug } from "../data/articles.data.js";

export function getAll(req, res, next) {
  try {
    const list = getAllArticles();
    res.json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

export function getById(req, res, next) {
  try {
    const { id } = req.params;
    const article = findArticleByIdOrSlug(id);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: `Artikel dengan id/slug "${id}" tidak ditemukan.`,
      });
    }

    res.json({
      success: true,
      data: article,
    });
  } catch (error) {
    next(error);
  }
}
