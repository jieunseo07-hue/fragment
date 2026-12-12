import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ImagePlus, Trash2, X } from 'lucide-react';
import { compressImageFile } from '../../services/archiveDb';
import {
  FRAGMENT_TYPE_META,
  FragmentCollection,
  FragmentItem,
  FragmentType,
  MOOD_META,
  MoodType,
} from '../../types/fragment';
import { toDatetimeLocalInput } from '../../utils/format';

interface CreateViewProps {
  initialType?: FragmentType;
  editingFragment?: FragmentItem | null;
  collections: FragmentCollection[];
  onSave: (payload: {
    id?: string;
    type: FragmentType;
    title: string;
    subtitle?: string;
    content: string;
    imageData?: string;
    imageCaption?: string;
    musicTitle?: string;
    musicArtist?: string;
    placeName?: string;
    mood: MoodType;
    tags: string[];
    isFeatured: boolean;
    createdAt: string;
    collectionIds: string[];
  }) => Promise<void>;
  onBack: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export const CreateView: React.FC<CreateViewProps> = ({
  initialType = 'photo',
  editingFragment,
  collections,
  onSave,
  onBack,
  onDirtyChange,
}) => {
  const [type, setType] = useState<FragmentType>(editingFragment?.type || initialType);
  const [title, setTitle] = useState(editingFragment?.title || '');
  const [subtitle, setSubtitle] = useState(editingFragment?.subtitle || '');
  const [content, setContent] = useState(editingFragment?.content || '');
  const [imageData, setImageData] = useState<string | undefined>(editingFragment?.imageData);
  const [imageCaption, setImageCaption] = useState(editingFragment?.imageCaption || '');
  const [musicTitle, setMusicTitle] = useState(editingFragment?.musicTitle || '');
  const [musicArtist, setMusicArtist] = useState(editingFragment?.musicArtist || '');
  const [placeName, setPlaceName] = useState(editingFragment?.placeName || '');
  const [mood, setMood] = useState<MoodType>(editingFragment?.mood || 'calm');
  const [tagsInput, setTagsInput] = useState(
    editingFragment?.tags ? editingFragment.tags.join(', ') : ''
  );
  const [isFeatured, setIsFeatured] = useState(editingFragment?.isFeatured || false);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(() =>
    editingFragment
      ? collections.filter((c) => c.fragmentIds.includes(editingFragment.id)).map((c) => c.id)
      : []
  );
  const [createdAtInput, setCreatedAtInput] = useState(() =>
    toDatetimeLocalInput(editingFragment?.createdAt)
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; content?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const contentInputRef = useRef<HTMLTextAreaElement>(null);

  const initialSnapshot = useMemo(() => {
    if (editingFragment) {
      return {
        type: editingFragment.type,
        title: editingFragment.title,
        subtitle: editingFragment.subtitle || '',
        content: editingFragment.content,
        imageData: editingFragment.imageData,
        imageCaption: editingFragment.imageCaption || '',
        musicTitle: editingFragment.musicTitle || '',
        musicArtist: editingFragment.musicArtist || '',
        placeName: editingFragment.placeName || '',
        mood: editingFragment.mood,
        tagsInput: editingFragment.tags.join(', '),
        isFeatured: editingFragment.isFeatured,
        collectionIds: collections
          .filter((c) => c.fragmentIds.includes(editingFragment.id))
          .map((c) => c.id)
          .sort()
          .join(','),
      };
    }
    return {
      type: initialType,
      title: '',
      subtitle: '',
      content: '',
      imageData: undefined,
      imageCaption: '',
      musicTitle: '',
      musicArtist: '',
      placeName: '',
      mood: 'calm' as MoodType,
      tagsInput: '',
      isFeatured: false,
      collectionIds: '',
    };
  }, [editingFragment, initialType, collections]);

  useEffect(() => {
    setConfirmDiscard(false);
    setErrorMessage(null);
    setFieldErrors({});
    if (editingFragment) {
      setType(editingFragment.type);
      setTitle(editingFragment.title);
      setSubtitle(editingFragment.subtitle || '');
      setContent(editingFragment.content);
      setImageData(editingFragment.imageData);
      setImageCaption(editingFragment.imageCaption || '');
      setMusicTitle(editingFragment.musicTitle || '');
      setMusicArtist(editingFragment.musicArtist || '');
      setPlaceName(editingFragment.placeName || '');
      setMood(editingFragment.mood);
      setTagsInput(editingFragment.tags.join(', '));
      setIsFeatured(editingFragment.isFeatured);
      setCreatedAtInput(toDatetimeLocalInput(editingFragment.createdAt));
      setSelectedCollectionIds(
        collections.filter((c) => c.fragmentIds.includes(editingFragment.id)).map((c) => c.id)
      );
    } else {
      setType(initialType);
      setSelectedCollectionIds([]);
    }
  }, [editingFragment, initialType, collections]);

  const isDirty = useMemo(() => {
    const currentCollectionKey = [...selectedCollectionIds].sort().join(',');
    return (
      type !== initialSnapshot.type ||
      title !== initialSnapshot.title ||
      subtitle !== initialSnapshot.subtitle ||
      content !== initialSnapshot.content ||
      imageData !== initialSnapshot.imageData ||
      imageCaption !== initialSnapshot.imageCaption ||
      musicTitle !== initialSnapshot.musicTitle ||
      musicArtist !== initialSnapshot.musicArtist ||
      placeName !== initialSnapshot.placeName ||
      mood !== initialSnapshot.mood ||
      tagsInput !== initialSnapshot.tagsInput ||
      isFeatured !== initialSnapshot.isFeatured ||
      currentCollectionKey !== initialSnapshot.collectionIds
    );
  }, [
    type,
    title,
    subtitle,
    content,
    imageData,
    imageCaption,
    musicTitle,
    musicArtist,
    placeName,
    mood,
    tagsInput,
    isFeatured,
    selectedCollectionIds,
    initialSnapshot,
  ]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const handleRequestBack = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onBack();
  };

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setErrorMessage('이미지 파일(JPG, PNG, WebP 등)만 업로드할 수 있습니다.');
      return;
    }
    try {
      setErrorMessage(null);
      const compressed = await compressImageFile(file);
      setImageData(compressed);
    } catch {
      setErrorMessage('이미지를 처리하는 중 문제가 발생했습니다.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextFieldErrors: { title?: string; content?: string } = {};

    if (!title.trim()) {
      nextFieldErrors.title = '조각을 구분할 제목을 입력해 주세요.';
    }
    if (!content.trim()) {
      nextFieldErrors.content = '기억의 본문 내용을 조금이라도 남겨 주세요.';
    }

    if (nextFieldErrors.title || nextFieldErrors.content) {
      setFieldErrors(nextFieldErrors);
      setErrorMessage(nextFieldErrors.title || nextFieldErrors.content || null);
      if (nextFieldErrors.title) {
        titleInputRef.current?.focus();
      } else if (nextFieldErrors.content) {
        contentInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setErrorMessage(null);
    setIsSaving(true);

    try {
      const parsedTags = tagsInput
        .split(/[,#]/)
        .map((t) => t.trim())
        .filter(Boolean);

      const isoDate = createdAtInput
        ? new Date(createdAtInput).toISOString()
        : new Date().toISOString();

      await onSave({
        id: editingFragment?.id,
        type,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        content: content.trim(),
        imageData,
        imageCaption: imageCaption.trim() || undefined,
        musicTitle: musicTitle.trim() || undefined,
        musicArtist: musicArtist.trim() || undefined,
        placeName: placeName.trim() || undefined,
        mood,
        tags: Array.from(new Set(parsedTags)),
        isFeatured,
        createdAt: isoDate,
        collectionIds: selectedCollectionIds,
      });
    } catch {
      setErrorMessage('저장 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsSaving(false);
    }
  };

  const typeMeta = FRAGMENT_TYPE_META[type];
  const typeKeys = Object.keys(FRAGMENT_TYPE_META) as FragmentType[];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-9 sm:space-y-10">
      {/* Consistent Back Navigation & Header */}
      <header className="border-b border-[#E3DFD6] dark:border-[#333333] pb-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleRequestBack}
            className="min-h-[44px] pr-3 inline-flex items-center gap-2 text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C]"
          >
            <ArrowLeft className="w-4 h-4 stroke-[1.5]" />
            <span>돌아가기</span>
          </button>

          {isDirty && (
            <span className="font-mono-index text-[11px] text-[#A34B3E] dark:text-[#D47A6C]">
              작성 중인 변경사항 있음
            </span>
          )}
        </div>

        {confirmDiscard && (
          <div
            role="alert"
            className="p-4 border border-[#A34B3E] bg-[#A34B3E]/10 dark:bg-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-page-enter"
          >
            <p className="text-xs text-[#242424] dark:text-[#F5F3EE]">
              저장하지 않은 내용이 있습니다. 작성 중인 내용을 버리고 돌아갈까요?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] bg-[#F5F3EE] dark:bg-[#171717] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] press-feedback"
              >
                계속 작성
              </button>
              <button
                type="button"
                onClick={() => {
                  onDirtyChange?.(false);
                  onBack();
                }}
                className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] bg-[#A34B3E] text-[#F5F3EE] text-xs font-semibold press-feedback"
              >
                버리고 나가기
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
              {editingFragment ? `Edit Entry — ${editingFragment.issueNumber}` : 'New Editorial Entry'}
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE] text-balance">
              {editingFragment ? '조각 다듬기' : '새로운 조각 기록하기'}
            </h1>
          </div>

          {editingFragment && (
            <button
              type="button"
              onClick={handleRequestBack}
              className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] inline-flex items-center gap-1.5 hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
              편집 취소
            </button>
          )}
        </div>
      </header>

      {/* Fragment Category Selector */}
      <section aria-label="조각 유형 선택">
        <span className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-3">
          수집 유형 <span className="font-editorial italic ml-1">Category</span>
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-l border-[#E3DFD6] dark:border-[#333333]">
          {typeKeys.map((key, idx) => {
            const meta = FRAGMENT_TYPE_META[key];
            const active = type === key;
            const isLastOddMobile = idx === typeKeys.length - 1;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setType(key)}
                aria-pressed={active}
                className={`min-h-[48px] px-4 py-2.5 border-r border-b border-[#E3DFD6] dark:border-[#333333] text-left press-feedback transition-colors flex items-center justify-between gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                  isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  active
                    ? 'bg-[#242424] text-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#171717]'
                    : 'bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] hover:bg-[#ECE8DF] dark:hover:bg-[#242424]'
                }`}
              >
                <span className="text-xs font-medium whitespace-nowrap">{meta.labelKo}</span>
                <span className="font-editorial italic text-xs opacity-75 whitespace-nowrap">
                  {meta.labelEn}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-[#6E6A63] dark:text-[#A5A5A5]">{typeMeta.promptHint}</p>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#A34B3E] bg-[#A34B3E]/10 text-xs text-[#A34B3E] dark:text-[#D47A6C] animate-page-enter"
        >
          {errorMessage}
        </div>
      )}

      {/* Asymmetrical Editorial Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left Main Writing Canvas */}
        <div className="lg:col-span-7 space-y-7 min-w-0">
          <div>
            <label
              htmlFor="frag-title"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2"
            >
              제목 <span className="font-editorial italic ml-1">Title *</span>
            </label>
            <input
              ref={titleInputRef}
              id="frag-title"
              type="text"
              value={title}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'frag-title-error' : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder="예: 창가 테이블의 첫 번째 모닝 드립"
              className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-[2px] border bg-[#ECE8DF]/35 dark:bg-[#242424] text-base font-medium text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none transition-colors ${
                fieldErrors.title
                  ? 'border-[#A34B3E] dark:border-[#D47A6C]'
                  : 'border-[#E3DFD6] dark:border-[#333333] focus:border-[#242424] dark:focus:border-[#F5F3EE]'
              }`}
            />
            {fieldErrors.title && (
              <p id="frag-title-error" className="mt-1.5 text-xs text-[#A34B3E] dark:text-[#D47A6C]">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="frag-subtitle"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2"
            >
              부제 또는 한 줄 인상 <span className="font-editorial italic ml-1">Subtitle</span>
            </label>
            <input
              id="frag-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="장면을 요약하는 짧은 문장 (선택)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
            />
          </div>

          <div>
            <label
              htmlFor="frag-content"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2"
            >
              이야기 <span className="font-editorial italic ml-1">Prose *</span>
            </label>
            <textarea
              ref={contentInputRef}
              id="frag-content"
              rows={9}
              value={content}
              aria-invalid={Boolean(fieldErrors.content)}
              aria-describedby={fieldErrors.content ? 'frag-content-error' : undefined}
              onChange={(e) => {
                setContent(e.target.value);
                if (fieldErrors.content) {
                  setFieldErrors((prev) => ({ ...prev, content: undefined }));
                }
              }}
              placeholder="그 순간의 빛, 소리, 대화, 혹은 스쳐간 생각을 천천히 적어 보세요..."
              className={`w-full px-3.5 py-3 rounded-[2px] border bg-[#ECE8DF]/35 dark:bg-[#242424] text-[15px] leading-[1.8] text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none resize-y transition-colors ${
                fieldErrors.content
                  ? 'border-[#A34B3E] dark:border-[#D47A6C]'
                  : 'border-[#E3DFD6] dark:border-[#333333] focus:border-[#242424] dark:focus:border-[#F5F3EE]'
              }`}
            />
            {fieldErrors.content && (
              <p id="frag-content-error" className="mt-1.5 text-xs text-[#A34B3E] dark:text-[#D47A6C]">
                {fieldErrors.content}
              </p>
            )}
          </div>

          {/* Mood Selection */}
          <div>
            <span className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2.5">
              감정의 결 <span className="font-editorial italic ml-1">Mood</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 border-t border-l border-[#E3DFD6] dark:border-[#333333]">
              {(Object.keys(MOOD_META) as MoodType[]).map((moodKey) => {
                const m = MOOD_META[moodKey];
                const active = mood === moodKey;
                return (
                  <button
                    key={moodKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMood(moodKey)}
                    className={`min-h-[44px] px-3.5 py-2 border-r border-b border-[#E3DFD6] dark:border-[#333333] text-left press-feedback transition-colors flex items-center justify-between focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                      active
                        ? 'bg-[#A8B09C]/25 dark:bg-[#A8B09C]/20 text-[#242424] dark:text-[#F5F3EE] font-semibold'
                        : 'bg-[#F5F3EE] dark:bg-[#171717] text-[#57534E] dark:text-[#A5A5A5] hover:bg-[#ECE8DF]/60 dark:hover:bg-[#242424]'
                    }`}
                  >
                    <span className="text-xs whitespace-nowrap">{m.labelKo}</span>
                    <span className="font-editorial italic text-xs opacity-70 whitespace-nowrap">
                      {m.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Archival Metadata & Photo Panel */}
        <div className="lg:col-span-5 space-y-6 min-w-0">
          {/* Image Dropzone / Preview */}
          <div>
            <span className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2">
              사진 첨부 <span className="font-editorial italic ml-1">Photograph</span>
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageFiles(e.target.files)}
            />

            {imageData ? (
              <div className="space-y-2.5">
                <div className="relative overflow-hidden border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF] dark:bg-[#242424]">
                  <img
                    src={imageData}
                    alt="업로드된 미리보기"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[280px] object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] px-3.5 py-2 rounded-[2px] bg-[#242424] text-[#F5F3EE] text-xs font-medium hover:bg-[#A34B3E] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F3EE]"
                    >
                      사진 변경
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageData(undefined)}
                      aria-label="사진 삭제"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[2px] bg-[#242424] text-[#F5F3EE] hover:bg-[#A34B3E] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F3EE]"
                    >
                      <Trash2 className="w-4 h-4 stroke-[1.5]" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  placeholder="사진 캡션 (예: Fig. 07 — 오후의 성수동 골목)"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-xs text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleImageFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`min-h-[176px] border border-dashed flex flex-col items-center justify-center gap-2 p-6 text-center cursor-pointer transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                  isDragging
                    ? 'border-[#A34B3E] bg-[#ECE8DF]/70 dark:border-[#D47A6C] dark:bg-[#242424]'
                    : 'border-[#D5D0C5] dark:border-[#333333] bg-[#ECE8DF]/30 dark:bg-[#242424]/40 hover:border-[#242424] dark:hover:border-[#F5F3EE]'
                }`}
              >
                <ImagePlus className="w-5 h-5 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5]" />
                <p className="text-xs font-medium text-[#242424] dark:text-[#F5F3EE]">
                  사진을 선택하거나 이곳에 끌어다 놓으세요
                </p>
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
                  브라우저 내부 IndexedDB에 보관됩니다
                </p>
              </div>
            )}
          </div>

          {/* Place & Music */}
          <div className="space-y-4 pt-5 border-t border-[#E3DFD6] dark:border-[#333333]">
            <div>
              <label
                htmlFor="frag-place"
                className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
              >
                장소 <span className="font-editorial italic ml-1">Location</span>
              </label>
              <input
                id="frag-place"
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="예: 연희동 작은 책방"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="frag-music-title"
                  className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                >
                  곡명 <span className="font-editorial italic ml-1">Track</span>
                </label>
                <input
                  id="frag-music-title"
                  type="text"
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  placeholder="예: Blue in Green"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
              </div>
              <div>
                <label
                  htmlFor="frag-music-artist"
                  className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                >
                  아티스트 <span className="font-editorial italic ml-1">Artist</span>
                </label>
                <input
                  id="frag-music-artist"
                  type="text"
                  value={musicArtist}
                  onChange={(e) => setMusicArtist(e.target.value)}
                  placeholder="예: Miles Davis"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="frag-tags"
                className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
              >
                키워드 태그 (쉼표로 구분)
              </label>
              <input
                id="frag-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="예: 아침산책, 커피, 겨울빛"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
              />
            </div>

            <div>
              <label
                htmlFor="frag-date"
                className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
              >
                기록 일시 <span className="font-editorial italic ml-1">Timestamp</span>
              </label>
              <input
                id="frag-date"
                type="datetime-local"
                value={createdAtInput}
                onChange={(e) => setCreatedAtInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm font-mono-index text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
              />
            </div>

            <label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#A34B3E] rounded-none"
              />
              <span className="text-xs font-medium text-[#242424] dark:text-[#F5F3EE]">
                홈 매거진 첫 페이지 표지(Cover Story)로 올리기
              </span>
            </label>

            {collections.length > 0 && (
              <div className="pt-3 border-t border-[#E3DFD6] dark:border-[#333333]">
                <span className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-2">
                  컬렉션에 담기 <span className="font-editorial italic ml-1">Collections</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const checked = selectedCollectionIds.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() =>
                          setSelectedCollectionIds((prev) =>
                            prev.includes(col.id)
                              ? prev.filter((id) => id !== col.id)
                              : [...prev, col.id]
                          )
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-[2px] border text-xs inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                          checked
                            ? 'border-[#A34B3E] bg-[#A34B3E] text-[#F5F3EE] dark:border-[#D47A6C] dark:bg-[#D47A6C] dark:text-[#171717] font-medium'
                            : 'border-[#E3DFD6] dark:border-[#333333] text-[#57534E] dark:text-[#A5A5A5] hover:border-[#242424] dark:hover:border-[#F5F3EE]'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[2]" />}
                        <span>{col.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="pt-5 border-t border-[#E3DFD6] dark:border-[#333333]">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full min-h-[48px] px-5 py-3 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-sm font-semibold inline-flex items-center justify-center gap-2 press-feedback transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <Check className="w-4 h-4 stroke-[1.6]" />
              <span>
                {isSaving
                  ? '아카이브에 저장 중...'
                  : editingFragment
                    ? '수정 사항 저장하기'
                    : '아카이브에 보관하기'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
