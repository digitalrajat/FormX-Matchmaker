import React, { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Music } from "lucide-react";

interface AudioEqualizerProps {
  musicUrl?: string;
  autoplay?: boolean;
  title?: string;
}

export default function AudioEqualizer({ musicUrl, autoplay = true, title }: AudioEqualizerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);

  // Synthesizer ambient backup (if no audio file or offline)
  const startSynthAmbient = () => {
    try {
      if (audioContextRef.current) {
        if (audioContextRef.current.state === "suspended") {
          audioContextRef.current.resume();
        }
        return;
      }
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const playChord = () => {
        if (!ctx || ctx.state === "suspended") return;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gainNode = ctx.createGain();

        osc1.type = "sine";
        osc1.frequency.value = 110; // A2
        osc2.type = "triangle";
        osc2.frequency.value = 165; // E3 (fifth)

        filter.type = "lowpass";
        filter.frequency.value = 320;

        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 10);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc1.start();
        osc2.start();

        osc1.stop(ctx.currentTime + 10);
        osc2.stop(ctx.currentTime + 10);
      };

      playChord();
      const interval = window.setInterval(playChord, 10000);
      synthIntervalRef.current = interval;
    } catch (e) {
      console.warn("Synth fallback paused:", e);
    }
  };

  const stopSynthAmbient = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
  };

  // Initialize or re-init audio element whenever musicUrl changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    stopSynthAmbient();

    if (musicUrl && musicUrl.trim()) {
      const audio = new Audio();
      audio.src = musicUrl;
      audio.loop = true;
      audio.volume = 0.4;
      audio.preload = "auto";
      audioRef.current = audio;

      if (autoplay) {
        audio.play()
          .then(() => {
            setIsPlaying(true);
            setHasInteracted(true);
          })
          .catch(() => {
            console.log("Autoplay waiting for first user click gesture.");
            setIsPlaying(false);
          });
      }
    } else if (autoplay && isPlaying) {
      startSynthAmbient();
    }

    // Global click listener to unlock audio on first responder interaction
    const handleFirstClick = () => {
      setHasInteracted(true);
      if (audioRef.current) {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch((err) => console.warn("Could not play on interaction:", err));
      } else if (!musicUrl && isPlaying) {
        startSynthAmbient();
      }
    };

    window.addEventListener("click", handleFirstClick, { once: true });
    window.addEventListener("touchstart", handleFirstClick, { once: true });

    return () => {
      window.removeEventListener("click", handleFirstClick);
      window.removeEventListener("touchstart", handleFirstClick);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopSynthAmbient();
    };
  }, [musicUrl, autoplay]);

  // Handle manual toggle Play/Pause
  const togglePlay = () => {
    if (musicUrl && musicUrl.trim() && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch((e) => {
            console.error("Audio playback error:", e);
            // Fallback to synth if audio fails
            startSynthAmbient();
            setIsPlaying(true);
          });
      }
    } else {
      // Toggle synthesizer ambient
      if (isPlaying) {
        stopSynthAmbient();
        setIsPlaying(false);
      } else {
        startSynthAmbient();
        setIsPlaying(true);
      }
    }
  };

  return (
    <div className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800/90 rounded-full border border-white/15 shadow-md backdrop-blur-md transition-all">
      {/* Equalizer animation wave */}
      <div className="flex items-end gap-0.5 h-3.5 w-4.5 cursor-pointer" onClick={togglePlay}>
        {[0.3, 0.9, 0.5, 0.8, 0.4].map((scale, i) => (
          <div
            key={i}
            className={`w-[2.5px] rounded-t transition-all duration-300 ${
              isPlaying ? "bg-indigo-400 animate-bounce" : "bg-slate-600"
            }`}
            style={{
              height: isPlaying ? "100%" : "30%",
              animationDelay: `${i * 150}ms`,
              animationDuration: isPlaying ? "0.6s" : "0s",
            }}
          />
        ))}
      </div>

      {/* Button & Label */}
      <button
        onClick={togglePlay}
        type="button"
        className="flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white transition-colors cursor-pointer outline-none"
        title={isPlaying ? "Mute soundtrack" : "Play soundtrack"}
      >
        {isPlaying ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
            <span className="text-[11px] font-mono tracking-wide text-indigo-300 font-bold">
              {title || "Music On"}
            </span>
          </>
        ) : (
          <>
            <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[11px] font-mono tracking-wide text-slate-400">
              Muted
            </span>
          </>
        )}
      </button>
    </div>
  );
}
