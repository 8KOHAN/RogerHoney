import type { Complaint } from "../model/types";
import { api } from "../../../shared/api/client";

export const getComplaints = () => api.get<Complaint[]>("/complaints/");
export const deleteComplaint = (id: number) => api.post<void>(`/complaints/${id}/delete/`);
