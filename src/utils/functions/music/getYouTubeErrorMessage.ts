export function getYouTubeErrorMessage(error: unknown): string | undefined {
  if (!(error instanceof Error)) return;

  if (/yt-dlp is not installed/.test(error.message)) {
    return "yt-dlp isn't installed on the bot's server, so I can't use YouTube.";
  }

  if (/confirm your age/i.test(error.message)) {
    return "This video is age-restricted on YouTube.";
  }

  if (/sign in to confirm|captcha challenge/i.test(error.message)) {
    if (/cookies are no longer valid/i.test(error.message)) {
      return "The bot's YouTube cookies have expired. Export new ones and update YTCOOKIES.";
    }
    return process.env.YTCOOKIES
      ? "YouTube is blocking this server, even with the YTCOOKIES that are set."
      : "YouTube requires sign-in for requests from this server.";
  }

  if (/private video|video (?:is )?(?:private|unavailable|not available)|live event will begin|premieres in/i.test(error.message)) {
    return "This video is unavailable on YouTube.";
  }
}
