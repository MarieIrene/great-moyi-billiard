import { ServicesManager } from "@/components/admin/ContentManager";
import { adminPage } from "@/lib/admin";
import { getServices } from "@/lib/db";

export const metadata = { title: "Services" };

export default adminPage(async () => <ServicesManager items={await getServices()} />);
