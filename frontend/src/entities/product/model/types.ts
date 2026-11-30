export interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  category: number;
  category_name: string;
  image_url: string;
}

export interface ProductInput {
  name: string;
  description: string;
  price: string;
  category: number;
  image?: File | null;
  clear_image?: boolean;
}
