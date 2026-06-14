/** Human-friendly rendering of a duration given in seconds. */
export function humanDuration(seconds: number): string {
  const units: [number, string][] = [
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
    [1, "second"],
  ];
  for (const [size, name] of units) {
    if (seconds % size === 0 && seconds >= size) {
      const n = seconds / size;
      return `${n} ${name}${n === 1 ? "" : "s"}`;
    }
  }
  return `${seconds} seconds`;
}

export interface PromptParams {
  token: string;
  appUrl: string;
  fileExpirySeconds: number;
  singleUse: boolean;
}

/**
 * Produces the copy-paste prompt a user hands to their AI agent. It embeds the
 * secret upload key and the curl command needed to upload a file.
 */
export function buildAgentPrompt({
  token,
  appUrl,
  fileExpirySeconds,
  singleUse,
}: PromptParams): string {
  const uploadUrl = `${appUrl}/api/v1/upload`;
  const expiry = humanDuration(fileExpirySeconds);
  const useNote = singleUse
    ? "This key is single-use — it works for exactly one upload, then stops working."
    : "This key may be used for multiple uploads until it expires or is revoked.";

  return `You can upload a file to AgentFiles using the single-use key and API below.

Upload key: ${token}
Upload URL: ${uploadUrl}

${useNote}
Any file you upload will automatically expire and be deleted after ${expiry}.

To upload a file (replace ./app.apk with the path to your file), run:

curl -sS -X POST "${uploadUrl}" \\
  -H "X-Upload-Key: ${token}" \\
  -H "X-Filename: app.apk" \\
  --data-binary @./app.apk

The response is JSON containing a "downloadUrl" you can share. Report that URL back to me once the upload succeeds.`;
}
