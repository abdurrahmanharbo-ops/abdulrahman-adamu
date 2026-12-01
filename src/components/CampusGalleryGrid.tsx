import { useState } from 'react';
import campusGateImg from '../assets/images/jsumah_campus_gate_1796033127897.jpg';
import csLabImg from '../assets/images/jsumah_cs_lab_1796033129104.jpg';
import libraryHallImg from '../assets/images/jsumah_library_hall_1796033130737.jpg';
import medicalComplexImg from '../assets/images/jsumah_medical_complex_1796033127880.jpg';

export interface CampusPhotoItem {
  id: string;
  title: string;
  location: string;
  src: string;
}

export const JSUMAHS_CAMPUS_PHOTOS: CampusPhotoItem[] = [
  {
    id: 'gate',
    title: 'Main Entrance Gate & Senate Complex',
    location: 'Majia Campus Boulevard',
    src: campusGateImg,
  },
  {
    id: 'medical',
    title: 'Medical & Allied Health Faculty Complex',
    location: 'Clinical & Academic Wing',
    src: medicalComplexImg,
  },
  {
    id: 'lab',
    title: 'Computer Science & Health Informatics Lab',
    location: 'ICT & Practical Center',
    src: csLabImg,
  },
  {
    id: 'library',
    title: 'Central Academic Library & Auditorium',
    location: 'Research & Lecture Commons',
    src: libraryHallImg,
  },
];

interface CampusGalleryGridProps {
  title?: string;
  subtitle?: string;
}

export function CampusGalleryGrid({
  title = 'JSUMAHS Majia Campus & Academic Facilities',
  subtitle = 'Jigawa State University of Medical and Allied Health Science Majia · Department of Computer Science.',
}: CampusGalleryGridProps) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  return (
    <section
      aria-label="JSUMAHS Majia Campus Photo Gallery"
      className="w-full space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-950 sm:text-xl">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>
        </div>
        <span className="text-xs font-medium text-emerald-800">
          Majia, Jigawa State · Nigeria
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {JSUMAHS_CAMPUS_PHOTOS.map((photo) => (
          <figure
            key={photo.id}
            className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
              {!failed[photo.id] ? (
                <img
                  src={photo.src}
                  alt={`${photo.title} — Jigawa State University of Medical and Allied Health Science Majia`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailed((prev) => ({
                      ...prev,
                      [photo.id]: true,
                    }))
                  }
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-950 via-emerald-950 to-blue-950 p-4 text-center text-xs font-medium text-emerald-200">
                  {photo.title}
                </div>
              )}
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-3.5 text-white">
              <div className="text-[11px] font-medium text-emerald-300">
                {photo.location}
              </div>
              <div className="mt-0.5 text-xs font-semibold leading-snug text-white">
                {photo.title}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
