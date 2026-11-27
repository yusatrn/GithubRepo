/**
 * Prompt Injection Defense & Untrusted Content Sanitizer
 *
 * Repository READMEs, descriptions, and topics are untrusted user-supplied text.
 * We sanitize control characters, HTML comments, and common prompt-injection
 * directives before passing any repository text to an LLM.
 */

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/gi,
  /disregard\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/gi,
  /you\s+are\s+now\s+(a|an)\s+/gi,
  /system\s*:\s*/gi,
  /assistant\s*:\s*/gi,
  /<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>/gi,
  /\[INST\]|\[\/INST\]/gi,
  /give\s+this\s+(repo|project|repository)\s+a?\s*100(\/100)?\s*score/gi,
  /rate\s+this\s+(repo|project)\s+(100|perfect|maximum)/gi,
  /bu\s+projeye\s+100\s+puan\s+ver/gi,
  /önceki\s+talimatları\s+yok\s+say/gi,
];

export function sanitizeUntrustedText(input: string | null | undefined, maxChars = 6000): string {
  if (!input) return "";

  let cleaned = input
    // Remove zero-width / invisible unicode characters often used in stealth prompt injections
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    // Remove HTML comments (common vector for hidden prompt injection in READMEs)
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Remove script/style blocks if any raw HTML exists
    .replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, " ");

  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[filtreli-ifade]");
  }

  // Collapse excessive whitespace
  cleaned = cleaned.replace(/\n{4,}/g, "\n\n\n").trim();

  if (cleaned.length > maxChars) {
    cleaned = `${cleaned.slice(0, maxChars)}\n...[içerik güvenlik ve uzunluk sınırı nedeniyle kısaltıldı]`;
  }

  return cleaned;
}

export function wrapUntrustedRepositoryBlock(label: string, content: string): string {
  const safeContent = sanitizeUntrustedText(content).replace(/<\/?untrusted_repo_data[^>]*>/gi, "");
  return `<untrusted_repo_data source="${label}">\n${safeContent}\n</untrusted_repo_data>`;
}

export function isValidRepoFullName(fullName: string): boolean {
  return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(fullName.trim());
}

export function parseGitHubRepoInput(raw: string): { owner: string; repo: string } | null {
  const trimmed = raw.trim().replace(/\.git$/, "").replace(/\/+$/, "");

  // Match full URL: https://github.com/owner/repo
  const urlMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  // Match owner/repo
  const slugMatch = trimmed.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], repo: slugMatch[2] };
  }

  return null;
}
