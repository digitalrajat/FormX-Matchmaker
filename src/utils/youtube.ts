/**
 * YouTube URL helper functions for extraction, embed generation, and thumbnail previews.
 */

export function extractYouTubeId(url: string | undefined | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  
  // Handles standard youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  return match && match[1] ? match[1] : null;
}

export function getYouTubeEmbedUrl(url: string | undefined | null, autoplay: boolean = true): string | null {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  
  // Autoplay with mute allows unblocked instant playback in modern browsers (Chrome, Safari, Firefox)
  const autoplayParam = autoplay ? "autoplay=1&mute=1&playsinline=1" : "autoplay=0";
  return `https://www.youtube-nocookie.com/embed/${videoId}?${autoplayParam}&loop=1&playlist=${videoId}&rel=0&modestbranding=1&enablejsapi=1`;
}

export function getYouTubeThumbnailUrl(url: string | undefined | null): string | null {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
