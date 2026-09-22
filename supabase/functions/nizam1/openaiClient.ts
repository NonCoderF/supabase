import type { ChatMessage } from "./history.ts";

export type OpenAIMessage = ChatMessage | {
  role: "system";
  content: string;
};

export type OpenAIResult =
  | { ok: true; message: string }
  | { ok: false; status: number; body: string };

export const callOpenAIChat = async (
  apiKey: string,
  messages: OpenAIMessage[],
  maxTokens = 180,
): Promise<OpenAIResult> => {
  const openAIResponse = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        max_tokens: maxTokens,
        temperature: 0.7,
      }),
    },
  );

  if (!openAIResponse.ok) {
    return {
      ok: false,
      status: openAIResponse.status,
      body: await openAIResponse.text(),
    };
  }

  const data = await openAIResponse.json();

  return {
    ok: true,
    message: data?.choices?.[0]?.message?.content?.trim() ?? "Server ka problem hai!",
  };
};
