import {
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import campusGateImg from '../assets/images/jsumah_campus_gate_1796033127897.jpg';
import csLabImg from '../assets/images/jsumah_cs_lab_1796033129104.jpg';
import libraryHallImg from '../assets/images/jsumah_library_hall_1796033130737.jpg';
import medicalComplexImg from '../assets/images/jsumah_medical_complex_1796033127880.jpg';
import { CAMPUS_MUSIC_TRACKS, CampusAudioEngine } from '../utils/campusAudio';

interface CampusSlide {
  id: string;
  title: string;
  location: string;
  caption: string;
  imageSrc: string;
  fallbackGradient: string;
}

const JSUMAHS_SLIDES: CampusSlide[] = [
  {
    id: 'gate',
    title: 'Main Entrance Gate & Senate Complex',
    location: 'JSUMAHS Majia · Jigawa State',
    caption:
      'Welcome to Jigawa State University of Medical and Allied Health Science Majia — central administrative hub and academic boulevard.',
    imageSrc: campusGateImg,
    fallbackGradient: 'from-slate-950 via-emerald-950 to-blue-950',
  },
  {
    id: 'medical-complex',
    title: 'Medical & Allied Health Faculty Complex',
    location: 'Academic & Clinical Wing',
    caption:
      'Integrated teaching laboratories, clinical simulation wards, and allied health lecture blocks supporting automated academic records.',
    imageSrc: medicalComplexImg,
    fallbackGradient: 'from-slate-950 via-blue-950 to-emerald-950',
  },
  {
    id: 'cs-lab',
    title: 'Department of Computer Science & Informatics Lab',
    location: 'ICT & SRMS Computing Center',
    caption:
      'Modern computing workstations powering departmental programming practicals, database administration, and student result processing.',
    imageSrc: csLabImg,
    fallbackGradient: 'from-slate-950 via-slate-900 to-emerald-950',
  },
  {
    id: 'library-hall',
    title: 'Central Academic Library & Auditorium',
    location: 'Research & Lecture Commons',
    caption:
      'Quiet collaborative study halls, digital medical journals, and wide auditorium seating for departmental seminars and project defense.',
    imageSrc: libraryHallImg,
    fallbackGradient: 'from-slate-950 via-blue-950 to-slate-900',
  },
];

interface CampusSpotlightCarouselProps {
  universityName: string;
  departmentName?: string;
}

export function CampusSpotlightCarousel({
  universityName,
  departmentName,
}: CampusSpotlightCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.35);

  const audioRef = useRef<CampusAudioEngine | null>(null);

  useEffect(() => {
    const engine = new CampusAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % JSUMAHS_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoAdvance]);

  const activeSlide = JSUMAHS_SLIDES[activeIndex];
  const currentTrack = CAMPUS_MUSIC_TRACKS[trackIndex];

  const handlePrevSlide = () => {
    setActiveIndex((prev) => (prev - 1 + JSUMAHS_SLIDES.length) % JSUMAHS_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % JSUMAHS_SLIDES.length);
  };

  const handleToggleMusic = async () => {
    const engine = audioRef.current;
    if (!engine) return;
    if (isMusicPlaying) {
      engine.pause();
      setIsMusicPlaying(false);
    } else {
      const started = await engine.start(trackIndex);
      setIsMusicPlaying(started);
    }
  };

  const handleNextTrack = async () => {
    const nextIdx = (trackIndex + 1) % CAMPUS_MUSIC_TRACKS.length;
    setTrackIndex(nextIdx);
    const engine = audioRef.current;
    if (!engine) return;
    engine.setTrack(nextIdx);
    if (!isMusicPlaying) {
      const started = await engine.start(nextIdx);
      setIsMusicPlaying(started);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioRef.current?.setMuted(nextMuted);
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    if (isMuted && nextVol > 0) {
      setIsMuted(false);
      audioRef.current?.setMuted(false);
    }
    audioRef.current?.setVolume(nextVol);
  };

  return (
    <section
      aria-label="JSUMAHS Campus Photo Slideshow and Music Player"
      className="no-print overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white"
    >
      {/* 16:9 Widescreen Photo Stage */}
      <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden bg-slate-950">
        {!failedSlides[activeSlide.id] ? (
          <img
            key={activeSlide.id}
            src={activeSlide.imageSrc}
            alt={`${activeSlide.title} — ${universityName}`}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedSlides((prev) => ({
                ...prev,
                [activeSlide.id]: true,
              }))
            }
            className="h-full w-full object-cover transition-opacity duration-300"
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${activeSlide.fallbackGradient} p-8 text-center`}
          >
            <div className="font-display text-xl font-semibold text-white">
              {universityName}
            </div>
            <div className="mt-1 text-xs text-emerald-300">{activeSlide.title}</div>
          </div>
        )}

        {/* Measured Contrast Scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/20" />

        {/* Top Slide Counter & Controls */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-4 sm:p-6">
          <div className="text-xs font-medium text-slate-200 drop-shadow-sm">
            <span>{universityName}</span>
            {departmentName && (
              <>
                <span className="mx-2 text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-emerald-300">{departmentName}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoAdvance((v) => !v)}
              className="rounded-lg border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-slate-900 whitespace-nowrap shrink-0"
            >
              {autoAdvance ? 'Pause Slides' : 'Auto Slides'}
            </button>
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Previous campus photo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/75 text-white transition-colors hover:bg-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Next campus photo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/75 text-white transition-colors hover:bg-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bottom Caption Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-medium text-emerald-300">
                <span>
                  Photo {activeIndex + 1} of {JSUMAHS_SLIDES.length}
                </span>
                <span className="mx-2 text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-blue-300">{activeSlide.location}</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-semibold text-white sm:text-2xl text-balance">
                {activeSlide.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                {activeSlide.caption}
              </p>
            </div>

            {/* Slide Switcher Tabs */}
            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950/80 p-1">
              {JSUMAHS_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    idx === activeIndex
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  0{idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Campus Music Player Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 bg-slate-950 px-5 py-3.5 sm:px-7">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleToggleMusic}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
              isMusicPlaying
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-blue-700 hover:bg-blue-600'
            }`}
          >
            {isMusicPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause Music</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play Campus Music</span>
              </>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-white truncate">
              <Music className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">{currentTrack.title}</span>
              <span className="hidden sm:inline text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline font-mono text-[11px] font-normal text-blue-300 tabular-nums">
                {currentTrack.bpm} BPM
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {currentTrack.subtitle}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isMusicPlaying && (
            <div
              aria-hidden="true"
              className="hidden sm:flex items-end gap-0.5 h-4 px-1"
            >
              <span className="w-1 h-2 bg-emerald-400 rounded-xs" />
              <span className="w-1 h-4 bg-blue-400 rounded-xs" />
              <span className="w-1 h-3 bg-emerald-400 rounded-xs" />
              <span className="w-1 h-2.5 bg-blue-400 rounded-xs" />
            </div>
          )}

          <button
            type="button"
            onClick={handleNextTrack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <SkipForward className="h-3.5 w-3.5 text-blue-400" />
            <span>Next Track</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute campus music' : 'Mute campus music'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4 text-amber-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Campus music volume"
            className="h-1.5 w-20 cursor-pointer accent-emerald-500"
          />
        </div>
      </div>
    </section>
  );
}
