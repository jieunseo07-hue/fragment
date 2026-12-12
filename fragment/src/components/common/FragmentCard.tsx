import React from 'react';
import { Bookmark, Disc3, MapPin } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentItem, MOOD_META } from '../../types/fragment';
import { estimateReadMinutes, formatEditorialDate } from '../../utils/format';
import { EditorialImage } from './EditorialImage';

interface FragmentCardProps {
  fragment: FragmentItem;
  variant?: 'lead' | 'feature' | 'compact';
  onOpen: (fragment: FragmentItem) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export const FragmentCard: React.FC<FragmentCardProps> = ({
  fragment,
  variant = 'feature',
  onOpen,
  onToggleFavorite,
}) => {
  const typeMeta = FRAGMENT_TYPE_META[fragment.type];
  const moodMeta = MOOD_META[fragment.mood];
  const dateStr = formatEditorialDate(fragment.createdAt);
  const readMins = estimateReadMinutes(fragment.content);

  if (variant === 'lead') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(fragment);
          }
        }}
        className="group cursor-pointer border-b border-[#E3DFD6] dark:border-[#333333] pb-10 md:pb-14 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-stretch">
          {/* Large Photographic Plate */}
          <div className="lg:col-span-7 overflow-hidden bg-[#E3DFD6] dark:bg-[#242424]">
            <EditorialImage
              src={fragment.imageData}
              alt={fragment.title}
              issueNumber={fragment.issueNumber}
              fallbackTitle={fragment.title}
              className="w-full aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px] max-h-[520px] transition-transform duration-700 ease-out group-hover:scale-[1.015]"
            />
          </div>

          {/* Asymmetrical Editorial Column */}
          <div className="lg:col-span-5 flex flex-col justify-between py-1">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
                <div className="flex items-center gap-2.5 min-w-0 truncate">
                  <span className="font-mono-index text-[11px] tracking-wider text-[#A34B3E] dark:text-[#D47A6C] font-medium">
                    {fragment.issueNumber}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{typeMeta.labelKo}</span>
                  <span aria-hidden="true">/</span>
                  <span className="font-mono-index text-[11px]">{dateStr}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => onToggleFavorite(fragment.id, e)}
                  aria-label={fragment.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                  aria-pressed={fragment.isFavorite}
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <Bookmark
                    className={`w-[17px] h-[17px] stroke-[1.5] ${
                      fragment.isFavorite
                        ? 'fill-[#A34B3E] text-[#A34B3E] dark:fill-[#D47A6C] dark:text-[#D47A6C]'
                        : ''
                    }`}
                  />
                </button>
              </div>

              <p className="mt-3 font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
                Cover Story — {typeMeta.labelEn}
              </p>

              <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight leading-[1.28] text-[#242424] dark:text-[#F5F3EE] text-balance group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors">
                {fragment.title}
              </h2>

              {fragment.subtitle && (
                <p className="mt-3 text-sm text-[#57534E] dark:text-[#B8B2A6] leading-relaxed">
                  {fragment.subtitle}
                </p>
              )}

              <p className="mt-5 text-[15px] text-[#44403C] dark:text-[#CFC9BD] leading-[1.85] line-clamp-4">
                {fragment.content}
              </p>
            </div>

            <div className="mt-8 pt-4 border-t border-[#E3DFD6] dark:border-[#333333] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {fragment.placeName && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5]" />
                    {fragment.placeName}
                  </span>
                )}
                {fragment.musicTitle && (
                  <span className="inline-flex items-center gap-1.5">
                    <Disc3 className="w-3.5 h-3.5 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5]" />
                    {fragment.musicTitle}
                  </span>
                )}
              </div>
              <span className={`font-medium ${moodMeta.accentClass}`}>
                {moodMeta.labelKo} · {readMins}분 읽기
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(fragment);
          }
        }}
        className="group cursor-pointer py-4 border-b border-[#E3DFD6] dark:border-[#333333] flex items-start sm:items-center justify-between gap-5 hover:bg-[#ECE8DF]/45 dark:hover:bg-[#242424]/60 px-2 -mx-2 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
            <span className="font-mono-index">{fragment.issueNumber}</span>
            <span aria-hidden="true">/</span>
            <span>{typeMeta.labelKo}</span>
            <span aria-hidden="true">/</span>
            <span className={moodMeta.accentClass}>{moodMeta.labelKo}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono-index">{dateStr}</span>
          </div>
          <h3 className="mt-1.5 text-[15px] font-medium text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors truncate">
            {fragment.title}
          </h3>
          <p className="mt-0.5 text-xs text-[#6E6A63] dark:text-[#A5A5A5] line-clamp-1">
            {fragment.subtitle || fragment.content}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {fragment.imageData && (
            <div className="w-12 h-12 overflow-hidden bg-[#E3DFD6] dark:bg-[#242424] hidden sm:block">
              <EditorialImage
                src={fragment.imageData}
                alt={fragment.title}
                className="w-full h-full"
              />
            </div>
          )}
          <button
            type="button"
            onClick={(e) => onToggleFavorite(fragment.id, e)}
            aria-label={fragment.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            aria-pressed={fragment.isFavorite}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <Bookmark
              className={`w-4 h-4 stroke-[1.5] ${
                fragment.isFavorite
                  ? 'fill-[#A34B3E] text-[#A34B3E] dark:fill-[#D47A6C] dark:text-[#D47A6C]'
                  : ''
              }`}
            />
          </button>
        </div>
      </article>
    );
  }

  // Default: 'feature' editorial grid card (sharp photo, hairline bottom divider, zero box clutter)
  return (
    <article
      onClick={() => onOpen(fragment)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(fragment);
        }
      }}
      className="group cursor-pointer flex flex-col justify-between pb-6 border-b border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
    >
      <div>
        <div className="overflow-hidden bg-[#E3DFD6] dark:bg-[#242424]">
          <EditorialImage
            src={fragment.imageData}
            alt={fragment.title}
            issueNumber={fragment.issueNumber}
            fallbackTitle={fragment.title}
            className="w-full aspect-[4/3] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-mono-index">{fragment.issueNumber}</span>
            <span aria-hidden="true">/</span>
            <span>{typeMeta.labelKo}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono-index">{dateStr}</span>
          </div>
          <button
            type="button"
            onClick={(e) => onToggleFavorite(fragment.id, e)}
            aria-label={fragment.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            aria-pressed={fragment.isFavorite}
            className="min-h-[44px] min-w-[44px] -my-2 -mr-2 flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <Bookmark
              className={`w-4 h-4 stroke-[1.5] ${
                fragment.isFavorite
                  ? 'fill-[#A34B3E] text-[#A34B3E] dark:fill-[#D47A6C] dark:text-[#D47A6C]'
                  : ''
              }`}
            />
          </button>
        </div>

        <h3 className="mt-2 text-lg font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors text-balance">
          {fragment.title}
        </h3>

        <p className="mt-2 text-sm text-[#57534E] dark:text-[#A5A5A5] leading-relaxed line-clamp-2">
          {fragment.subtitle || fragment.content}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 text-xs text-[#7A756D] dark:text-[#A5A5A5]">
        <span className="truncate">
          {fragment.placeName || fragment.musicTitle || typeMeta.labelEn}
        </span>
        <span className={`shrink-0 font-medium ${moodMeta.accentClass}`}>
          {moodMeta.labelKo}
        </span>
      </div>
    </article>
  );
};
