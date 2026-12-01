import Messages from "@/components/admin/Messages";
import { adminPage } from "@/lib/admin";
import { getMessages } from "@/lib/db";

export const metadata = { title: "Messages" };

export default adminPage(async () => <Messages messages={await getMessages()} />);
