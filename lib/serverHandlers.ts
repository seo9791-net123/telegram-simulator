import crypto from "crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

const DEFAULT_ADMIN_SALT = "telecraft_adm_v1_9f2a";
const DEFAULT_ADMIN_SCRYPT_HEX =
  "3244acd0d1fab20883031755f6d1af4c44e4ddbd8a295fd5d604b6f03d13a26e4e64283109607e965764ecbb4fd4da816dcbff1d72c34d1aa06eab3ef20def8a";

function sha256Buffer(input: string): Buffer {
  return crypto.createHash("sha256").update(input, "utf8").digest();
}

function safeEqualString(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function verifyAdminCredentials(
  username: string,
  password: string,
): boolean {
  const expectedUser = process.env.ADMIN_USERNAME?.trim() || "admin";
  if (!safeEqualString(username, expectedUser)) {
    return false;
  }

  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    return safeEqualString(password, envPassword);
  }

  const derived = crypto.scryptSync(password, DEFAULT_ADMIN_SALT, 64);
  const expected = Buffer.from(DEFAULT_ADMIN_SCRYPT_HEX, "hex");
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(username: string): string {
  const payload = {
    sub: username,
    role: "admin",
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string,
): { valid: boolean; username?: string } {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  if (!encoded || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  if (
    sig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
  ) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as { sub?: string; exp?: number };
    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }
    return { valid: true, username: payload.sub };
  } catch {
    return { valid: false };
  }
}

export interface GenerateChatBody {
  platform?: "telegram" | "kakaotalk";
  myName?: string;
  otherName?: string;
  otherStatus?: string;
  ageGroup?: string;
  topic?: string;
  tone?: string;
  startTime?: string;
}

const AGE_GUIDES: Record<string, string> = {
  "10대":
    "10대 한국인 말투: 짧은 호흡으로 여러 번 나눠 보내기, 초성체(ㅋㅋㅋ, ㄹㅇ, ㅇㅈ, ㄱㅊ, 헐), 자연스러운 줄임말과 띄어쓰기 생략, 가끔 가벼운 오타, 솔직하고 빠른 리액션.",
  "20대":
    "20대 한국인 말투: 자연스러운 일상 구어체, 친근한 축약어(걍, 어케, 완전, ㅠㅜ, ㅋㅋ), 상황에 맞는 존댓말/반말, 과하지 않은 이모지나 물결(~) 활용.",
  "30대":
    "30대 한국인 말투: 세련되고 현실적인 직장인·성인 구어체, 군더더기 없는 핵심 전달, 부드러운 쿠션어, 적당한 ㅎㅎ/^^/~ 활용.",
  "40대":
    "40대 한국인 말투: 안정적이고 신뢰감 있는 어조, 문장 끝 물결(~)이나 말줄임(..), 간결한 용건 위주, 상황에 따라 ^^ 또는 ㅎㅎ, 이모티콘 절제.",
  "50대 이상":
    "50대 이상 한국인 말투: 정중하거나 격식 있는 어조, 온점(...)이나 느낌표 활용, 따뜻한 인사말이나 이모지(😊, 👍, 🙏), 한 번에 비교적 완성된 문장으로 전송.",
};

export async function generateChatMessages(body: GenerateChatBody) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "GEMINI_API_KEY가 설정되지 않았습니다. 환경 변수 설정을 확인해 주세요.",
    ) as Error & { statusCode?: number };
    err.statusCode = 500;
    throw err;
  }

  const platform = body.platform === "kakaotalk" ? "kakaotalk" : "telegram";
  const myName =
    typeof body.myName === "string" && body.myName.trim()
      ? body.myName.trim().slice(0, 60)
      : "나";
  const otherName =
    typeof body.otherName === "string" && body.otherName.trim()
      ? body.otherName.trim().slice(0, 80)
      : "김부장";
  const otherStatus =
    typeof body.otherStatus === "string" && body.otherStatus.trim()
      ? body.otherStatus.trim().slice(0, 60)
      : "방금까지 접속함";
  const ageGroup =
    typeof body.ageGroup === "string" && AGE_GUIDES[body.ageGroup]
      ? body.ageGroup
      : "30대";
  const topic =
    typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim().slice(0, 200)
      : "일정 조율 및 확인";
  const tone =
    typeof body.tone === "string" && body.tone.trim()
      ? body.tone.trim().slice(0, 40)
      : "자연스럽고 현실적인";
  const startTime =
    typeof body.startTime === "string" &&
    /^\d{1,2}:\d{2}$/.test(body.startTime.trim())
      ? body.startTime.trim()
      : "11:15";

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const isKakao = platform === "kakaotalk";
  const systemInstruction = isKakao
    ? `당신은 한국인들이 매일 사용하는 실제 카카오톡(KakaoTalk) 모바일 대화 시나리오 작가입니다.
사용자가 지정한 인물 설정, 연령대, 주제, 톤에 맞춰 실제 카카오톡 채팅방에서 주고받는 것처럼 극도로 자연스럽고 생생한 한국어 대화 14~18개를 생성하세요.

규칙:
1. 실제 한국인의 카톡 호흡(짧게 끊어 보내기)을 철저히 따르세요: 한 문장을 길게 쓰지 말고, "아 잠시만요", "제가 지금 확인해보고", "바로 말씀드릴게요 ㅎㅎ"처럼 한 사람이 2~4개의 아주 짧은 말풍선을 같은 분(minute)에 연속으로 톡톡 보내는 리듬을 자주 쓰세요.
2. 발송 시간(time)은 "${startTime}" 전후부터 시작하여 24시간 HH:MM 형식(예: 11:28, 14:05)으로 작성하세요. 연속 말풍선은 동일한 분(minute)으로 맞춰서 카카오톡의 시간 묶기(같은 분의 마지막 말풍선 옆에만 시간 표시)가 자연스럽게 작동하도록 하세요.
3. 연령대 특성 (${AGE_GUIDES[ageGroup]})을 어휘, 문장 길이, 줄임말, 띄어쓰기 디테일에 자연스럽게 반영하세요.
4. 읽음 상태(readStatus): "me"가 보낸 메시지는 대부분 "read"(읽음)로 하되, 맨 마지막에 "me"가 보낸 미답장 메시지가 있다면 "sent"(안 읽음 숫자 1 표시)로 설정할 수 있습니다. "other"가 보낸 메시지는 "none"으로 설정하세요.
5. 과장된 번역투나 문어체를 절대 쓰지 말고, 실제 한국인이 카톡에서 쓰는 자연스러운 구어체만 사용하세요.`
    : `당신은 한국의 실제 모바일 메신저(텔레그램) 대화 시나리오 작가입니다.
사용자가 지정한 인물 설정, 연령대, 주제, 톤에 맞춰 실제 스마트폰 채팅방에서 주고받는 것처럼 자연스럽고 생생한 한국어 대화 12~14개를 생성하세요.

규칙:
1. 반드시 실제 메신저처럼 한 사람이 연속으로 2~3개의 짧은 말풍선을 보냈다가 상대가 답장하는 리듬(티키타카)을 섞으세요.
2. 발송 시간(time)은 "${startTime}" 전후부터 시작하여 대화 흐름에 맞게 1~4분씩 자연스럽게 증가하도록 HH:MM 형식으로 작성하세요. 같은 사람이 연속으로 보낼 때는 같은 분(minute)이거나 1분 차이로 자연스럽게 배치하세요.
3. 연령대 특성 (${AGE_GUIDES[ageGroup]})을 어휘, 문장 길이, 줄임말, 이모지 빈도, 띄어쓰기 디테일에 자연스럽게 반영하세요.
4. 읽음 상태(readStatus): "me"가 보낸 메시지는 대부분 "read"로 하되, 맨 마지막에 "me"가 보낸 미답장 메시지가 있다면 "sent"로 설정할 수 있습니다. "other"가 보낸 메시지는 "none"으로 설정하세요.
5. 과장된 번역투나 AI 같은 정형화된 문장을 피하고, 실제 한국인이 텔레그램으로 주고받는 구어체로 작성하세요.`;

  const prompt = `다음 조건으로 ${
    isKakao ? "카카오톡 대화 14~18개" : "텔레그램 대화 12~14개"
  }를 JSON 배열로 생성해 주세요:
- 내 닉네임: ${myName}
- 상대방 닉네임: ${otherName}
${isKakao ? "" : `- 상대방 상태 메시지: ${otherStatus}\n`}- 주요 대화 연령층: ${ageGroup}
- 대화 주제 및 상황: ${topic}
- 대화 톤/분위기: ${tone}`;

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            sender: {
              type: Type.STRING,
              description: "메시지 발신자 ('me' 또는 'other')",
            },
            text: {
              type: Type.STRING,
              description: "자연스러운 한국어 메시지 본문",
            },
            time: {
              type: Type.STRING,
              description: "HH:MM 형식의 발송 시간 (예: 11:20)",
            },
            readStatus: {
              type: Type.STRING,
              description:
                "'read'(더블체크), 'sent'(단일체크), 또는 'none'(상대방 메시지)",
            },
          },
          required: ["sender", "text", "time", "readStatus"],
        },
      },
    },
  });

  const rawText = (response.text ?? "[]").trim();
  const parsed = JSON.parse(rawText) as Array<{
    sender?: string;
    text?: string;
    time?: string;
    readStatus?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    const err = new Error(
      "생성된 대화가 비어 있습니다. 다시 시도해 주세요.",
    ) as Error & { statusCode?: number };
    err.statusCode = 502;
    throw err;
  }

  return parsed
    .filter((item) => typeof item.text === "string" && item.text.trim())
    .slice(0, 20)
    .map((item, idx) => {
      const sender = item.sender === "me" ? "me" : "other";
      const readStatus =
        sender === "me"
          ? item.readStatus === "sent"
            ? "sent"
            : "read"
          : "none";
      const time =
        typeof item.time === "string" && /^\d{1,2}:\d{2}$/.test(item.time)
          ? item.time
          : startTime;
      return {
        id: `gen-${Date.now()}-${idx}`,
        sender,
        type: "text" as const,
        text: item.text!.trim(),
        time,
        readStatus,
      };
    });
}
