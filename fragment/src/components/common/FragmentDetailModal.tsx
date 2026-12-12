import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Disc3,
  Download,
  Edit3,
  MapPin,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  FRAGMENT_TYPE_META,
  FragmentCollection,
  FragmentItem,
  MOOD_META,
} from '../../types/fragment';
import { formatEditorialDate, formatKoreanDate, formatTimeShort } from '../../utils/format';
import { EditorialImage } from './EditorialImage';

interface FragmentDetailModalProps {
  fragment: FragmentItem | null;
  collections: FragmentCollection[];
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onSetFeatured: (id: string) => void;
  onToggleInCollection: (fragmentId: string, collectionId: string) => void;
  onEdit: (fragment: FragmentItem) => void;
  onDelete: (id: string) => void;
}

export const FragmentDetailModal: React.FC<FragmentDetailModalProps> = ({
  fragment,
  collections,
  onClose,
  onToggleFavorite,
  onSetFeatured,
  onToggleInCollection,
  onEdit,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [bookmarkPopped, setBookmarkPopped] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const requestClose = useCallback(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onClose();
      return;
    }
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 150);
  }, [onClose]);

  useEffect(() => {
    setConfirmDelete(false);
    setActionNotice(null);
    setIsClosing(false);
  }, [fragment?.id]);

  // Body scroll lock, focus save/restore, Escape & Tab focus trap
  useEffect(() => {
    if (!fragment) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [fragment, requestClose]);

  if (!fragment) return null;

  const typeMeta = FRAGMENT_TYPE_META[fragment.type];
  const moodMeta = MOOD_META[fragment.mood];

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice((prev) => (prev === msg ? null : prev)), 2500);
  };

  const buildShareText = () => {
    const lines = [
      `[FRAGMENT ${fragment.issueNumber}] ${fragment.title}`,
      fragment.subtitle ? fragment.subtitle : '',
      '',
      fragment.content,
      '',
      `날짜: ${formatEditorialDate(fragment.createdAt)} (${moodMeta.labelKo})`,
      fragment.placeName ? `장소: ${fragment.placeName}` : '',
      fragment.musicTitle
        ? `음악: ${fragment.musicTitle}${fragment.musicArtist ? ` — ${fragment.musicArtist}` : ''}`
        : '',
      fragment.tags.length > 0 ? `태그: ${fragment.tags.map((t) => `#${t}`).join(' ')}` : '',
    ];
    return lines.filter((l, idx, arr) => l !== '' || (idx > 0 && arr[idx - 1] !== '')).join('\n');
  };

  const handleShare = async () => {
    const text = buildShareText();
    try {
      if (navigator.share) {
        await navigator.share({
          title: `FRAGMENT — ${fragment.title}`,
          text,
        });
        showNotice('공유 시트를 열었습니다.');
        return;
      }
    } catch {
      // User cancelled share or share unavailable -> fallback to clipboard
    }

    try {
      await navigator.clipboard.writeText(text);
      showNotice('조각의 내용이 클립보드에 복사되었습니다.');
    } catch {
      showNotice('클립보드 복사를 지원하지 않는 환경입니다.');
    }
  };

  const handleExportSingle = () => {
    const mdContent = [
      `# ${fragment.title}`,
      fragment.subtitle ? `> ${fragment.subtitle}` : '',
      '',
      `- 번호: ${fragment.issueNumber}`,
      `- 유형: ${typeMeta.labelKo} (${typeMeta.labelEn})`,
      `- 날짜: ${formatEditorialDate(fragment.createdAt)} ${formatTimeShort(fragment.createdAt)}`,
      `- 감정: ${moodMeta.labelKo} (${moodMeta.labelEn})`,
      fragment.placeName ? `- 장소: ${fragment.placeName}` : '',
      fragment.musicTitle
        ? `- 음악: ${fragment.musicTitle}${fragment.musicArtist ? ` — ${fragment.musicArtist}` : ''}`
        : '',
      fragment.tags.length > 0 ? `- 태그: ${fragment.tags.map((t) => `#${t}`).join(' ')}` : '',
      '',
      fragment.content,
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeSlug = fragment.issueNumber.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `fragment-${safeSlug}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('마크다운(.md) 파일로 내보냈습니다.');
  };

  const handleBookmarkClick = () => {
    setBookmarkPopped(true);
    setTimeout(() => setBookmarkPopped(false), 300);
    onToggleFavorite(fragment.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fragment-detail-title"
      className={`fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#242424]/70 md:p-6 ${
        isClosing ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop-enter'
      }`}
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full md:max-w-3xl max-h-[92vh] overflow-y-auto bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] border border-[#E3DFD6] dark:border-[#333333] ${
          isClosing ? 'animate-modal-panel-exit' : 'animate-modal-panel-enter'
        }`}
      >
        {/* Top Utility Bar */}
        <div className="sticky top-0 z-10 px-4 sm:px-9 py-3 bg-[#F5F3EE] dark:bg-[#171717] border-b border-[#E3DFD6] dark:border-[#333333] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#6E6A63] dark:text-[#A5A5A5] min-w-0 truncate">
            <span className="font-mono-index text-[#A34B3E] dark:text-[#D47A6C] font-medium">
              {fragment.issueNumber}
            </span>
            <span aria-hidden="true">/</span>
            <span>{typeMeta.labelKo}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono-index">{formatEditorialDate(fragment.createdAt)}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBookmarkClick}
              aria-label={fragment.isFavorite ? '즐겨찾기 해제' : '즐겨찾기'}
              aria-pressed={fragment.isFavorite}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-[#E3DFD6]/50 dark:hover:bg-[#242424] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <Bookmark
                className={`w-[18px] h-[18px] stroke-[1.5] transition-colors ${
                  bookmarkPopped ? 'animate-bookmark-pop' : ''
                } ${
                  fragment.isFavorite
                    ? 'fill-[#A34B3E] text-[#A34B3E] dark:fill-[#D47A6C] dark:text-[#D47A6C]'
                    : 'text-[#7A756D] dark:text-[#A5A5A5]'
                }`}
              />
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={requestClose}
              aria-label="닫기"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] hover:bg-[#E3DFD6]/50 dark:hover:bg-[#242424] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-9 py-7 sm:py-10">
          {/* Editorial Heading */}
          <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
            {typeMeta.labelEn} Archive · {formatKoreanDate(fragment.createdAt)}{' '}
            {formatTimeShort(fragment.createdAt)}
          </p>

          <h2
            id="fragment-detail-title"
            className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-balance"
          >
            {fragment.title}
          </h2>

          {fragment.subtitle && (
            <p className="mt-3 text-base text-[#57534E] dark:text-[#B8B2A6] leading-relaxed">
              {fragment.subtitle}
            </p>
          )}

          {/* Hero Photograph Plate — preserving original image proportions */}
          {fragment.imageData && (
            <figure className="mt-7">
              <div className="bg-[#ECE8DF]/60 dark:bg-[#242424] flex justify-center overflow-hidden">
                <EditorialImage
                  src={fragment.imageData}
                  alt={fragment.title}
                  className="w-full h-auto max-h-[68vh] object-contain"
                />
              </div>
              {fragment.imageCaption && (
                <figcaption className="mt-2.5 font-editorial italic text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
                  {fragment.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Editorial Prose with Drop-Cap */}
          <div className="mt-8 max-w-prose">
            <p className="text-[15.5px] leading-[1.85] text-[#242424] dark:text-[#E8E4DC] whitespace-pre-line break-words first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-[0.9] first-letter:text-[#A34B3E] dark:first-letter:text-[#D47A6C]">
              {fragment.content}
            </p>
          </div>

          {/* Swiss-Editorial Accession Metadata List */}
          <dl className="mt-10 pt-6 border-t border-[#E3DFD6] dark:border-[#333333] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div className="flex justify-between gap-4 sm:block border-b border-[#E3DFD6]/70 dark:border-[#333333] pb-2.5 sm:border-0 sm:pb-0">
              <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                Mood · 감정의 결
              </dt>
              <dd className={`mt-0 sm:mt-1 font-medium text-right sm:text-left ${moodMeta.accentClass}`}>
                {moodMeta.labelKo} ({moodMeta.labelEn})
              </dd>
            </div>

            {fragment.placeName && (
              <div className="flex justify-between gap-4 sm:block border-b border-[#E3DFD6]/70 dark:border-[#333333] pb-2.5 sm:border-0 sm:pb-0">
                <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                  Location · 장소
                </dt>
                <dd className="mt-0 sm:mt-1 inline-flex items-center gap-1.5 text-[#242424] dark:text-[#F5F3EE] text-right sm:text-left">
                  <MapPin className="w-3.5 h-3.5 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] shrink-0" />
                  <span>{fragment.placeName}</span>
                </dd>
              </div>
            )}

            {(fragment.musicTitle || fragment.musicArtist) && (
              <div className="flex justify-between gap-4 sm:block border-b border-[#E3DFD6]/70 dark:border-[#333333] pb-2.5 sm:border-0 sm:pb-0">
                <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                  Soundtrack · 음악
                </dt>
                <dd className="mt-0 sm:mt-1 inline-flex items-center gap-1.5 text-[#242424] dark:text-[#F5F3EE] text-right sm:text-left">
                  <Disc3 className="w-3.5 h-3.5 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] shrink-0" />
                  <span>
                    {fragment.musicTitle}
                    {fragment.musicArtist ? ` — ${fragment.musicArtist}` : ''}
                  </span>
                </dd>
              </div>
            )}

            <div className="flex justify-between gap-4 sm:block border-b border-[#E3DFD6]/70 dark:border-[#333333] pb-2.5 sm:border-0 sm:pb-0">
              <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                Last Edited · 최근 수정
              </dt>
              <dd className="mt-0 sm:mt-1 font-mono-index text-xs text-[#57534E] dark:text-[#A5A5A5]">
                {formatEditorialDate(fragment.updatedAt)} {formatTimeShort(fragment.updatedAt)}
              </dd>
            </div>

            {fragment.tags.length > 0 && (
              <div className="sm:col-span-2 pt-1">
                <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5]">
                  Index Tags
                </dt>
                <dd className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#57534E] dark:text-[#A5A5A5]">
                  {fragment.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </dd>
              </div>
            )}

            {collections.length > 0 && (
              <div className="sm:col-span-2 pt-3 border-t border-[#E3DFD6]/70 dark:border-[#333333]">
                <dt className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5] mb-2">
                  Collections · 컬렉션에 담기
                </dt>
                <dd className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const isMember = col.fragmentIds.includes(fragment.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        aria-pressed={isMember}
                        onClick={() => onToggleInCollection(fragment.id, col.id)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-[2px] border text-xs inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                          isMember
                            ? 'border-[#A34B3E] bg-[#A34B3E] text-[#F5F3EE] dark:border-[#D47A6C] dark:bg-[#D47A6C] dark:text-[#171717] font-medium'
                            : 'border-[#D5D0C5] dark:border-[#333333] text-[#57534E] dark:text-[#A5A5A5] hover:border-[#242424] dark:hover:border-[#F5F3EE]'
                        }`}
                      >
                        {isMember && <Check className="w-3 h-3 stroke-[2]" />}
                        <span>{col.title}</span>
                      </button>
                    );
                  })}
                </dd>
              </div>
            )}
          </dl>

          {actionNotice && (
            <div
              role="status"
              className="mt-6 px-3.5 py-2.5 border border-[#A8B09C] bg-[#A8B09C]/15 text-xs font-medium text-[#242424] dark:text-[#F5F3EE] inline-flex items-center gap-2 animate-page-enter"
            >
              <Check className="w-3.5 h-3.5 stroke-[1.6]" />
              {actionNotice}
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="mt-8 pt-5 border-t border-[#E3DFD6] dark:border-[#333333] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(fragment)}
                className="min-h-[44px] px-4 py-2 rounded-[2px] text-xs font-medium inline-flex items-center gap-1.5 border border-[#242424] dark:border-[#F5F3EE] bg-[#242424] dark:bg-[#F5F3EE] text-[#F5F3EE] dark:text-[#171717] hover:bg-[#A34B3E] hover:border-[#A34B3E] dark:hover:bg-[#A8B09C] dark:hover:border-[#A8B09C] press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <Edit3 className="w-3.5 h-3.5 stroke-[1.5]" />
                수정하기
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="min-h-[44px] px-3.5 py-2 rounded-[2px] text-xs font-medium inline-flex items-center gap-1.5 border border-[#D5D0C5] dark:border-[#333333] text-[#242424] dark:text-[#F5F3EE] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <Share2 className="w-3.5 h-3.5 stroke-[1.5]" />
                공유 / 복사
              </button>

              <button
                type="button"
                onClick={handleExportSingle}
                className="min-h-[44px] px-3.5 py-2 rounded-[2px] text-xs font-medium inline-flex items-center gap-1.5 border border-[#D5D0C5] dark:border-[#333333] text-[#242424] dark:text-[#F5F3EE] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <Download className="w-3.5 h-3.5 stroke-[1.5]" />
                내보내기 (.md)
              </button>

              <button
                type="button"
                onClick={() => onSetFeatured(fragment.id)}
                aria-pressed={fragment.isFeatured}
                className={`min-h-[44px] px-3.5 py-2 rounded-[2px] text-xs font-medium inline-flex items-center gap-1.5 border press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                  fragment.isFeatured
                    ? 'border-[#A34B3E] bg-[#A34B3E]/10 text-[#A34B3E] dark:border-[#D47A6C] dark:text-[#D47A6C]'
                    : 'border-[#D5D0C5] dark:border-[#333333] text-[#57534E] dark:text-[#A5A5A5] hover:border-[#242424] dark:hover:border-[#F5F3EE]'
                }`}
              >
                <Star className={`w-3.5 h-3.5 stroke-[1.5] ${fragment.isFeatured ? 'fill-current' : ''}`} />
                {fragment.isFeatured ? '홈 표지' : '표지 지정'}
              </button>
            </div>

            <div>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                  삭제
                </button>
              ) : (
                <div className="flex items-center gap-2 animate-page-enter">
                  <span className="text-xs text-[#7A756D] dark:text-[#A5A5A5]">삭제할까요?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[44px] px-3 py-1.5 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs text-[#242424] dark:text-[#F5F3EE] press-feedback"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(fragment.id);
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-[2px] text-xs font-medium bg-[#A34B3E] text-[#F5F3EE] hover:bg-[#8A3D32] press-feedback"
                  >
                    삭제 확인
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
