import { permanentRedirect } from "next/navigation";

// The table designer was removed; old links open the shop's pool tables.
export default function CustomizePage() {
  permanentRedirect("/products?category=tables");
}
