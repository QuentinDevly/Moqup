"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import type { Annotation } from "@/types/database";

export interface VideoPlayerHandle {
  getCurrentTime: () => number;
  getDuration: () => number;
  pause: () => void;
  play: () => void;
  seek: (time: number) => void;
  getVideoElement: () => HTMLVideoElement | null;
}

interface VideoPlayerProps {
  src: string;
  annotations: Annotation[];
  onTimeUpdate?: (currentTime: number) => void;
  onAddAnnotation?: (x: number, y: number, timestamp: number) => void;
  onSeek?: (timestamp: number) => void;
  onAnnotationClick?: (annotation: Annotation) => void;
  duration?: number | null;
  className?: string;
}

const PLAYBACK_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  (
    {
      src,
      annotations,
      onTimeUpdate,
      onAddAnnotation,
      onSeek,
      onAnnotationClick,
      duration: initialDuration,
      className = "",
    },
    ref
  ) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const progressRef = useRef<HTMLDivElement>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(initialDuration || 0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [showSpeedMenu, setShowSpeedMenu] = useState(false);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);
    const [isHovering, setIsHovering] = useState(false);
    const [buffered, setBuffered] = useState(0);
    const [hoveredTime, setHoveredTime] = useState<number | null>(null);
    const [hoveredAnnotation, setHoveredAnnotation] = useState<Annotation | null>(null);

    // Expose methods to parent via ref
    useImperativeHandle(ref, () => ({
      getCurrentTime: () => videoRef.current?.currentTime || 0,
      getDuration: () => videoRef.current?.duration || 0,
      pause: () => videoRef.current?.pause(),
      play: () => videoRef.current?.play(),
      seek: (time: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
        }
      },
      getVideoElement: () => videoRef.current,
    }));

    // Format time as M:SS or H:MM:SS
    const formatTime = useCallback((seconds: number): string => {
      if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = Math.floor(seconds % 60);
      if (h > 0) {
        return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
      }
      return `${m}:${s.toString().padStart(2, "0")}`;
    }, []);

    // Handle video events
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;

      const handleTimeUpdate = () => {
        setCurrentTime(video.currentTime);
        onTimeUpdate?.(video.currentTime);
      };

      const handleDurationChange = () => {
        setDuration(video.duration);
      };

      const handlePlay = () => setIsPlaying(true);
      const handlePause = () => setIsPlaying(false);
      const handleEnded = () => setIsPlaying(false);

      const handleProgress = () => {
        if (video.buffered.length > 0) {
          const bufferedEnd = video.buffered.end(video.buffered.length - 1);
          setBuffered((bufferedEnd / video.duration) * 100);
        }
      };

      const handleFullscreenChange = () => {
        setIsFullscreen(!!document.fullscreenElement);
      };

      video.addEventListener("timeupdate", handleTimeUpdate);
      video.addEventListener("durationchange", handleDurationChange);
      video.addEventListener("loadedmetadata", handleDurationChange);
      video.addEventListener("play", handlePlay);
      video.addEventListener("pause", handlePause);
      video.addEventListener("ended", handleEnded);
      video.addEventListener("progress", handleProgress);
      document.addEventListener("fullscreenchange", handleFullscreenChange);

      return () => {
        video.removeEventListener("timeupdate", handleTimeUpdate);
        video.removeEventListener("durationchange", handleDurationChange);
        video.removeEventListener("loadedmetadata", handleDurationChange);
        video.removeEventListener("play", handlePlay);
        video.removeEventListener("pause", handlePause);
        video.removeEventListener("ended", handleEnded);
        video.removeEventListener("progress", handleProgress);
        document.removeEventListener("fullscreenchange", handleFullscreenChange);
      };
    }, [onTimeUpdate]);

    // Keyboard controls
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (!containerRef.current?.contains(document.activeElement) && document.activeElement !== document.body) return;

        const video = videoRef.current;
        if (!video) return;

        switch (e.key) {
          case " ":
          case "k":
            e.preventDefault();
            togglePlay();
            break;
          case "ArrowLeft":
            e.preventDefault();
            video.currentTime = Math.max(0, video.currentTime - 5);
            break;
          case "ArrowRight":
            e.preventDefault();
            video.currentTime = Math.min(video.duration, video.currentTime + 5);
            break;
          case "ArrowUp":
            e.preventDefault();
            setVolume((v) => Math.min(1, v + 0.1));
            break;
          case "ArrowDown":
            e.preventDefault();
            setVolume((v) => Math.max(0, v - 0.1));
            break;
          case "m":
            e.preventDefault();
            toggleMute();
            break;
          case "f":
            e.preventDefault();
            toggleFullscreen();
            break;
          case "0":
          case "1":
          case "2":
          case "3":
          case "4":
          case "5":
          case "6":
          case "7":
          case "8":
          case "9":
            e.preventDefault();
            video.currentTime = (video.duration * parseInt(e.key)) / 10;
            break;
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Update volume on video
    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.volume = isMuted ? 0 : volume;
      }
    }, [volume, isMuted]);

    // Update playback speed
    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.playbackRate = playbackSpeed;
      }
    }, [playbackSpeed]);

    const togglePlay = () => {
      if (videoRef.current) {
        if (isPlaying) {
          videoRef.current.pause();
        } else {
          videoRef.current.play();
        }
      }
    };

    const toggleMute = () => {
      setIsMuted(!isMuted);
    };

    const toggleFullscreen = async () => {
      if (!containerRef.current) return;

      try {
        if (!document.fullscreenElement) {
          await containerRef.current.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (err) {
        console.error("Fullscreen error:", err);
      }
    };

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressRef.current || !videoRef.current) return;

      const rect = progressRef.current.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      const newTime = percent * duration;

      videoRef.current.currentTime = newTime;
      onSeek?.(newTime);
    };

    const handleProgressHover = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressRef.current) return;

      const rect = progressRef.current.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      setHoveredTime(percent * duration);

      // Check if hovering over an annotation marker
      const hoverThreshold = 0.02; // 2% of the width
      const annotation = annotations.find((a) => {
        if (a.timestamp === null) return false;
        const annotationPercent = a.timestamp / duration;
        return Math.abs(annotationPercent - percent) < hoverThreshold;
      });
      setHoveredAnnotation(annotation || null);
    };

    const handleVideoClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current || !videoRef.current) return;

      // Don't trigger annotation on control bar clicks
      const target = e.target as HTMLElement;
      if (target.closest(".video-controls")) return;

      const rect = containerRef.current.getBoundingClientRect();
      const videoRect = videoRef.current.getBoundingClientRect();

      const x = ((e.clientX - videoRect.left) / videoRect.width) * 100;
      const y = ((e.clientY - videoRect.top) / videoRect.height) * 100;

      // Only trigger if within video bounds
      if (x >= 0 && x <= 100 && y >= 0 && y <= 100) {
        videoRef.current.pause();
        onAddAnnotation?.(x, y, videoRef.current.currentTime);
      }
    };

    const handleAnnotationMarkerClick = (annotation: Annotation, e: React.MouseEvent) => {
      e.stopPropagation();
      if (videoRef.current && annotation.timestamp !== null) {
        videoRef.current.currentTime = annotation.timestamp;
        videoRef.current.pause();
        onAnnotationClick?.(annotation);
        onSeek?.(annotation.timestamp);
      }
    };

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

    // Get annotations visible at current time (within 2 seconds window)
    const visibleAnnotations = annotations.filter((a) => {
      if (a.timestamp === null) return true;
      const diff = Math.abs(currentTime - a.timestamp);
      return diff < 2;
    });

    return (
      <div
        ref={containerRef}
        className={`relative bg-black rounded-xl overflow-hidden group ${className}`}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => {
          setIsHovering(false);
          setShowSpeedMenu(false);
          setShowVolumeSlider(false);
        }}
        onClick={handleVideoClick}
      >
        {/* Video element */}
        <video
          ref={videoRef}
          src={src}
          className="w-full h-full cursor-crosshair"
          preload="metadata"
          playsInline
        />

        {/* Annotation markers on video */}
        {visibleAnnotations.map((annotation, index) => (
          <div
            key={annotation.id}
            className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer transition-all z-10 bg-orange shadow-[0_4px_15px_rgba(255,102,0,0.4)] hover:scale-125 hover:shadow-[0_4px_20px_rgba(255,102,0,0.5)]"
            style={{
              left: `${annotation.x_percent}%`,
              top: `${annotation.y_percent}%`,
              opacity: annotation.resolved ? 0.5 : 1,
            }}
            onClick={(e) => {
              e.stopPropagation();
              onAnnotationClick?.(annotation);
            }}
          >
            <span className="text-black">
              {annotations.indexOf(annotation) + 1}
            </span>
          </div>
        ))}

        {/* Controls overlay */}
        <div
          className={`video-controls absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 pb-4 px-4 transition-opacity duration-300 ${
            isHovering || !isPlaying ? "opacity-100" : "opacity-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Progress bar */}
          <div
            ref={progressRef}
            className="relative h-1.5 bg-white/20 rounded-full cursor-pointer mb-4 group/progress hover:h-2.5 transition-all"
            onClick={handleProgressClick}
            onMouseMove={handleProgressHover}
            onMouseLeave={() => {
              setHoveredTime(null);
              setHoveredAnnotation(null);
            }}
          >
            {/* Buffered */}
            <div
              className="absolute h-full bg-white/30 rounded-full"
              style={{ width: `${buffered}%` }}
            />
            {/* Progress */}
            <div
              className="absolute h-full bg-orange rounded-full"
              style={{ width: `${progress}%` }}
            />
            {/* Scrubber */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-orange rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity shadow-lg"
              style={{ left: `calc(${progress}% - 8px)` }}
            />

            {/* Annotation markers on timeline */}
            {annotations.map((annotation) =>
              annotation.timestamp !== null ? (
                <div
                  key={annotation.id}
                  className={`absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full cursor-pointer transition-all hover:scale-150 z-10 ${
                    annotation.resolved
                      ? "bg-success"
                      : "bg-orange"
                  }`}
                  style={{
                    left: `${(annotation.timestamp / duration) * 100}%`,
                    marginLeft: "-6px",
                  }}
                  onClick={(e) => handleAnnotationMarkerClick(annotation, e)}
                  title={`${formatTime(annotation.timestamp)} - ${annotation.author_name}`}
                />
              ) : null
            )}

            {/* Hover time tooltip */}
            {hoveredTime !== null && (
              <div
                className="absolute -top-10 bg-bg-card text-text text-xs px-2 py-1 rounded transform -translate-x-1/2 whitespace-nowrap shadow-lg border border-border"
                style={{ left: `${(hoveredTime / duration) * 100}%` }}
              >
                {formatTime(hoveredTime)}
                {hoveredAnnotation && (
                  <div className="text-orange mt-1">
                    {hoveredAnnotation.author_name}: {hoveredAnnotation.comment.slice(0, 30)}...
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Controls row */}
          <div className="flex items-center justify-between">
            {/* Left controls */}
            <div className="flex items-center gap-3">
              {/* Play/Pause */}
              <button
                onClick={togglePlay}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                title={isPlaying ? "Pause (k)" : "Play (k)"}
              >
                {isPlaying ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>

              {/* Volume */}
              <div
                className="relative flex items-center"
                onMouseEnter={() => setShowVolumeSlider(true)}
                onMouseLeave={() => setShowVolumeSlider(false)}
              >
                <button
                  onClick={toggleMute}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                  title={isMuted ? "Unmute (m)" : "Mute (m)"}
                >
                  {isMuted || volume === 0 ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                      <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                    </svg>
                  ) : volume < 0.5 ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                      <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                    </svg>
                  )}
                </button>

                {/* Volume slider */}
                <div
                  className={`absolute left-10 flex items-center h-10 transition-all ${
                    showVolumeSlider ? "opacity-100 w-24" : "opacity-0 w-0 overflow-hidden"
                  }`}
                >
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const newVolume = parseFloat(e.target.value);
                      setVolume(newVolume);
                      setIsMuted(newVolume === 0);
                    }}
                    className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-orange"
                  />
                </div>
              </div>

              {/* Time display */}
              <span className="text-white text-sm font-medium ml-2">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2">
              {/* Playback speed */}
              <div className="relative">
                <button
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  className="h-10 px-3 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-white text-sm font-medium"
                  title="Playback speed"
                >
                  {playbackSpeed}x
                </button>

                {showSpeedMenu && (
                  <div className="absolute bottom-full right-0 mb-2 bg-bg-card border border-border rounded-xl py-2 shadow-xl min-w-[80px]">
                    {PLAYBACK_SPEEDS.map((speed) => (
                      <button
                        key={speed}
                        onClick={() => {
                          setPlaybackSpeed(speed);
                          setShowSpeedMenu(false);
                        }}
                        className={`w-full px-4 py-2 text-sm text-left hover:bg-bg-elevated transition-colors ${
                          playbackSpeed === speed ? "text-orange font-medium" : "text-text"
                        }`}
                      >
                        {speed}x
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Fullscreen */}
              <button
                onClick={toggleFullscreen}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
                title={isFullscreen ? "Exit fullscreen (f)" : "Fullscreen (f)"}
              >
                {isFullscreen ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                    <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Center play button (when paused) */}
        {!isPlaying && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-orange/90 hover:bg-orange rounded-full flex items-center justify-center transition-all shadow-[0_8px_40px_rgba(255,102,0,0.5)] hover:scale-110"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="black">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        )}

        {/* Loading state */}
        {!duration && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="w-12 h-12 border-4 border-orange/30 border-t-orange rounded-full animate-spin" />
          </div>
        )}
      </div>
    );
  }
);

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;
