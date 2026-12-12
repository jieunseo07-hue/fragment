import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ImagePlus, Trash2, X } from 'lucide-react';
import { compressImageFile } from '../../services/archiveDb';
import {
  COLLECTION_NAME_SUGGESTIONS,
  FragmentCollection,
  FragmentItem,
} from '../../types/fragment';

interface CollectionFormModalProps {
  isOpen: boolean;
  editingCollection?: FragmentCollection | null;
  initialSuggestedTitle?: string;
  fragments: FragmentItem[];
  onClose: () => void;
  onSubmit: (payload: {
    id?: string;
    title: string;
    description?: string;
    coverImageData?: string;
  }) => Promise<void>;
}

export const CollectionFormModal: React.FC<CollectionFormModalProps> = ({
  isOpen,
  editingCollection,
  initialSuggestedTitle = '',
  fragments,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageData, setCoverImageData] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const initialValues = useMemo(() => {
    if (editingCollection) {
      return {
        title: editingCollection.title,
        description: editingCollection.description || '',
        coverImageData: editingCollection.coverImageData,
      };
    }
    return {
      title: initialSuggestedTitle,
      description: '',
      coverImageData: undefined,
    };
  }, [editingCollection, initialSuggestedTitle]);

  const isDirty =
    title !== initialValues.title ||
    description !== initialValues.description ||
    coverImageData !== initialValues.coverImageData;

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

  const requestClose = useCallback(() => {
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    performClose();
  }, [isDirty, confirmDiscard, performClose]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setConfirmDiscard(false);
    setIsClosing(false);
    setTitle(initialValues.title);
    setDescription(initialValues.description);
    setCoverImageData(initialValues.coverImageData);
  }, [isOpen, initialValues]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key === 'Tab' && formRef.current) {
        const focusable = formRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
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
  }, [isOpen, requestClose]);

  if (!isOpen) return null;

  const photoFragments = fragments.filter((f) => Boolean(f.imageData));

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('이미지 파일만 표지로 사용할 수 있습니다.');
      return;
    }
    try {
      setErrorMsg(null);
      const compressed = await compressImageFile(file, 1200);
      setCoverImageData(compressed);
    } catch {
      setErrorMsg('이미지를 처리하는 중 오류가 발생했습니다.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('컬렉션 제목을 입력해 주세요.');
      titleInputRef.current?.focus();
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit({
        id: editingCollection?.id,
        title: title.trim(),
        description: description.trim() || undefined,
        coverImageData,
      });
      performClose();
    } catch {
      setErrorMsg('컬렉션을 저장하지 못했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="collection-form-title"
      className={`fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#242424]/70 md:p-6 ${
        isClosing ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop-enter'
      }`}
      onClick={requestClose}
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={handleFormSubmit}
        onClick={(e) => e.stopPropagation()}
        className={`w-full md:max-w-xl max-h-[92vh] overflow-y-auto bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] border border-[#E3DFD6] dark:border-[#333333] ${
          isClosing ? 'animate-modal-panel-exit' : 'animate-modal-panel-enter'
        }`}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-[#F5F3EE] dark:bg-[#171717] border-b border-[#E3DFD6] dark:border-[#333333] flex items-center justify-between gap-4">
          <div>
            <p className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
              {editingCollection ? 'Edit Collection' : 'New Editorial Album'}
            </p>
            <h2 id="collection-form-title" className="text-base font-semibold">
              {editingCollection ? '컬렉션 편집' : '새 컬렉션 만들기'}
            </h2>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {confirmDiscard && (
            <div
              role="alert"
              className="p-4 border border-[#A34B3E] bg-[#A34B3E]/10 dark:bg-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-page-enter"
            >
              <p className="text-xs text-[#242424] dark:text-[#F5F3EE]">
                입력 중인 내용을 저장하지 않고 창을 닫을까요?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium"
                >
                  계속 편집
                </button>
                <button
                  type="button"
                  onClick={performClose}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] bg-[#A34B3E] text-[#F5F3EE] text-xs font-semibold"
                >
                  닫기
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 border border-[#A34B3E] bg-[#A34B3E]/10 text-xs text-[#A34B3E] dark:text-[#D47A6C]"
            >
              {errorMsg}
            </div>
          )}

          {/* Optional Suggested Names (Create mode) */}
          {!editingCollection && (
            <div>
              <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5] mb-2">
                추천 컬렉션 이름 (선택)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COLLECTION_NAME_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setTitle(suggestion);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-[2px] border text-xs press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                      title === suggestion
                        ? 'border-[#242424] bg-[#242424] text-[#F5F3EE] dark:border-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#171717]'
                        : 'border-[#E3DFD6] dark:border-[#333333] text-[#57534E] dark:text-[#A5A5A5] hover:border-[#242424] dark:hover:border-[#F5F3EE]'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="collection-title-input"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
            >
              컬렉션 제목 *
            </label>
            <input
              ref={titleInputRef}
              id="collection-title-input"
              type="text"
              value={title}
              aria-invalid={Boolean(errorMsg && !title.trim())}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="예: 오래 기억하고 싶은 순간"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm font-medium focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
            />
          </div>

          <div>
            <label
              htmlFor="collection-desc-input"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
            >
              설명 Description
            </label>
            <textarea
              id="collection-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="이 앨범에 모으고 싶은 주제나 분위기를 적어 보세요 (선택)"
              className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm leading-relaxed focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
            />
          </div>

          {/* Cover Photograph Selector / Uploader */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A5A5A5]">
                표지 사진 Cover Photograph
              </span>
              {coverImageData && (
                <button
                  type="button"
                  onClick={() => setCoverImageData(undefined)}
                  className="min-h-[44px] px-2 text-xs text-[#A34B3E] dark:text-[#D47A6C] hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3 stroke-[1.5]" />
                  표지 제거
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadCover}
            />

            <div className="flex items-start gap-4">
              {/* Preview */}
              <div className="w-24 aspect-[3/4] shrink-0 border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF] dark:bg-[#242424] overflow-hidden flex flex-col justify-between">
                {coverImageData ? (
                  <img
                    src={coverImageData}
                    alt="표지 미리보기"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-2 h-full flex flex-col justify-between">
                    <span className="font-mono-index text-[8px] text-[#7A756D] dark:text-[#A5A5A5]">
                      COVER
                    </span>
                    <span className="font-editorial italic text-xs leading-tight text-[#242424] dark:text-[#F5F3EE] line-clamp-3">
                      {title || 'Untitled'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3 min-w-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium inline-flex items-center gap-2 hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <ImagePlus className="w-4 h-4 stroke-[1.5]" />
                  직접 사진 업로드
                </button>

                {photoFragments.length > 0 && (
                  <div>
                    <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5] mb-1.5">
                      또는 아카이브 사진에서 선택
                    </p>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {photoFragments.slice(0, 8).map((frag) => {
                        const selected = coverImageData === frag.imageData;
                        return (
                          <button
                            key={frag.id}
                            type="button"
                            onClick={() => setCoverImageData(frag.imageData)}
                            title={frag.title}
                            aria-label={`${frag.title} 표지로 선택`}
                            aria-pressed={selected}
                            className={`w-12 h-14 shrink-0 overflow-hidden border transition-opacity focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                              selected
                                ? 'border-2 border-[#A34B3E] dark:border-[#D47A6C] opacity-100'
                                : 'border-[#E3DFD6] dark:border-[#333333] opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={frag.imageData}
                              alt={frag.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-[#E3DFD6] dark:border-[#333333] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={requestClose}
              className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] press-feedback"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 press-feedback transition-colors disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5 stroke-[1.6]" />
              <span>{editingCollection ? '변경 사항 저장' : '컬렉션 만들기'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
