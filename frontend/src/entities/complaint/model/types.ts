export type ComplaintTopic =
  | "product_quality"
  | "order_payment"
  | "delivery"
  | "service"
  | "website"
  | "other";

export interface Complaint {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  topic: ComplaintTopic;
  order_number: string;
  message: string;
  created_at: string;
}
