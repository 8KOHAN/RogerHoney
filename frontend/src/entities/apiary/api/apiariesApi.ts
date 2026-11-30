import type { Apiary } from "../model/types";
import { api } from "../../../shared/api/client";

export const getApiaries = () => api.get<Apiary[]>("/apiaries/");
