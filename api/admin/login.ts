import type { IncomingMessage, ServerResponse } from "http";
import {
  signSessionToken,
  verifyAdminCredentials,
} from "../../lib/serverHandlers.js";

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

  const parsed =
    typeof req.body === "string"
      ? (JSON.parse(req.body) as { username?: unknown; password?: unknown })
      : ((req.body || {}) as { username?: unknown; password?: unknown });

  if (
    typeof parsed?.username !== "string" ||
    typeof parsed?.password !== "string"
  ) {
    res
      .status(400)
      .json({ error: "아이디와 비밀번호를 정확히 입력해 주세요." });
    return;
  }

  const username = parsed.username.trim();
  const password = parsed.password;

  if (!verifyAdminCredentials(username, password)) {
    res
      .status(401)
      .json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
    return;
  }

  const token = signSessionToken(username);
  res.status(200).json({ token, username });
}
