import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import dotenv from "dotenv";
import {
  generateChatMessages,
  signSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
  type GenerateChatBody,
} from "./lib/serverHandlers.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.post("/api/admin/login", (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown };
    if (
      typeof body?.username !== "string" ||
      typeof body?.password !== "string"
    ) {
      res
        .status(400)
        .json({ error: "아이디와 비밀번호를 정확히 입력해 주세요." });
      return;
    }

    const username = body.username.trim();
    const password = body.password;

    if (!verifyAdminCredentials(username, password)) {
      res
        .status(401)
        .json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
      return;
    }

    const token = signSessionToken(username);
    res.json({ token, username });
  });

  app.get("/api/admin/session", (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.json({ authenticated: false });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    const verified = verifySessionToken(token);
    if (!verified.valid) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, username: verified.username });
  });

  app.post("/api/generate-chat", async (req, res) => {
    try {
      const messages = await generateChatMessages(
        (req.body || {}) as GenerateChatBody,
      );
      res.json({ messages });
    } catch (err: unknown) {
      const statusCode =
        typeof (err as { statusCode?: number })?.statusCode === "number"
          ? (err as { statusCode: number }).statusCode
          : 500;
      const message =
        err instanceof Error
          ? err.message
          : "AI 대화 생성 중 오류가 발생했습니다.";
      console.error("Gemini generate-chat error:", err);
      res.status(statusCode).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
