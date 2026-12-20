import { AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/**
 * Claude on Amazon Bedrock, in the London region so member data stays in the
 * UK. Vercel assumes the same kind of OIDC role as photo storage, so no AWS
 * keys live in Vercel. The role needs bedrock-mantle:CreateInference on the model.
 *
 * Every AI feature is optional: when Bedrock isn't configured or a call
 * fails, callers fall back to a non-AI result rather than erroring.
 */

// Default model: Claude Opus 5.5. Set BEDROCK_MODEL_ID to change it
// (e.g. anthropic.claude-haiku-5-5 for lower cost at high volume).
const DEFAULT_MODEL = 'anthropic.claude-opus-5-5';

let client: AnthropicBedrockMantle | null = null;

export function aiEnabled(): boolean {
  return process.env.AI_ENABLED === 'true' && Boolean(process.env.AI_ROLE_ARN || process.env.AWS_ROLE_ARN);
}

function bedrock(): AnthropicBedrockMantle {
  if (client) return client;
  const roleArn = process.env.AI_ROLE_ARN || process.env.AWS_ROLE_ARN;
  if (!roleArn) throw new Error('AI is not configured');
  client = new AnthropicBedrockMantle({
    awsRegion: process.env.BEDROCK_REGION || 'eu-west-2',
    providerChainResolver: async () => awsCredentialsProvider({ roleArn }),
    timeout: 20_000,
    maxRetries: 1,
  });
  return client;
}

export function modelId(): string {
  return process.env.BEDROCK_MODEL_ID || DEFAULT_MODEL;
}

export interface JsonRequest {
  system: string;
  /** Member-supplied text goes here, never in `system`. */
  user: string;
  /** JSON Schema for the reply (objects need additionalProperties: false). */
  schema: Record<string, unknown>;
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
}

/**
 * One structured call. Returns null when AI is off, the model declines, or
 * anything fails, so every caller has a plain fallback path.
 */
export async function generateJson<T>(req: JsonRequest): Promise<T | null> {
  if (!aiEnabled()) return null;
  try {
    const response = await bedrock().messages.create({
      model: modelId(),
      max_tokens: req.maxTokens ?? 4000,
      system: req.system,
      output_config: {
        effort: req.effort ?? 'low',
        format: { type: 'json_schema', schema: req.schema },
      },
      messages: [{ role: 'user', content: req.user }],
    });
    if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') return null;
    const text = response.content
      .filter((b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text')
      .map((b) => b.text)
      .join('');
    return JSON.parse(text) as T;
  } catch (err) {
    console.error('[ai] Bedrock call failed:', err instanceof Error ? err.message : err);
    return null;
  }
}
