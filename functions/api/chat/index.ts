import { handleChat, type ChatEnv } from "../../lib/web-chat";

export const onRequest: PagesFunction<ChatEnv> = ({ request, env }) => handleChat(request, env);
