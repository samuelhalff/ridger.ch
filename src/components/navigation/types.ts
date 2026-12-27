export type NavData = {
  labels: {
    home: string;
    services: string;
    allServices: string;
    approach: string;
    platform: string;
    ressources: string;
    contact: string;
    primary: string;
    openMenu: string;
    closeMenu: string;
    theme: string;
    light: string;
    dark: string;
    system: string;
    mobileNavigation: string;
    language: string;
  };
  services: Array<{
    href: string;
    title: string;
    description: string;
  }>;
};
