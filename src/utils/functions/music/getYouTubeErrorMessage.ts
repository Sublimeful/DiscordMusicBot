export function getYouTubeErrorMessage(error: unknown): string | undefined {
  if (!(error instanceof Error)) return;

  if (/sign in to confirm|captcha challenge/i.test(error.message)) {
    return "YouTube requires sign-in for requests from this server.";
  }

  if (/video (?:is )?(?:private|unavailable)|live stream recording is not available/i.test(error.message)) {
    return "This video is unavailable on YouTube.";
  }
}
