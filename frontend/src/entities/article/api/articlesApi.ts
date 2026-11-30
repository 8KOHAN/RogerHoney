import type { Article } from "../model/types";
import { api } from "../../../shared/api/client";

export const getArticles = () => api.get<Article[]>("/news/");
