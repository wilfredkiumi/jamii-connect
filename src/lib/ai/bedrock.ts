import { AnthropicBedrock, AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk';
import { awsCredentialsProvider } from '@vercel/functions/oidc';

/**
 * Claude on Amazon Bedrock, in the London region so member data stays in the
 * UK. Vercel assumes the same kind of OIDC role as photo storage, so no AWS
 * keys live in Vercel.
 *
 * Two Bedrock APIs are supported (BEDROCK_API):
 * - "runtime" (default): bedrock-runtime InvokeModel. Works with the models
 *   this AWS account has today (Claude Sonnet 4.6 / Opus 4.6 in eu-west-2).
 *   IAM: bedrock:InvokeModel on the model / inference profile.
 * - "mantle": the newer Bedrock Messages endpoint, needed for Claude 5.x
 *   models once AWS enables them. IAM: bedrock-mantle:CreateInference.
 *
 * Every AI feature is optional: when Bedrock isn't configured or a call
 * fails, callers fall back to a non-AI result rather than erroring.
 */

// Default: Claude Sonnet 4.6, the best model enabled on the account today.
// Set BEDROCK_MODEL_ID (and BEDROCK_API=mantle) to move to Claude Opus 5.5
// (anthropic.claude-opus-5-5) once AWS enables it.
const DEFAULT_MODEL = 'anthropic.claude-sonnet-4-6';

// The runtime API carries the version in the request body. Claude 4.6 models
// on bedrock-runtime take the Bedrock version string, not the SDK default.
const RUNTIME_VERSION = 'bedrock-2023-05-31';

type BedrockClient = AnthropicBedrock | AnthropicBedrockMantle;
let client: BedrockClient | null = null;

export function aiEnabled(): boolean {
  return process.env.AI_ENABLED === 'true' && Boolean(process.env.AI_ROLE_ARN || process.env.AWS_ROLE_ARN);
}

export function bedrockApi(): 'runtime' | 'mantle' {
  return process.env.BEDROCK_API === 'mantle' ? 'mantle' : 'runtime';
}

function bedrock(): BedrockClient {
  if (client) return client;
  const roleArn = process.env.AI_ROLE_ARN || process.env.AWS_ROLE_ARN;
  if (!roleArn) throw new Error('AI is not configured');
  const common = {
    awsRegion: process.env.BEDROCK_REGION || 'eu-west-2',
    providerChainResolver: async () => awsCredentialsProvider({ roleArn }),
    timeout: 20_000,
    maxRetries: 1,
  };
  client =
    bedrockApi() === 'mantle'
      ? new AnthropicBedrockMantle(common)
      : new AnthropicBedrock({
          ...common,
          defaultHeaders: { 'anthropic-version': process.env.BEDROCK_ANTHROPIC_VERSION || RUNTIME_VERSION },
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
