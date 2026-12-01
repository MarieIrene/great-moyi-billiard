import { ProductsManager } from "@/components/admin/ContentManager";
import { adminPage } from "@/lib/admin";
import { getProducts } from "@/lib/db";

export const metadata = { title: "Products" };

export default adminPage(async () => <ProductsManager items={await getProducts()} />);
