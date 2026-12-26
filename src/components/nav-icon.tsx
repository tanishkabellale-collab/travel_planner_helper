import {
  Accessibility,
  Bot,
  Briefcase,
  Bus,
  Calendar,
  ClipboardCheck,
  Compass,
  FileText,
  Flag,
  Handshake,
  Heart,
  HelpCircle,
  Home,
  Languages,
  MessageSquare,
  PhoneCall,
  Plane,
  Receipt,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Users,
  Utensils,
  Wallet,
  Wifi,
  Zap,
} from "lucide-react";
import type { NavItemConfig } from "@/lib/navigation";

export function NavIcon({
  name,
  className = "h-5 w-5 shrink-0",
}: {
  name: NavItemConfig["icon"];
  className?: string;
}) {
  switch (name) {
    case "home":
      return <Home className={className} aria-hidden="true" />;
    case "compass":
      return <Compass className={className} aria-hidden="true" />;
    case "accessibility":
      return <Accessibility className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "users":
      return <Users className={className} aria-hidden="true" />;
    case "briefcase":
      return <Briefcase className={className} aria-hidden="true" />;
    case "calendar":
      return <Calendar className={className} aria-hidden="true" />;
    case "file":
      return <FileText className={className} aria-hidden="true" />;
    case "shield":
      return <Shield className={className} aria-hidden="true" />;
    case "bus":
      return <Bus className={className} aria-hidden="true" />;
    case "plane":
      return <Plane className={className} aria-hidden="true" />;
    case "utensils":
      return <Utensils className={className} aria-hidden="true" />;
    case "languages":
      return <Languages className={className} aria-hidden="true" />;
    case "wallet":
      return <Wallet className={className} aria-hidden="true" />;
    case "scale":
      return <Scale className={className} aria-hidden="true" />;
    case "receipt":
      return <Receipt className={className} aria-hidden="true" />;
    case "shieldAlert":
      return <ShieldAlert className={className} aria-hidden="true" />;
    case "stethoscope":
      return <Stethoscope className={className} aria-hidden="true" />;
    case "phone":
      return <PhoneCall className={className} aria-hidden="true" />;
    case "wifi":
      return <Wifi className={className} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} aria-hidden="true" />;
    case "messageSquare":
      return <MessageSquare className={className} aria-hidden="true" />;
    case "handshake":
      return <Handshake className={className} aria-hidden="true" />;
    case "heart":
      return <Heart className={className} aria-hidden="true" />;
    case "bot":
      return <Bot className={className} aria-hidden="true" />;
    case "flag":
      return <Flag className={className} aria-hidden="true" />;
    case "help":
      return <HelpCircle className={className} aria-hidden="true" />;
    case "clipboardCheck":
      return <ClipboardCheck className={className} aria-hidden="true" />;
  }
}
