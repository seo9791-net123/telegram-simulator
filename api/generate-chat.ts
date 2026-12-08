import type { IncomingMessage, ServerResponse } from "http";
import {
  generateChatMessages,
  type GenerateChatBody,
} from "../lib/serverHandlers.js";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  try {
    const body =
      typeof req.body === "string"
        ? (JSON.parse(req.body) as GenerateChatBody)
        : ((req.body || {}) as GenerateChatBody);
    const messages = await generateChatMessages(body);
    res.status(200).json({ messages });
  } catch (err: unknown) {
    const statusCode =
      typeof (err as { statusCode?: number })?.statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;
    const message =
      err instanceof Error
        ? err.message
        : "AI 대화 생성 중 오류가 발생했습니다.";
    res.status(statusCode).json({ error: message });
  }
}
