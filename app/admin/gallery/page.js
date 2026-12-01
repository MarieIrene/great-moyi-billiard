import { GalleryManager } from "@/components/admin/ContentManager";
import { adminPage } from "@/lib/admin";
import { getGallery } from "@/lib/db";

export const metadata = { title: "Gallery" };

export default adminPage(async () => <GalleryManager items={await getGallery()} />);
