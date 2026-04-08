/**
 * Gemini AI Service for Fake News Verification
 * Cross-checks news claims and returns structured verdicts
 */

export type VerdictType = 'real' | 'fake' | 'uncertain';

export interface VerificationSource {
  name: string;
  url?: string;
}

export interface VerificationResult {
  verdict: VerdictType;
  confidence: number; // 0-100
  explanation: string;
  keyFindings: string[];
  sources: VerificationSource[];
  timestamp: number;
  originalText: string;
}

const SYSTEM_PROMPT = `You are a professional fact-checker and news verification expert. Your job is to analyze news claims and determine their veracity.

When given a news claim or article snippet, you must:
1. Analyze the claim for factual accuracy based on your knowledge
2. Consider if the claim contains common misinformation patterns (sensationalism, misleading statistics, out-of-context quotes, fabricated sources)
3. Cross-reference with known facts and established information
4. Provide a clear verdict with reasoning

IMPORTANT: You must respond ONLY with valid JSON in EXACTLY this format, no other text:
{
  "verdict": "real" | "fake" | "uncertain",
  "confidence": <number 0-100>,
  "explanation": "<2-3 sentence explanation of your analysis>",
  "keyFindings": ["<finding 1>", "<finding 2>", "<finding 3>"],
  "sources": [{"name": "<source name>", "url": "<optional url>"}]
}

Rules for verdict:
- "real": The claim appears to be factually accurate based on available evidence (confidence >= 70)
- "fake": The claim appears to contain false or misleading information (confidence >= 70)
- "uncertain": Cannot determine the veracity with sufficient confidence, or the claim is partially true/false

Be objective, thorough, and honest. If you genuinely cannot verify a claim, say so.`;

export async function verifyNews(
  text: string,
  apiKey: string
): Promise<VerificationResult> {
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error('API key is required. Please add your Gemini API key in Settings.');
  }

  if (!text || text.trim().length < 10) {
    throw new Error('Please enter a longer news claim to verify (at least 10 characters).');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`;

  const body = {
    contents: [
      {
        parts: [
          {
            text: `${SYSTEM_PROMPT}\n\nNews claim to verify:\n"${text.trim()}"`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    },
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (networkError) {
    throw new Error('Network error. Please check your internet connection and try again.');
  }

  if (!response.ok) {
    if (response.status === 400) {
      throw new Error('Invalid API key. Please check your Gemini API key in Settings.');
    }
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please wait a moment and try again.');
    }
    if (response.status === 403) {
      throw new Error('API key unauthorized. Please verify your Gemini API key has access to the Generative Language API.');
    }
    throw new Error(`API error (${response.status}). Please try again later.`);
  }

  const data = await response.json();

  // Extract the text response from Gemini
  const responseText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!responseText) {
    throw new Error('Unexpected response from AI. Please try again.');
  }

  // Parse the JSON response
  let parsed: any;
  try {
    // Try to extract JSON from the response (in case it's wrapped in markdown code blocks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    } else {
      parsed = JSON.parse(responseText);
    }
  } catch {
    throw new Error('Could not parse AI response. Please try again.');
  }

  // Validate and normalize the response
  const verdict: VerdictType =
    parsed.verdict === 'real' || parsed.verdict === 'fake' || parsed.verdict === 'uncertain'
      ? parsed.verdict
      : 'uncertain';

  const confidence = Math.min(100, Math.max(0, Number(parsed.confidence) || 50));

  return {
    verdict,
    confidence,
    explanation: String(parsed.explanation || 'Analysis complete.'),
    keyFindings: Array.isArray(parsed.keyFindings)
      ? parsed.keyFindings.map(String).slice(0, 5)
      : [],
    sources: Array.isArray(parsed.sources)
      ? parsed.sources
          .map((s: any) => ({
            name: String(s.name || 'Unknown'),
            url: s.url ? String(s.url) : undefined,
          }))
          .slice(0, 5)
      : [],
    timestamp: Date.now(),
    originalText: text.trim(),
  };
}
