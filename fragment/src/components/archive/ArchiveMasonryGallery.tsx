import React from 'react';
import { Bookmark, Disc3, MapPin } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentItem, MOOD_META } from '../../types/fragment';
import { formatEditorialDate } from '../../utils/format';
import { EditorialImage } from '../common/EditorialImage';

interface ArchiveMasonryGalleryProps {
  fragments: FragmentItem[];
  onOpen: (fragment: FragmentItem) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export const ArchiveMasonryGallery: React.FC<ArchiveMasonryGalleryProps> = ({
  fragments,
  onOpen,
  onToggleFavorite,
}) => {
  return (
    <div className="columns-1 sm:columns-2 md:columns-1 lg:columns-2 xl:columns-3 gap-8 lg:gap-10">
      {fragments.map((fragment) => {
        const typeMeta = FRAGMENT_TYPE_META[fragment.type];
        const moodMeta = MOOD_META[fragment.mood];
        const dateStr = formatEditorialDate(fragment.createdAt);

        const bookmarkBtn = (
          <button
            type="button"
            onClick={(e) => onToggleFavorite(fragment.id, e)}
            aria-label={fragment.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            aria-pressed={fragment.isFavorite}
            className="min-h-[44px] min-w-[44px] -my-2 -mr-2 flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] press-feedback transition-colors shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <Bookmark
              className={`w-4 h-4 stroke-[1.5] ${
                fragment.isFavorite
                  ? 'fill-[#A34B3E] text-[#A34B3E] dark:fill-[#D47A6C] dark:text-[#D47A6C]'
                  : ''
              }`}
            />
          </button>
        );

        // Text-only / thought curation without box clutter
        if (fragment.type === 'thought' && !fragment.imageData) {
          return (
            <article
              key={fragment.id}
              onClick={() => onOpen(fragment)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen(fragment);
                }
              }}
              className="break-inside-avoid mb-12 group cursor-pointer py-6 border-t-2 border-b border-[#242424] dark:border-[#E3DFD6] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
                <span className="font-mono-index text-[#A34B3E] dark:text-[#D47A6C]">
                  {fragment.issueNumber} / 문장
                </span>
                {bookmarkBtn}
              </div>

              <blockquote className="mt-4 font-editorial italic text-2xl leading-[1.45] text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors">
                “{fragment.content.slice(0, 115)}
                {fragment.content.length > 115 ? '…' : ''}”
              </blockquote>

              <div className="mt-5 flex items-baseline justify-between gap-3 text-xs">
                <h3 className="font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
                  {fragment.title}
                </h3>
                <span className="font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                  {dateStr}
                </span>
              </div>
            </article>
          );
        }

        // Photographic / Visual Curated Item preserving original image proportions (w-full h-auto)
        return (
          <article
            key={fragment.id}
            onClick={() => onOpen(fragment)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen(fragment);
              }
            }}
            className="break-inside-avoid mb-12 group cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            {fragment.imageData ? (
              <div className="overflow-hidden bg-[#ECE8DF] dark:bg-[#242424]">
                <EditorialImage
                  src={fragment.imageData}
                  alt={fragment.title}
                  issueNumber={fragment.issueNumber}
                  fallbackTitle={fragment.title}
                  className="w-full h-auto block transition-transform duration-700 ease-out group-hover:scale-[1.015]"
                />
              </div>
            ) : (
              <div className="p-6 bg-[#ECE8DF]/70 dark:bg-[#242424] flex flex-col justify-between min-h-[180px]">
                <span className="font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
                  {fragment.issueNumber} · {typeMeta.labelEn.toUpperCase()}
                </span>
                <p className="mt-6 font-editorial italic text-xl text-[#242424] dark:text-[#F5F3EE] leading-snug">
                  {fragment.musicTitle || fragment.placeName || fragment.title}
                </p>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
              <span className="font-mono-index truncate">
                {fragment.issueNumber} · {typeMeta.labelKo} · {dateStr}
              </span>
              {bookmarkBtn}
            </div>

            <h3 className="mt-1 text-[16px] font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors text-balance">
              {fragment.title}
            </h3>

            {(fragment.placeName || fragment.musicTitle) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#6E6A63] dark:text-[#A5A5A5]">
                {fragment.placeName && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 stroke-[1.5] shrink-0" />
                    <span className="truncate">{fragment.placeName}</span>
                  </span>
                )}
                {fragment.musicTitle && (
                  <span className="inline-flex items-center gap-1">
                    <Disc3 className="w-3 h-3 stroke-[1.5] shrink-0" />
                    <span className="truncate">{fragment.musicTitle}</span>
                  </span>
                )}
              </div>
            )}

            {fragment.imageCaption && (
              <p className="mt-1.5 font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
                {fragment.imageCaption}
              </p>
            )}

            <p className={`mt-1 text-[11px] ${moodMeta.accentClass}`}>
              {moodMeta.labelKo}
            </p>
          </article>
        );
      })}
    </div>
  );
};
