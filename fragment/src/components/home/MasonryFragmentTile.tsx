import React from 'react';
import { Bookmark, Disc3, MapPin } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentItem, MOOD_META } from '../../types/fragment';
import { formatEditorialDate, formatTimeShort } from '../../utils/format';
import { EditorialImage } from '../common/EditorialImage';

interface MasonryFragmentTileProps {
  fragment: FragmentItem;
  onOpen: (fragment: FragmentItem) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export const MasonryFragmentTile: React.FC<MasonryFragmentTileProps> = ({
  fragment,
  onOpen,
  onToggleFavorite,
}) => {
  const typeMeta = FRAGMENT_TYPE_META[fragment.type];
  const moodMeta = MOOD_META[fragment.mood];
  const dateStr = formatEditorialDate(fragment.createdAt);
  const timeStr = formatTimeShort(fragment.createdAt);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(fragment);
    }
  };

  const BookmarkButton = (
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

  // 1. PHOTOGRAPH: Generous visual space, analog gallery plate + minimal caption
  if (fragment.type === 'photo') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        className="break-inside-avoid mb-10 group cursor-pointer pb-6 border-b border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="overflow-hidden bg-[#ECE8DF] dark:bg-[#242424]">
          <EditorialImage
            src={fragment.imageData}
            alt={fragment.title}
            issueNumber={fragment.issueNumber}
            fallbackTitle={fragment.title}
            className="w-full aspect-[3/4] sm:aspect-[4/5] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <span className="font-mono-index">
            {fragment.issueNumber} / 사진 / {dateStr}
          </span>
          {BookmarkButton}
        </div>

        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors text-balance">
          {fragment.title}
        </h3>

        {fragment.imageCaption ? (
          <p className="mt-1.5 font-editorial italic text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
            {fragment.imageCaption}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A5A5A5] line-clamp-2 leading-relaxed">
            {fragment.subtitle || fragment.content}
          </p>
        )}
      </article>
    );
  }

  // 2. THOUGHT / QUOTE: Expressive editorial typography instead of a generic card box
  if (fragment.type === 'thought') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        className="break-inside-avoid mb-10 group cursor-pointer py-7 border-t-2 border-b border-[#242424] dark:border-[#E3DFD6] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <span className="font-mono-index text-[#A34B3E] dark:text-[#D47A6C]">
            {fragment.issueNumber} / 문장 · NOTE
          </span>
          {BookmarkButton}
        </div>

        <blockquote className="mt-4 font-editorial italic text-2xl sm:text-[26px] leading-[1.42] text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors">
          “{fragment.content.slice(0, 120)}
          {fragment.content.length > 120 ? '…' : ''}”
        </blockquote>

        <div className="mt-5 pt-3.5 border-t border-[#E3DFD6] dark:border-[#333333] flex items-baseline justify-between gap-3">
          <h3 className="text-xs font-semibold text-[#242424] dark:text-[#F5F3EE] truncate">
            {fragment.title}
          </h3>
          <span className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
            {dateStr}
          </span>
        </div>
      </article>
    );
  }

  // 3. MUSIC: Analog listening note / soundtrack sleeve layout
  if (fragment.type === 'music') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        className="break-inside-avoid mb-10 group cursor-pointer bg-[#ECE8DF]/70 dark:bg-[#242424] border border-[#E3DFD6] dark:border-[#333333] p-5 sm:p-6 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <span className="font-mono-index inline-flex items-center gap-1.5">
            <Disc3 className="w-3.5 h-3.5 stroke-[1.5] text-[#A34B3E] dark:text-[#D47A6C]" />
            {fragment.issueNumber} / SOUNDTRACK
          </span>
          {BookmarkButton}
        </div>

        {fragment.imageData && (
          <div className="mt-4 overflow-hidden bg-[#E3DFD6] dark:bg-[#171717]">
            <EditorialImage
              src={fragment.imageData}
              alt={fragment.title}
              className="w-full aspect-square transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          </div>
        )}

        <div className="mt-4 pb-3.5 border-b border-[#D5D0C5] dark:border-[#333333]">
          <p className="font-editorial text-2xl font-medium leading-tight text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors">
            {fragment.musicTitle || fragment.title}
          </p>
          {fragment.musicArtist && (
            <p className="mt-1 text-xs font-medium text-[#57534E] dark:text-[#A5A5A5]">
              {fragment.musicArtist}
            </p>
          )}
        </div>

        <h3 className="mt-3.5 text-sm font-semibold text-[#242424] dark:text-[#F5F3EE]">
          {fragment.title}
        </h3>
        <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A5A5A5] leading-relaxed line-clamp-3">
          {fragment.content}
        </p>

        <div className="mt-4 flex items-center justify-between text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <span className="font-mono-index">{dateStr}</span>
          <span className={moodMeta.accentClass}>{moodMeta.labelKo}</span>
        </div>
      </article>
    );
  }

  // 4. PLACE: Location-led field dispatch with wide aspect plate
  if (fragment.type === 'place') {
    return (
      <article
        onClick={() => onOpen(fragment)}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        className="break-inside-avoid mb-10 group cursor-pointer pb-6 border-b border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E3DFD6] dark:border-[#333333] text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
            <MapPin className="w-3.5 h-3.5 stroke-[1.5] text-[#A34B3E] dark:text-[#D47A6C] shrink-0" />
            {fragment.placeName || '어느 장소의 기록'}
          </span>
          {BookmarkButton}
        </div>

        {fragment.imageData && (
          <div className="mt-3.5 overflow-hidden bg-[#ECE8DF] dark:bg-[#242424]">
            <EditorialImage
              src={fragment.imageData}
              alt={fragment.title}
              className="w-full aspect-[4/3] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          </div>
        )}

        <p className="mt-3.5 font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
          {fragment.issueNumber} / PLACE LOG / {dateStr}
        </p>

        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors text-balance">
          {fragment.title}
        </h3>

        <p className="mt-2 text-xs text-[#57534E] dark:text-[#A5A5A5] leading-relaxed line-clamp-3">
          {fragment.subtitle || fragment.content}
        </p>
      </article>
    );
  }

  // 5. EMOTION: Atmospheric mood study with Sage/Stone editorial accent
  return (
    <article
      onClick={() => onOpen(fragment)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      className="break-inside-avoid mb-10 group cursor-pointer pb-6 border-b border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
    >
      <div className="p-5 bg-[#A8B09C]/20 dark:bg-[#A8B09C]/10 border border-[#A8B09C]/40 dark:border-[#A8B09C]/25">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C6650] dark:text-[#A8B09C]">
          <span className="font-mono-index">
            {fragment.issueNumber} / {typeMeta.labelEn.toUpperCase()}
          </span>
          {BookmarkButton}
        </div>

        <p className="mt-3 font-editorial italic text-2xl text-[#242424] dark:text-[#F5F3EE]">
          {moodMeta.labelEn} — <span className="not-italic font-sans text-lg font-semibold">{moodMeta.labelKo}</span>
        </p>

        {fragment.imageData && (
          <div className="mt-4 overflow-hidden bg-[#E3DFD6] dark:bg-[#171717]">
            <EditorialImage
              src={fragment.imageData}
              alt={fragment.title}
              className="w-full aspect-[16/10] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          </div>
        )}
      </div>

      <h3 className="mt-3.5 text-base font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors">
        {fragment.title}
      </h3>
      <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A5A5A5] leading-relaxed line-clamp-3">
        {fragment.content}
      </p>
      <p className="mt-3 font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
        {dateStr} · {timeStr}
      </p>
    </article>
  );
};
