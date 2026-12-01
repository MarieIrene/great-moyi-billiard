import SettingsForm from "@/components/admin/SettingsForm";
import { adminPage } from "@/lib/admin";
import { getSettings } from "@/lib/db";

export const metadata = { title: "Settings" };

export default adminPage(async () => <SettingsForm settings={await getSettings()} />);
