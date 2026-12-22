import { spawn, type ChildProcessByStdio } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable } from "node:stream";
import Debug from "../structures/Debug.ts";

export interface YouTubeEntry {
  id: string;
  title?: string;
  ie_key?: string;
  live_status?: string | null;
}

export interface YouTubeInfo extends YouTubeEntry {
  _type?: string;
  entries?: YouTubeEntry[];
}

type YtDlpProcess = ChildProcessByStdio<null, Readable, Readable>;

/**
 * Converts the YTCOOKIES header ("name=value; name=value") to the cookie file format yt-dlp reads
 */
function formatCookieFile(header: string) {
  const lines = header.split(";").flatMap((pair) => {
    const separator = pair.indexOf("=");
    if (separator === -1) return [];
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    return [[".youtube.com", "TRUE", "/", "TRUE", "0", name, value].join("\t")];
  });
  return `# Netscape HTTP Cookie File\n${lines.join("\n")}\n`;
}

/**
 * Describes whether YTCOOKIES is usable, without revealing any cookie values
 */
export function getCookieStatus(): string {
  const header = process.env.YTCOOKIES;
  if (!header) return "YTCOOKIES is not set";
  const names = new Set(header.split(";").map((pair) => pair.split("=")[0].trim()));
  const hasSession = ["SAPISID", "__Secure-1PAPISID", "__Secure-3PAPISID"].some((name) => names.has(name));
  if (!hasSession || !names.has("LOGIN_INFO")) {
    return "YTCOOKIES is set, but it is missing the cookies of a signed-in YouTube account";
  }
  return "YTCOOKIES is set and has sign-in cookies";
}

function startYtDlp(args: string[]) {
  const options = [
    "--ignore-config",
    "--quiet",
    // yt-dlp needs a JavaScript runtime for YouTube, so give it the one running the bot
    "--js-runtimes",
    `node:${process.execPath}`,
  ];

  // yt-dlp writes to its cookie file on exit, so processes can't share one
  let cookieDir: string | undefined;
  if (process.env.YTCOOKIES) {
    cookieDir = mkdtempSync(join(tmpdir(), "discord-music-bot-"));
    const cookieFile = join(cookieDir, "cookies.txt");
    writeFileSync(cookieFile, formatCookieFile(process.env.YTCOOKIES), { mode: 0o600 });
    options.push("--cookies", cookieFile);
  }

  const child = spawn("yt-dlp", [...options, ...args], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  let stderr = "";
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
    stderr = (stderr + chunk).slice(-16_000);
  });
  child.once("close", () => {
    if (cookieDir) rmSync(cookieDir, { recursive: true, force: true });
  });

  return { child, getStderr: () => stderr.trim() };
}

/**
 * Rejects if the process fails to start, fails, or exceeds the time limit before 'ready' settles
 */
async function waitFor<T>(
  { child, getStderr }: { child: YtDlpProcess; getStderr: () => string },
  timeoutMs: number,
  ready: Promise<T>,
): Promise<T> {
  let timeout: NodeJS.Timeout | undefined;
  const failure = new Promise<never>((_, reject) => {
    child.once("error", (error: NodeJS.ErrnoException) => {
      reject(
        error.code === "ENOENT"
          ? new Error("yt-dlp is not installed or is not on the PATH.")
          : error,
      );
    });
    child.once("close", (code) => {
      if (code !== 0) reject(new Error(getStderr() || `yt-dlp exited with code ${code}`));
    });
    timeout = setTimeout(() => reject(new Error("yt-dlp timed out.")), timeoutMs);
  });

  try {
    return await Promise.race([ready, failure]);
  } catch (error) {
    child.stdout.destroy();
    child.kill();
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Gets details of a video, playlist, or search without opening each video in a list
 */
export async function getYouTubeInfo(target: string, limit?: number): Promise<YouTubeInfo> {
  const args = ["--dump-single-json", "--flat-playlist"];
  if (limit !== undefined) args.push("--playlist-end", String(limit));
  const ytDlp = startYtDlp([...args, "--", target]);

  let output = "";
  ytDlp.child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
    output += chunk;
  });
  const finished = new Promise<void>((resolve) => {
    ytDlp.child.once("close", (code) => {
      if (code === 0) resolve();
    });
  });
  await waitFor(ytDlp, 60_000, finished);
  return JSON.parse(output) as YouTubeInfo;
}

/**
 * Opens the audio of a video. Destroying the returned stream also ends the download.
 */
export async function openYouTubeAudio(url: string): Promise<Readable> {
  // YouTube randomly refuses some downloads with HTTP 403, and a new attempt usually works
  const maxAttempts = 4;
  for (let attempt = 1; ; attempt++) {
    try {
      return await startYouTubeAudio(url);
    } catch (error) {
      const isRefused = error instanceof Error && error.message.includes("HTTP Error 403");
      if (!isRefused || attempt === maxAttempts) throw error;
    }
  }
}

async function startYouTubeAudio(url: string): Promise<Readable> {
  const ytDlp = startYtDlp([
    "--no-playlist",
    "--format",
    "bestaudio[acodec=opus]/bestaudio/best",
    "--output",
    "-",
    "--",
    url,
  ]);
  const { child, getStderr } = ytDlp;
  const { stdout } = child;

  // Wait for audio, so that failures are reported instead of playing an empty stream
  let onReadable = () => {};
  const firstAudio = new Promise<void>((resolve, reject) => {
    onReadable = () => {
      if (stdout.readableLength > 0) resolve();
      // Reading an ended stream lets the process close, which reports the failure
      else stdout.read();
    };
    stdout.on("readable", onReadable);
    child.once("close", () => reject(new Error(getStderr() || "yt-dlp returned no audio.")));
  });
  await waitFor(ytDlp, 30_000, firstAudio);
  stdout.off("readable", onReadable);

  let stopped = false;
  stdout.once("close", () => {
    stopped = !stdout.readableEnded;
    if (stopped) child.kill();
  });
  child.once("close", (code) => {
    if (code !== 0 && !stopped) Debug.error(getStderr() || `yt-dlp exited with code ${code}`);
  });
  return stdout;
}
