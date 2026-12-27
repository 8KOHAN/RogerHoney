export interface NavigationItem {
  labelKey: "nav.home" | "nav.about" | "nav.products" | "nav.contacts" | "nav.complaint";
  to: string;
  activeRoot: string;
}

export const publicNavigation: NavigationItem[] = [
  { labelKey: "nav.home", to: "/", activeRoot: "/" },
  { labelKey: "nav.products", to: "/products/", activeRoot: "/products" },
  { labelKey: "nav.complaint", to: "/complaint/", activeRoot: "/complaint" },
  { labelKey: "nav.about", to: "/about/", activeRoot: "/about" },
  { labelKey: "nav.contacts", to: "/contacts/", activeRoot: "/contacts" },
];
