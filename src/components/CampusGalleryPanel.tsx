import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Landmark,
  Maximize2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import jsumahsCampusGateImg from '../assets/images/jsumah_campus_gate_1796033127897.jpg';
import jsumahsCsLabImg from '../assets/images/jsumah_cs_lab_1796033129104.jpg';
import jsumahsLibraryHallImg from '../assets/images/jsumah_library_hall_1796033130737.jpg';
import jsumahsMedicalComplexImg from '../assets/images/jsumah_medical_complex_1796033127880.jpg';
import lectureAuditoriumImg from '../assets/images/wellspring_lecture_auditorium_1796033974729.jpg';
import studentHostelImg from '../assets/images/wellspring_student_hostel_1796033974404.jpg';

export type InfrastructureCategory =
  | 'All'
  | 'Administration'
  | 'Academic'
  | 'Library & E-Learning'
  | 'Student Life';

export interface CampusFacilityItem {
  id: string;
  title: string;
  category: Exclude<InfrastructureCategory, 'All'>;
  location: string;
  specSummary: string;
  description: string;
  imageUrl: string;
  altText: string;
}

const JSUMAHS_INFRASTRUCTURE_CATALOG: CampusFacilityItem[] = [
  {
    id: 'jsumahs-gate-senate',
    title: 'JSUMAHS Majia Main Entrance Gate & Senate Complex',
    category: 'Administration',
    location: 'Majia Campus Boulevard',
    specSummary: 'Executive Chambers · Registry & Bursary Wing',
    description:
      'Main campus entrance and administrative hub housing the Office of the Vice-Chancellor, Academic Registry, Student Affairs Directorate, and Senate Council chambers.',
    imageUrl: jsumahsCampusGateImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Main Entrance Gate and Senate Complex',
  },
  {
    id: 'jsumahs-medical-complex',
    title: 'Medical & Allied Health Sciences Faculty Complex',
    category: 'Academic',
    location: 'Clinical & Academic Wing',
    specSummary: 'Allied Health Labs · Clinical Demonstration Suites',
    description:
      'Dedicated medical and allied health sciences instructional complex supporting clinical demonstrations, anatomy research, and interdisciplinary health training.',
    imageUrl: jsumahsMedicalComplexImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Medical and Allied Health Faculty Complex',
  },
  {
    id: 'jsumahs-cs-lab',
    title: 'Computer Science & Health Informatics Laboratory',
    category: 'Academic',
    location: 'ICT & Practical Center',
    specSummary: 'Python & MySQL Labs · High-Speed Campus Network',
    description:
      'Modern instructional laboratory for the Department of Computer Science equipped with enterprise workstations, software engineering studios, and health informatics systems.',
    imageUrl: jsumahsCsLabImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Computer Science and Health Informatics Laboratory',
  },
  {
    id: 'jsumahs-central-library',
    title: 'Central Academic Library & Digital E-Learning Commons',
    category: 'Library & E-Learning',
    location: 'Research & Study Commons',
    specSummary: '1,200+ Study Seats · 24/7 Electronic Repository',
    description:
      'Multi-level architectural learning sanctuary featuring quiet reading galleries, medical and computing journal archives, multimedia terminals, and e-learning access pods.',
    imageUrl: jsumahsLibraryHallImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Central Academic Library and Digital E-Learning Commons',
  },
  {
    id: 'jsumahs-lecture-auditorium',
    title: 'Main Lecture Auditorium & Convocation Hall',
    category: 'Academic',
    location: 'East Academic Boulevard',
    specSummary: '1,500 Capacity · Acoustic Projection Suite',
    description:
      'Flagship tiered auditorium designed for general studies lectures, university-wide academic symposia, matriculation ceremonies, and convocation addresses at Majia.',
    imageUrl: lectureAuditoriumImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Main Lecture Auditorium and Convocation Hall',
  },
  {
    id: 'jsumahs-student-hostel',
    title: 'Residential Student Courtyard & Sports Grounds',
    category: 'Student Life',
    location: 'West Campus Residence Precinct',
    specSummary: 'Student Hostels · Wellness & Recreation Courts',
    description:
      'Secure student residential halls surrounded by landscaped walkways, common study lounges, dining commons, and outdoor athletics facilities.',
    imageUrl: studentHostelImg,
    altText:
      'Jigawa State University of Medical and Allied Health Science Majia Residential Student Courtyard and Sports Grounds',
  },
];

const CATEGORIES: InfrastructureCategory[] = [
  'All',
  'Administration',
  'Academic',
  'Library & E-Learning',
  'Student Life',
];

/**
 * Dynamically fetches the JSUMAHS Majia campus infrastructure gallery items.
 */
async function fetchJsumahsCampusGallery(
  signal?: AbortSignal
): Promise<CampusFacilityItem[]> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 260);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Gallery fetch aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });

  return JSUMAHS_INFRASTRUCTURE_CATALOG.map((item) => ({ ...item }));
}

