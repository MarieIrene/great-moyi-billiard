import { FaqsManager } from "@/components/admin/ContentManager";
import { adminPage } from "@/lib/admin";
import { getFaqs } from "@/lib/db";

export const metadata = { title: "Questions" };

export default adminPage(async () => <FaqsManager items={await getFaqs()} />);
