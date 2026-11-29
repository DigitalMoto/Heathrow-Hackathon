"use client"

import { PauseIcon, PlayIcon } from "lucide-react"
import { useRef, useState, type PointerEvent } from "react"

import { Button } from "@/components/ui/button"

const clip = "/quran-al-asr.mp3"

function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export function RecordingPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [failed, setFailed] = useState(false)

  function toggle() {
    const audio = audioRef.current
    if (!audio || failed) return
    if (audio.paused) void audio.play()
    else audio.pause()
  }

  function seekTo(next: number) {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(duration) || duration <= 0) return
    const clamped = Math.min(duration, Math.max(0, next))
    audio.currentTime = clamped
    setTime(clamped)
  }

  function seekFromPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    seekTo(ratio * duration)
  }

  if (failed) {
    return <p className="mt-4 font-sans text-sm text-secondary-foreground">This recording cannot be played.</p>
  }

  return (
    <div className="mt-4 flex items-center gap-3">
      <Button type="button" size="icon" className="size-12" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
        {playing ? <PauseIcon /> : <PlayIcon className="translate-x-px" />}
      </Button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration) || 0}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${formatClock(time)} of ${formatClock(duration)}`}
          className="flex h-8 cursor-pointer items-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            seekFromPointer(event)
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event)
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") seekTo(time + 5)
            if (event.key === "ArrowLeft") seekTo(time - 5)
          }}
        >
          <div className="h-1 w-full overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-accent" style={{ width: duration > 0 ? `${(time / duration) * 100}%` : "0%" }} />
          </div>
        </div>
        <p className="font-sans text-sm tabular-nums text-secondary-foreground">
          {formatClock(time)} / {formatClock(duration)}
        </p>
      </div>
      <audio
        ref={audioRef}
        src={clip}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
    </div>
  )
}
