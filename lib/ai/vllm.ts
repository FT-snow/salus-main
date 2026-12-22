import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

let vllmClient: ReturnType<typeof createOpenAICompatible> | null = null;

function getClient() {
  if (vllmClient) return vllmClient;

  const apiKey = process.env.VLLM_API_KEY;
  const baseURL = process.env.VLLM_BASE_URL;
  if (!apiKey || !baseURL) {
    return null;
  }

  vllmClient = createOpenAICompatible({
    name: 'VLLM | Vast.ai',
    apiKey,
    baseURL,
  });

  return vllmClient;
}

export function isVllmConfigured(): boolean {
  return !!(process.env.VLLM_API_KEY && process.env.VLLM_BASE_URL);
}

export function vllm(model: string) {
  const client = getClient();
  if (!client) {
    throw new Error('VLLM_API_KEY or VLLM_BASE_URL is not set');
  }

  return client(model);
}
