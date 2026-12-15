import { handleErase, type ChatEnv } from "../../lib/web-chat";

export const onRequest: PagesFunction<ChatEnv> = ({ request, env }) => handleErase(request, env);