export function CampusGalleryPanel() {
  const [items, setItems] = useState<CampusFacilityItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<InfrastructureCategory>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const loadGallery = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const fetched = await fetchJsumahsCampusGallery(signal);
      setItems(fetched);
      setFailedImages({});
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setFetchError(
        'Unable to load Jigawa State University of Medical and Allied Health Science Majia infrastructure gallery. Please try refreshing.'
      );
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadGallery(controller.signal);
    return () => controller.abort();
  }, [loadGallery]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, selectedCategory]);

  const activeItem =
    activeIndex !== null && filteredItems[activeIndex]
      ? filteredItems[activeIndex]
      : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      } else if (event.key === 'ArrowRight' && filteredItems.length > 0) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (event.key === 'ArrowLeft' && filteredItems.length > 0) {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, filteredItems.length]);

  const handleImageError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section className="no-print space-y-6">
      {/* Header Banner — Black, Emerald & Royal Blue */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 text-white">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Landmark className="h-4 w-4 shrink-0" />
              <span>Jigawa State University of Medical and Allied Health Science Majia</span>
            </div>
            <h2 className="font-sans text-xl font-bold tracking-tight text-white sm:text-2xl">
              Campus Gallery
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Explore JSUMAHS Majia&apos;s main campus gate, medical and allied health faculty complexes, Computer Science laboratory, digital library commons, lecture auditorium, and student residential facilities.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="text-right hidden sm:block">
              <div className="text-[11px] font-medium text-slate-400">
                Facilities Indexed
              </div>
              <div className="font-mono text-sm font-bold text-blue-400 tabular-nums">
                {isLoading ? '—' : `${filteredItems.length} / ${items.length}`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadGallery()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>{isLoading ? 'Fetching...' : 'Refresh Gallery'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-800 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category);
                    setActiveIndex(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveIndex(null);
              }}
              placeholder="Search buildings or facilities..."
              aria-label="Search JSUMAHS Majia campus gallery"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Error State */}
      {fetchError && !isLoading && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-800">{fetchError}</p>
          <button
            type="button"
            onClick={() => void loadGallery()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Fetch</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton State */}
      {isLoading && (
        <div
          aria-label="Loading JSUMAHS Majia infrastructure images"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="aspect-video w-full bg-slate-200" />
              <div className="space-y-2.5 p-5">
                <div className="h-3 w-40 rounded bg-slate-200" />
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-5/6 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty Search / Filter State */}
      {!isLoading && !fetchError && filteredItems.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Compass className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No matching campus facilities found
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search text or selecting another campus category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>Reset Filters</span>
          </button>
        </div>
      )}

      {/* Populated Infrastructure Grid */}
      {!isLoading && !fetchError && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((facility, idx) => {
            const imgBroken = Boolean(failedImages[facility.id]);
            return (
              <article
                key={facility.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Inspect ${facility.title}`}
                  className="relative aspect-video w-full overflow-hidden bg-slate-950 text-left focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-inset"
                >
                  {imgBroken ? (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-emerald-950 p-4 text-center text-white">
                      <Building2 className="h-8 w-8 text-emerald-400" />
                      <span className="mt-2 text-xs font-semibold">
                        {facility.title}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-300">
                        {facility.location}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={facility.imageUrl}
                      alt={facility.altText}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() => handleImageError(facility.id)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  )}

                  {/* Measured dark contrast scrim */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 text-white">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-emerald-300 truncate">
                        {facility.category} · {facility.location}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm whitespace-nowrap shrink-0">
                      <Maximize2 className="h-3 w-3" />
                      <span>View</span>
                    </span>
                  </div>
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-sans text-base font-semibold leading-snug text-slate-900">
                      {facility.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {facility.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-[11px] font-medium text-blue-800 truncate">
                      {facility.specSummary}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                    >
                      Inspect Photo
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal (Strictly User-Triggered) */}
      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-3.5">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-400">
                  JSUMAHS Majia · {activeItem.category}
                </div>
                <h3 className="truncate text-sm font-bold text-white sm:text-base">
                  {activeItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close photo viewer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative aspect-video w-full bg-black">
              {failedImages[activeItem.id] ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-emerald-950 p-6 text-center">
                  <Building2 className="h-12 w-12 text-emerald-400" />
                  <p className="mt-3 text-sm font-semibold text-white">
                    {activeItem.title}
                  </p>
                </div>
              ) : (
                <img
                  src={activeItem.imageUrl}
                  alt={activeItem.altText}
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError(activeItem.id)}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="text-xs font-medium text-blue-300">
                  {activeItem.location} · {activeItem.specSummary}
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {activeItem.description}
                </p>
              </div>

              {filteredItems.length > 1 && (
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + filteredItems.length) %
                          filteredItems.length
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                    {activeIndex + 1} / {filteredItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % filteredItems.length)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
