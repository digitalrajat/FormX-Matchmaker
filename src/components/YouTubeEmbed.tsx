import React, { useState } from "react";
import { Play, Video, Volume2, AlertCircle } from "lucide-react";

export function extractYouTubeId(url: string): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  // If already an 11-character video id
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Handle standard youtube URLs, youtu.be, shorts, and embeds
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = trimmed.match(regExp);

  return match && match[2].length === 11 ? match[2] : null;
}

interface YouTubeEmbedProps {
  url: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  title?: string;
  className?: string;
  primaryColor?: string;
}

export default function YouTubeEmbed({
  url,
  autoplay = true,
  muted = true,
  loop = true,
  title = "Embedded YouTube Video",
  className = "",
  primaryColor = "#6366f1",
}: YouTubeEmbedProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const videoId = extractYouTubeId(url);

  if (!videoId) {
    return (
      <div className="w-full aspect-video rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="w-8 h-8 text-amber-400 mb-2" />
        <p className="text-xs text-slate-300 font-semibold">Invalid YouTube link</p>
        <p className="text-[11px] text-slate-500 max-w-xs mt-1 truncate">{url}</p>
      </div>
    );
  }

  // Construct iframe embed query with safe parameters
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    mute: muted ? "1" : "0",
    loop: loop ? "1" : "0",
    playlist: videoId, // Required for loop to work on single videos
    rel: "0", // Show related videos from the same channel only
    modestbranding: "1",
    playsinline: "1",
    origin: typeof window !== "undefined" ? window.location.origin : "",
  });

  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;

  return (
    <div
      className={`relative w-full aspect-video rounded-2xl overflow-hidden bg-black/60 border border-white/15 shadow-xl transition-all ${className}`}
      style={{
        boxShadow: `0 8px 30px ${primaryColor}20`,
      }}
    >
      {/* Loading Placeholder */}
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 animate-pulse z-0">
          <Video className="w-8 h-8 text-slate-500 mb-2 animate-bounce" />
          <span className="text-xs text-slate-400 font-bold font-mono">Loading Media Clue...</span>
        </div>
      )}

      {/* Embed Iframe */}
      <iframe
        src={embedUrl}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        onLoad={() => setIsLoaded(true)}
        className="w-full h-full border-0 relative z-10"
      />

      {/* Subtle Autoplay sound guidance bar */}
      <div className="absolute bottom-2 left-2 right-2 z-20 pointer-events-none flex items-center justify-between px-2.5 py-1 bg-black/75 backdrop-blur-md rounded-lg border border-white/10 opacity-75 hover:opacity-100 transition-opacity">
        <span className="text-[10px] text-slate-300 font-medium flex items-center gap-1.5 truncate">
          <Volume2 className="w-3 h-3 text-indigo-400 shrink-0" />
          <span>Autoplaying video clue (unmute in video player controls)</span>
        </span>
        <span className="text-[9px] font-mono font-bold text-indigo-300 uppercase tracking-wider bg-white/10 px-1.5 py-0.5 rounded shrink-0">
          HD Stream
        </span>
      </div>
    </div>
  );
}
