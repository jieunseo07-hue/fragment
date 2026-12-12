import React from 'react';
import { ArrowLeft, ArrowRight, Edit3, Plus } from 'lucide-react';
import {
  COLLECTION_NAME_SUGGESTIONS,
  FragmentCollection,
  FragmentItem,
} from '../../types/fragment';
import { EditorialImage } from '../common/EditorialImage';

interface CollectionGalleryProps {
  collections: FragmentCollection[];
  fragments: FragmentItem[];
  onOpenCollection: (collection: FragmentCollection) => void;
  onCreateCollection: (suggestedTitle?: string) => void;
  onEditCollection: (collection: FragmentCollection) => void;
  onReorderCollection: (collectionId: string, direction: 'prev' | 'next') => void;
}

export const CollectionGallery: React.FC<CollectionGalleryProps> = ({
  collections,
  fragments,
  onOpenCollection,
  onCreateCollection,
  onEditCollection,
  onReorderCollection,
}) => {
  const fragmentMap = new Map(fragments.map((f) => [f.id, f]));

  const resolveCoverImage = (col: FragmentCollection): string | undefined => {
    if (col.coverImageData) return col.coverImageData;
    for (const fid of col.fragmentIds) {
      const frag = fragmentMap.get(fid);
      if (frag?.imageData) return frag.imageData;
    }
    return undefined;
  };

  return (
    <div className="space-y-10">
      {/* Bookshelf Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3DFD6] dark:border-[#333333]">
        <div>
          <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
            Personal Editorial Albums
          </p>
          <h2 className="mt-0.5 text-xl sm:text-2xl font-semibold text-[#242424] dark:text-[#F5F3EE]">
            개인 에디션 서가
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onCreateCollection()}
          className="min-h-[44px] px-4 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 press-feedback transition-colors self-start sm:self-end shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
        >
          <Plus className="w-4 h-4 stroke-[1.6]" />
          <span>새 컬렉션 만들기</span>
        </button>
      </div>

      {/* Empty Bookshelf State with Optional Inspiration Suggestions */}
      {collections.length === 0 ? (
        <div className="py-16 sm:py-20 px-6 border border-dashed border-[#D5D0C5] dark:border-[#333333] text-center">
          <p className="font-editorial italic text-3xl text-[#242424] dark:text-[#F5F3EE]">
            An open shelf.
          </p>
          <p className="mt-3 text-sm text-[#57534E] dark:text-[#A5A5A5] max-w-md mx-auto leading-relaxed">
            흩어져 있는 기억의 조각들을 하나의 주제나 계절로 엮어 독립 사진집처럼 보관해 보세요.
          </p>

          <div className="mt-8">
            <p className="font-mono-index text-[10.5px] uppercase tracking-widest text-[#7A756D] dark:text-[#A5A5A5] mb-3">
              SUGGESTED EDITIONS — 눌러서 바로 시작하기
            </p>
            <div className="flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
              {COLLECTION_NAME_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onCreateCollection(name)}
                  className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] hover:border-[#A34B3E] hover:text-[#A34B3E] dark:hover:border-[#D47A6C] dark:hover:text-[#D47A6C] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  + {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Independent Magazine Bookshelf Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 lg:gap-x-9 gap-y-12 lg:gap-y-14">
          {collections.map((col, idx) => {
            const coverImg = resolveCoverImage(col);
            const validCount = col.fragmentIds.filter((id) => fragmentMap.has(id)).length;
            const volNumber = `VOL. ${String(idx + 1).padStart(2, '0')}`;

            return (
              <article key={col.id} className="group flex flex-col min-w-0">
                {/* Large Book/Magazine Cover Plate */}
                <button
                  type="button"
                  onClick={() => onOpenCollection(col)}
                  className="relative w-full aspect-[3/4] overflow-hidden bg-[#ECE8DF] dark:bg-[#242424] border border-[#E3DFD6] dark:border-[#333333] text-left press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  {/* Subtle Book Spine Accent Line */}
                  <span
                    aria-hidden="true"
                    className="absolute left-2.5 top-0 bottom-0 w-[1px] bg-[#242424]/15 dark:bg-[#F5F3EE]/15 z-10 pointer-events-none"
                  />

                  {coverImg ? (
                    <EditorialImage
                      src={coverImg}
                      alt={col.title}
                      issueNumber={volNumber}
                      fallbackTitle={col.title}
                      className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="w-full h-full p-7 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[10.5px] font-mono-index text-[#7A756D] dark:text-[#A5A5A5]">
                        <span>{volNumber}</span>
                        <span>EDITION</span>
                      </div>

                      <div className="my-auto py-4">
                        <h3 className="font-editorial italic text-3xl leading-tight text-[#242424] dark:text-[#F5F3EE] break-words">
                          {col.title}
                        </h3>
                        {col.description && (
                          <p className="mt-3 text-xs text-[#57534E] dark:text-[#A5A5A5] line-clamp-3 leading-relaxed">
                            {col.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#D5D0C5] dark:border-[#333333] flex items-center justify-between text-[10.5px] font-mono-index text-[#7A756D] dark:text-[#A5A5A5]">
                        <span>FRAGMENT</span>
                        <span>{String(validCount).padStart(2, '0')} ITEMS</span>
                      </div>
                    </div>
                  )}
                </button>

                {/* Restrained Editorial Colophon Below Cover */}
                <div className="mt-4 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenCollection(col)}
                    className="text-left min-w-0 flex-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                  >
                    <p className="font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
                      {volNumber} · {String(validCount).padStart(2, '0')} FRAGMENTS
                    </p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug text-[#242424] dark:text-[#F5F3EE] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors truncate">
                      {col.title}
                    </h3>
                    {col.description && (
                      <p className="mt-1 text-xs text-[#57534E] dark:text-[#A5A5A5] line-clamp-2 leading-relaxed">
                        {col.description}
                      </p>
                    )}
                  </button>
                </div>

                {/* Subtle Reorder & Edit Controls */}
                <div className="mt-3 pt-2 border-t border-[#E3DFD6] dark:border-[#333333] flex items-center justify-between text-xs text-[#7A756D] dark:text-[#A5A5A5]">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorderCollection(col.id, 'prev')}
                      aria-label={`${col.title} 순서 앞으로`}
                      title="순서 앞으로"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-[#242424] dark:hover:text-[#F5F3EE] disabled:opacity-30 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === collections.length - 1}
                      onClick={() => onReorderCollection(col.id, 'next')}
                      aria-label={`${col.title} 순서 뒤로`}
                      title="순서 뒤로"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-[#242424] dark:hover:text-[#F5F3EE] disabled:opacity-30 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                    >
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditCollection(col)}
                    className="min-h-[44px] px-3 inline-flex items-center gap-1.5 hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                  >
                    <Edit3 className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>편집</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
