import React, { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface AudioEqualizerProps {
  musicUrl?: string;
  autoplay?: boolean;
}

export default function AudioEqualizer({ musicUrl, autoplay = true }: AudioEqualizerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);

  // If no user audio, we can generate a soft, relaxing low-bass ambient synthesizer loop using HTML5 AudioContext.
  // This guarantees sound plays beautifully even without uploading a file!
  const startSynthAmbient = () => {
    try {
      if (audioContextRef.current) return;
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const playChord = () => {
        if (ctx.state === "suspended") return;
        
        // Low soft grounding drone
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gainNode = ctx.createGain();

        osc1.type = "sine";
        osc1.frequency.value = 110; // A2 note

        osc2.type = "triangle";
        osc2.frequency.value = 165; // E3 note (perfect fifth)

        filter.type = "lowpass";
        filter.frequency.value = 300;

        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 2);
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

      // Play soft ambient intervals
      playChord();
      const interval = window.setInterval(playChord, 10000);
      synthIntervalRef.current = interval;
    } catch (e) {
      console.warn("Synthesizer initialization paused until first tap.", e);
    }
  };

  const stopSynthAmbient = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  useEffect(() => {
    // If musicUrl is provided, create the HTMLAudioElement
    if (musicUrl) {
      const audio = new Audio(musicUrl);
      audio.loop = true;
      audio.volume = 0.4;
      audioRef.current = audio;

      if (autoplay) {
        // Many browsers block untriggered autoplay, so we attempt play with a fallback catch
        audio.play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            console.log("Autoplay blocked by browser. Awaiting user interaction.");
          });
      }
    } else {
      // Ambient synth initialization
      if (autoplay && isPlaying) {
        startSynthAmbient();
      }
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopSynthAmbient();
    };
  }, [musicUrl]);

  // Handle Play toggle
  const togglePlay = () => {
    if (musicUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch((e) => console.error("Audio playback failure", e));
      }
    } else {
      // Toggle synthesizer ambient drone
      if (isPlaying) {
        stopSynthAmbient();
        setIsPlaying(false);
      } else {
        // Try to unlock audio context
        startSynthAmbient();
        if (audioContextRef.current && audioContextRef.current.state === "suspended") {
          audioContextRef.current.resume();
        }
        setIsPlaying(true);
      }
    }
  };

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 bg-white/5 rounded-full border border-white/10 shadow-sm">
      <div className="flex items-end gap-0.5 h-3 w-5">
        {[0.3, 0.9, 0.5, 0.8, 0.4].map((scale, i) => (
          <div
            key={i}
            className={`w-[3px] bg-indigo-400 rounded-t transition-all duration-300 ${
              isPlaying ? "animate-bounce" : ""
            }`}
            style={{
              height: isPlaying ? "100%" : "30%",
              animationDelay: `${i * 150}ms`,
              animationDuration: isPlaying ? "0.6s" : "0s",
            }}
          />
        ))}
      </div>
      <button
        onClick={togglePlay}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
        title={isPlaying ? "Mute ambient" : "Unmute ambient"}
      >
        {isPlaying ? (
          <>
            <Volume2 className="h-4 w-4 text-indigo-400 animate-pulse" />
            <span className="hidden sm:inline">Playing</span>
          </>
        ) : (
          <>
            <VolumeX className="h-4 w-4 text-slate-500" />
            <span className="hidden sm:inline text-slate-500">Muted</span>
          </>
        )}
      </button>
    </div>
  );
}
