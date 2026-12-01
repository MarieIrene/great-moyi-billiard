import { FiCalendar, FiEdit3, FiMapPin, FiRefreshCw, FiSettings, FiShield, FiTool, FiTruck } from "react-icons/fi";

export const SERVICE_ICONS = {
  tool: FiTool, truck: FiTruck, settings: FiSettings, refresh: FiRefreshCw,
  calendar: FiCalendar, edit: FiEdit3, pin: FiMapPin, shield: FiShield,
};

export default function ServiceIcon({ name }) {
  const Icon = SERVICE_ICONS[name] || FiTool;
  return <Icon aria-hidden="true" />;
}
