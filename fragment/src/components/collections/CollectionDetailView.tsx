import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Plus, Trash2, X } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentCollection, FragmentItem } from '../../types/fragment';
import { formatEditorialDate } from '../../utils/format';
import { EditorialImage } from '../common/EditorialImage';

interface CollectionDetailViewProps {
  collection: FragmentCollection;
  fragments: FragmentItem[];
  onBack: () => void;
  onOpenFragment: (fragment: FragmentItem) => void;
  onOpenPicker: (collection: FragmentCollection) => void;
  onEditCollection: (collection: FragmentCollection) => void;
  onRemoveFragment: (collectionId: string, fragmentId: string) => void;
  onDeleteCollection: (collectionId: string) => Promise<void>;
}

export const CollectionDetailView: React.FC<CollectionDetailViewProps> = ({
  collection,
  fragments,
  onBack,
  onOpenFragment,
  onOpenPicker,
  onEditCollection,
  onRemoveFragment,
  onDeleteCollection,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const memberFragments = useMemo(() => {
    const map = new Map(fragments.map((f) => [f.id, f]));
    return collection.fragmentIds
      .map((id) => map.get(id))
      .filter((f): f is FragmentItem => Boolean(f));
  }, [collection.fragmentIds, fragments]);

  const coverImg = useMemo(() => {
    if (collection.coverImageData) return collection.coverImageData;
    return memberFragments.find((f) => f.imageData)?.imageData;
  }, [collection.coverImageData, memberFragments]);

  return (
    <div className="space-y-10">
      {/* Back Breadcrumb */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] pr-3 inline-flex items-center gap-2 text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
        >
          <ArrowLeft className="w-4 h-4 stroke-[1.5]" />
          <span>컬렉션 서가로 돌아가기</span>
        </button>
      </div>

      {/* Album Editorial Hero Spread */}
      <section className="border-b border-[#E3DFD6] dark:border-[#333333] pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
          {coverImg && (
            <div className="md:col-span-4 lg:col-span-3">
              <div className="aspect-[3/4] overflow-hidden border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF] dark:bg-[#242424]">
                <EditorialImage
                  src={coverImg}
                  alt={collection.title}
                  fallbackTitle={collection.title}
                  className="w-full h-full"
                />
              </div>
            </div>
          )}

          <div
            className={
              coverImg ? 'md:col-span-8 lg:col-span-9 space-y-4 min-w-0' : 'md:col-span-12 space-y-4 min-w-0'
            }
          >
            <p className="font-mono-index text-[11px] uppercase tracking-widest text-[#A34B3E] dark:text-[#D47A6C]">
              COLLECTION EDITION · {String(memberFragments.length).padStart(2, '0')} FRAGMENTS
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.08] text-[#242424] dark:text-[#F5F3EE] text-balance break-words">
              {collection.title}
            </h2>
            {collection.description && (
              <p className="text-sm sm:text-base text-[#57534E] dark:text-[#A5A5A5] max-w-2xl leading-relaxed">
                {collection.description}
              </p>
            )}

            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenPicker(collection)}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>조각 추가 · 관리</span>
                </button>

                <button
                  type="button"
                  onClick={() => onEditCollection(collection)}
                  className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] hover:border-[#242424] dark:hover:border-[#F5F3EE] inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <Edit3 className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>이름 · 표지 수정</span>
                </button>
              </div>

              <div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[44px] px-3 py-2 text-xs font-medium text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                  >
                    <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>컬렉션 삭제</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 animate-page-enter">
                    <span className="text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
                      원본 조각은 유지됩니다. 삭제할까요?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs press-feedback"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCollection(collection.id)}
                      className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] bg-[#A34B3E] text-[#F5F3EE] text-xs font-medium press-feedback"
                    >
                      삭제 확인
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Member Fragments */}
      {memberFragments.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-[#D5D0C5] dark:border-[#333333] px-6">
          <p className="font-editorial italic text-2xl text-[#6E6A63] dark:text-[#A5A5A5]">
            This edition has no fragments yet.
          </p>
          <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#A5A5A5]">
            아카이브에 보관된 조각들을 선택해 이 컬렉션에 담아 보세요.
          </p>
          <button
            type="button"
            onClick={() => onOpenPicker(collection)}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <Plus className="w-3.5 h-3.5 stroke-[1.6]" />
            <span>기존 조각 추가하기</span>
          </button>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 md:columns-1 lg:columns-2 xl:columns-3 gap-8 lg:gap-10">
          {memberFragments.map((frag) => (
            <article
              key={frag.id}
              className="break-inside-avoid mb-12 group pb-5 border-b border-[#E3DFD6] dark:border-[#333333]"
            >
              <div
                onClick={() => onOpenFragment(frag)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenFragment(frag);
                  }
                }}
                role="button"
                tabIndex={0}
                className="cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                {frag.imageData ? (
                  <div className="overflow-hidden bg-[#ECE8DF] dark:bg-[#242424]">
                    <EditorialImage
                      src={frag.imageData}
                      alt={frag.title}
                      issueNumber={frag.issueNumber}
                      fallbackTitle={frag.title}
                      className="w-full h-auto block transition-transform duration-700 ease-out group-hover:scale-[1.015]"
                    />
                  </div>
                ) : (
                  <div className="py-6 border-t-2 border-[#242424] dark:border-[#E3DFD6]">
                    <blockquote className="font-editorial italic text-2xl leading-snug text-[#242424] dark:text-[#F5F3EE]">
                      “{frag.content.slice(0, 110)}
                      {frag.content.length > 110 ? '…' : ''}”
                    </blockquote>
                  </div>
                )}

                <p className="mt-3 font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
                  {frag.issueNumber} · {FRAGMENT_TYPE_META[frag.type].labelKo} ·{' '}
                  {formatEditorialDate(frag.createdAt)}
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors text-balance">
                  {frag.title}
                </h3>
                {frag.subtitle && (
                  <p className="mt-1 text-xs text-[#57534E] dark:text-[#A5A5A5] line-clamp-2">
                    {frag.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => onRemoveFragment(collection.id, frag.id)}
                  className="min-h-[44px] px-3 text-[11px] text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#A34B3E] dark:hover:text-[#D47A6C] inline-flex items-center gap-1 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <X className="w-3 h-3 stroke-[1.5]" />
                  <span>컬렉션에서 제외</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
