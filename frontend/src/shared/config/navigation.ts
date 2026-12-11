export interface NavigationItem {
  label: string;
  to: string;
  activeRoot: string;
}

export const publicNavigation: NavigationItem[] = [
  { label: "Головна", to: "/", activeRoot: "/" },
  { label: "Про компанію", to: "/about/", activeRoot: "/about" },
  { label: "Продукція", to: "/products/", activeRoot: "/products" },
  { label: "Контакти", to: "/contacts/", activeRoot: "/contacts" },
  { label: "Скарга", to: "/complaint/", activeRoot: "/complaint" },
];
