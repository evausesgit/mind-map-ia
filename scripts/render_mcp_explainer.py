"""Render an explainer animation (MCP explainer, Sales Trading Copilot…) to MP4, frame by frame.

The page exposes its GSAP timeline in `?record=1` mode; each frame is seeked
exactly and screenshotted, so the video is smooth regardless of machine speed.

Usage (from repo root):
    uv run --with playwright python scripts/render_mcp_explainer.py \
        [--page web/animations/sales-trader-copilot.html] \
        [--out web/animations/mcp-agentic-architecture.mp4] [--fps 30] \
        [--chromium /usr/bin/chromium] [--audio web/animations/ai-value/narration-en.mp3] [--lang fr]

--audio muxes a voice-over track (starting at t=0) into the video.

--out defaults to the page path with an .mp4 extension.

Requires ffmpeg on PATH and a Chromium (Playwright's bundled one or system).
"""
import argparse
import asyncio
import pathlib
import subprocess

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / "web" / "animations" / "mcp-agentic-architecture.html"


async def render(page_path: pathlib.Path, out: pathlib.Path, fps: int, chromium: str | None, width: int, height: int, lang: str | None = None) -> None:
    async with async_playwright() as p:
        launch = {"args": ["--no-sandbox"]}
        if chromium:
            launch["executable_path"] = chromium
        browser = await p.chromium.launch(**launch)
        page = await browser.new_page(viewport={"width": width, "height": height})
        await page.goto(page_path.resolve().as_uri() + "?record=1" + (f"&lang={lang}" if lang else ""), wait_until="domcontentloaded")
        await page.wait_for_selector("body[data-ready='1']", state="attached", timeout=15000)
        duration = await page.evaluate("__explainer.duration")
        frames = int(duration * fps) + 1
        print(f"Rendering {duration:.1f}s → {frames} frames at {fps} fps → {out}")

        ffmpeg = subprocess.Popen(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(fps),
             "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "16",
             "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)],
            stdin=subprocess.PIPE,
        )
        for i in range(frames):
            await page.evaluate(f"void __explainer.seek({i / fps})")
            ffmpeg.stdin.write(await page.screenshot(type="png"))
            if i % (fps * 10) == 0:
                print(f"  {i / fps:5.1f}s")
        ffmpeg.stdin.close()
        ffmpeg.wait()
        await browser.close()


def mux_audio(video: pathlib.Path, audio: pathlib.Path) -> None:
    tmp = video.with_suffix(".silent.mp4")
    video.replace(tmp)
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(tmp), "-i", str(audio),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
         "-movflags", "+faststart", str(video)],
        check=True,
    )
    tmp.unlink()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--page", default=str(PAGE), help="animation page to render")
    ap.add_argument("--out", default=None, help="output MP4 (default: page path with .mp4)")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--audio", default=None, help="voice-over track to mux in (starts at t=0)")
    ap.add_argument("--lang", default=None, help="page language, for pages that read ?lang= (en, fr)")
    ap.add_argument("--chromium", default=None, help="path to a Chromium binary (default: Playwright's)")
    a = ap.parse_args()
    page = pathlib.Path(a.page)
    out = pathlib.Path(a.out) if a.out else page.with_suffix(".mp4")
    asyncio.run(render(page, out, a.fps, a.chromium, a.width, a.height, a.lang))
    if a.audio:
        mux_audio(out, pathlib.Path(a.audio))


if __name__ == "__main__":
    main()
