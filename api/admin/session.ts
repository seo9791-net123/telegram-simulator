import type { IncomingMessage, ServerResponse } from "http";
import { verifySessionToken } from "../../lib/serverHandlers.js";

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(
  req: IncomingMessage,
  res: VercelResponse,
) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(200).json({ authenticated: false });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  const verified = verifySessionToken(token);
  if (!verified.valid) {
    res.status(200).json({ authenticated: false });
    return;
  }

  res.status(200).json({ authenticated: true, username: verified.username });
}
