import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentCollection, FragmentItem } from '../../types/fragment';
import { formatEditorialDate } from '../../utils/format';

interface FragmentPickerModalProps {
  isOpen: boolean;
  collection: FragmentCollection | null;
  fragments: FragmentItem[];
  onClose: () => void;
  onSaveSelection: (collectionId: string, selectedFragmentIds: string[]) => Promise<void>;
}

export const FragmentPickerModal: React.FC<FragmentPickerModalProps> = ({
  isOpen,
  collection,
  fragments,
  onClose,
  onSaveSelection,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const performClose = useCallback(() => {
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
    if (isOpen && collection) {
      setSelectedIds(collection.fragmentIds);
      setQuery('');
      setIsClosing(false);
    }
  }, [isOpen, collection]);

  useEffect(() => {
    if (!isOpen || !collection) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        performClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'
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
    window.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, collection, performClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return fragments;
    return fragments.filter((f) =>
      [f.title, f.subtitle || '', f.placeName || '', f.musicTitle || '', ...f.tags]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [fragments, query]);

  if (!isOpen || !collection) return null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = async () => {
    setIsSaving(true);
    try {
      await onSaveSelection(collection.id, selectedIds);
      performClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="picker-modal-title"
      className={`fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#242424]/70 md:p-6 ${
        isClosing ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop-enter'
      }`}
      onClick={performClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full md:max-w-2xl max-h-[88vh] flex flex-col bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] border border-[#E3DFD6] dark:border-[#333333] ${
          isClosing ? 'animate-modal-panel-exit' : 'animate-modal-panel-enter'
        }`}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#E3DFD6] dark:border-[#333333] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5] truncate">
              Curate Album — {collection.title}
            </p>
            <h2 id="picker-modal-title" className="text-base font-semibold truncate">
              컬렉션에 조각 담기 ({selectedIds.length}개 선택됨)
            </h2>
          </div>

          <button
            type="button"
            onClick={performClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-3 border-b border-[#E3DFD6] dark:border-[#333333]">
          <div className="relative">
            <Search className="w-4 h-4 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="조각 제목, 장소, 음악으로 찾기..."
              className="w-full min-h-[44px] pl-9 pr-4 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E3DFD6] dark:divide-[#333333] px-5 sm:px-6">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#7A756D] dark:text-[#A5A5A5]">
              선택할 수 있는 조각이 없습니다.
            </p>
          ) : (
            filtered.map((frag) => {
              const checked = selectedIds.includes(frag.id);
              return (
                <button
                  key={frag.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleId(frag.id)}
                  className="w-full min-h-[56px] py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#ECE8DF]/40 dark:hover:bg-[#242424] px-2 -mx-2 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-5 h-5 shrink-0 border flex items-center justify-center transition-colors ${
                        checked
                          ? 'border-[#A34B3E] bg-[#A34B3E] text-[#F5F3EE] dark:border-[#D47A6C] dark:bg-[#D47A6C] dark:text-[#171717]'
                          : 'border-[#D5D0C5] dark:border-[#333333]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[2]" />}
                    </span>

                    {frag.imageData && (
                      <img
                        src={frag.imageData}
                        alt={frag.title}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 object-cover shrink-0 bg-[#ECE8DF] dark:bg-[#242424]"
                      />
                    )}

                    <div className="min-w-0">
                      <p className="font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
                        {frag.issueNumber} · {FRAGMENT_TYPE_META[frag.type].labelKo} ·{' '}
                        {formatEditorialDate(frag.createdAt)}
                      </p>
                      <p className="text-sm font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
                        {frag.title}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#E3DFD6] dark:border-[#333333] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={performClose}
            className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium press-feedback"
          >
            취소
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold press-feedback transition-colors disabled:opacity-60"
          >
            선택 완료 ({selectedIds.length})
          </button>
        </div>
      </div>
    </div>
  );
};
