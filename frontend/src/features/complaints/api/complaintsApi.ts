import { api } from "../../../shared/api/client";

export type ComplaintStatus = "new" | "in_progress" | "resolved";
export type ComplaintTopic =
  | "product_quality"
  | "order_payment"
  | "delivery"
  | "service"
  | "website"
  | "other";
export type ComplaintEmailStatus = "pending" | "sent" | "failed";

export interface SupportComplaint {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  topic: ComplaintTopic;
  topic_display: string;
  order_number: string;
  message: string;
  status: ComplaintStatus;
  status_display: string;
  created_at: string;
  updated_at: string;
  replies_count: number;
  last_reply_at: string | null;
}

export interface SupportReply {
  id: number;
  message: string;
  author_name: string;
  email_status: ComplaintEmailStatus;
  email_error: string;
  created_at: string;
}

export interface ComplaintFilters {
  status?: ComplaintStatus | "all";
  search?: string;
}

export function getComplaints(filters: ComplaintFilters = {}) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  const query = params.size > 0 ? `?${params.toString()}` : "";
  return api.get<SupportComplaint[]>(`/complaints/${query}`);
}

export function getComplaintReplies(complaintId: number) {
  return api.get<SupportReply[]>(`/complaints/${complaintId}/replies/`);
}

export function createComplaintReply(complaintId: number, message: string) {
  return api.post<SupportReply>(`/complaints/${complaintId}/replies/`, { message });
}

export function updateComplaintStatus(complaintId: number, status: ComplaintStatus) {
  return api.patch<SupportComplaint>(`/complaints/${complaintId}/status/`, { status });
}

export function retryComplaintReplyEmail(complaintId: number, replyId: number) {
  return api.post<SupportReply>(`/complaints/${complaintId}/replies/${replyId}/retry-email/`);
}
