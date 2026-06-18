import { NextRequest, NextResponse } from "next/server";

const popularVideos = [
  "dQw4w9WgXcQ", // Rick Astley - Never Gonna Give You Up
  "UOxkGD8q1Tk", // K/DA - POP/STARS
  "fB8TyLTD7EE", // RISE
  "r6zIGXun57U", // Legends Never Die
  "aR-KAldshAE", // Warriors (2020)
  "fmI_Ndrxy14", // Warriors (Imagine Dragons)
  "jfKfPfyJRdk", // Lofi Girl study beats
  "kJQP7kiw5Fk", // Luis Fonsi - Despacito
  "9bZkp7q19f0", // PSY - GANGNAM STYLE
  "JGwWNGJdvx8", // Ed Sheeran - Shape of You
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const platform = (searchParams.get("platform") || "youtube").toLowerCase();
    const q = searchParams.get("q") || "random";
    const type = (searchParams.get("type") || "track").toLowerCase();

    if (platform === "youtube") {
      if (q.toLowerCase() === "random" || q.toLowerCase() === "any" || q.toLowerCase() === "something") {
        const randomId = popularVideos[Math.floor(Math.random() * popularVideos.length)];
        return NextResponse.redirect(`https://www.youtube.com/watch?v=${randomId}`);
      }

      // Fetch YouTube search page to parse first video ID
      try {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
        const response = await fetch(searchUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
          },
        });

        if (response.ok) {
          const html = await response.text();
          // Find first videoId in ytInitialData JSON
          const match = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
          if (match && match[1]) {
            return NextResponse.redirect(`https://www.youtube.com/watch?v=${match[1]}`);
          }
        }
      } catch (err) {
        console.error("YouTube search scrape failed, falling back:", err);
      }

      // Fallback: standard search results page
      return NextResponse.redirect(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
    }

    if (platform === "spotify") {
      if (q.toLowerCase() === "random" || q.toLowerCase() === "any" || q.toLowerCase() === "something") {
        return NextResponse.redirect("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGo3hBM1");
      }

      // Search Google for the open.spotify.com link
      try {
        const typePath = type === "playlist" ? "playlist" : "track";
        const googleUrl = `https://www.google.com/search?q=site:open.spotify.com/${typePath}+${encodeURIComponent(q)}`;
        const response = await fetch(googleUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
          },
        });

        if (response.ok) {
          const html = await response.text();
          const regex = new RegExp(`open\\.spotify\\.com/${typePath}/([a-zA-Z0-9]{22})`, 'i');
          const match = html.match(regex);
          if (match && match[1]) {
            return NextResponse.redirect(`https://open.spotify.com/${typePath}/${match[1]}`);
          }
        }
      } catch (err) {
        console.error("Spotify search scrape failed:", err);
      }

      // Fallback: search page
      if (type === "playlist") {
        return NextResponse.redirect(`https://open.spotify.com/search/${encodeURIComponent(q)}/playlists`);
      }
      return NextResponse.redirect(`https://open.spotify.com/search/${encodeURIComponent(q)}`);
    }

    // Default fallback
    return NextResponse.redirect("https://www.google.com");
  } catch (error) {
    console.error("Play redirect error:", error);
    return NextResponse.redirect("https://www.youtube.com");
  }
}
