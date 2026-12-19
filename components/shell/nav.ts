import {
  BookOpenText,
  CalendarCheck,
  ChartNoAxesColumn,
  House,
  MessageCircleHeart,
  Settings,
  SquareCheckBig,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the mobile bottom tab bar */
  mobile: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Home", icon: House, mobile: true },
  { href: "/buddy", label: "Buddy", icon: MessageCircleHeart, mobile: true },
  { href: "/notes", label: "Notes", icon: BookOpenText, mobile: true },
  { href: "/quiz", label: "Quiz", icon: SquareCheckBig, mobile: true },
  { href: "/planner", label: "Plan", icon: CalendarCheck, mobile: true },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn, mobile: false },
  { href: "/settings", label: "Settings", icon: Settings, mobile: false },
];
