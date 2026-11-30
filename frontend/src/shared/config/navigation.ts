export interface NavigationItem {
  label: string;
  to: string;
  activeRoot: string;
}

export const publicNavigation: NavigationItem[] = [
  { label: "Головна", to: "/", activeRoot: "/" },
  { label: "Про компанію", to: "/about/", activeRoot: "/about" },
  { label: "Продукція", to: "/products/", activeRoot: "/products" },
  { label: "Пасіки", to: "/apiaries/", activeRoot: "/apiaries" },
  { label: "Щоденник", to: "/news/", activeRoot: "/news" },
  { label: "Контакти", to: "/contacts/", activeRoot: "/contacts" },
  { label: "Скарга", to: "/complaint/", activeRoot: "/complaint" },
];

export const footerNavigation: NavigationItem[] = [
  ...publicNavigation,
  { label: "Пасічник", to: "/management/", activeRoot: "/management" },
  { label: "Історія компанії", to: "/about/history/", activeRoot: "/about/history" },
  { label: "Наша команда", to: "/about/team/", activeRoot: "/about/team" },
];
