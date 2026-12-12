import React, { useMemo, useRef, useState } from 'react';
import { Calendar, LayoutGrid, List, PenLine, Search, X } from 'lucide-react';
import { FragmentCollection, FragmentItem, FragmentType } from '../../types/fragment';
import { formatMonthLabel } from '../../utils/format';
import { ArchiveCalendarView } from '../archive/ArchiveCalendarView';
import { ArchiveMasonryGallery } from '../archive/ArchiveMasonryGallery';
import { CollectionDetailView } from '../collections/CollectionDetailView';
import { CollectionFormModal } from '../collections/CollectionFormModal';
import { CollectionGallery } from '../collections/CollectionGallery';
import { FragmentPickerModal } from '../collections/FragmentPickerModal';
import { FragmentCard } from '../common/FragmentCard';

interface ArchiveViewProps {
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  onOpenFragment: (fragment: FragmentItem) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onCreateNew?: () => void;
  onSaveCollection: (payload: {
    id?: string;
    title: string;
    description?: string;
    coverImageData?: string;
  }) => Promise<void>;
  onDeleteCollection: (collectionId: string) => Promise<void>;
  onReorderCollection: (collectionId: string, direction: 'prev' | 'next') => Promise<void>;
  onUpdateCollectionFragments: (collectionId: string, fragmentIds: string[]) => Promise<void>;
  onRemoveFragmentFromCollection: (collectionId: string, fragmentId: string) => Promise<void>;
}

type ArchiveTab = 'fragments' | 'collections';
type ArchiveFilter = 'all' | FragmentType | 'favorites';
type ArchiveSort = 'newest' | 'oldest' | 'edited';
type ArchiveViewMode = 'gallery' | 'list' | 'calendar';

const FILTER_OPTIONS: { id: ArchiveFilter; labelKo: string }[] = [
  { id: 'all', labelKo: '전체' },
  { id: 'photo', labelKo: '사진' },
  { id: 'thought', labelKo: '문장' },
  { id: 'music', labelKo: '음악' },
  { id: 'place', labelKo: '장소' },
  { id: 'emotion', labelKo: '감정' },
  { id: 'favorites', labelKo: '즐겨찾기' },
];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  fragments,
  collections,
  onOpenFragment,
  onToggleFavorite,
  onCreateNew,
  onSaveCollection,
  onDeleteCollection,
  onReorderCollection,
  onUpdateCollectionFragments,
  onRemoveFragmentFromCollection,
}) => {
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('fragments');
  const [selectedFilter, setSelectedFilter] = useState<ArchiveFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<ArchiveSort>('newest');
  const [viewMode, setViewMode] = useState<ArchiveViewMode>('gallery');

  // Collection UI states
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<FragmentCollection | null>(null);
  const [suggestedTitle, setSuggestedTitle] = useState('');
  const [pickerCollectionId, setPickerCollectionId] = useState<string | null>(null);
  const collectionShelfScrollRef = useRef<number>(0);

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === activeCollectionId) || null,
    [collections, activeCollectionId]
  );

  const pickerCollection = useMemo(
    () => collections.find((c) => c.id === pickerCollectionId) || null,
    [collections, pickerCollectionId]
  );

  const filteredFragments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = fragments.filter((item) => {
      if (selectedFilter === 'favorites') {
        if (!item.isFavorite) return false;
      } else if (selectedFilter !== 'all') {
        if (item.type !== selectedFilter) return false;
      }

      if (!q) return true;

      const haystack = [
        item.title,
        item.subtitle || '',
        item.content,
        item.placeName || '',
        item.musicTitle || '',
        item.musicArtist || '',
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'edited') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [fragments, selectedFilter, searchQuery, sortOrder]);

  const monthGroups = useMemo(() => {
    if (sortOrder === 'edited') {
      return [
        {
          key: 'edited-order',
          labelKo: '최근 수정된 순서',
          labelEn: 'Recently Edited',
          items: filteredFragments,
        },
      ];
    }

    const groups: {
      key: string;
      labelKo: string;
      labelEn: string;
      items: FragmentItem[];
    }[] = [];

    const englishMonths = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];

    filteredFragments.forEach((frag) => {
      const d = new Date(frag.createdAt);
      const valid = !Number.isNaN(d.getTime());
      const key = valid
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        : 'undated';
      const labelKo = valid ? formatMonthLabel(frag.createdAt) : '날짜 미상';
      const labelEn = valid ? `${englishMonths[d.getMonth()]} ${d.getFullYear()}` : 'Archive';

      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.key === key) {
        lastGroup.items.push(frag);
      } else {
        groups.push({ key, labelKo, labelEn, items: [frag] });
      }
    });

    return groups;
  }, [filteredFragments, sortOrder]);

  const getFilterCount = (filterId: ArchiveFilter): number => {
    if (filterId === 'all') return fragments.length;
    if (filterId === 'favorites') return fragments.filter((f) => f.isFavorite).length;
    return fragments.filter((f) => f.type === filterId).length;
  };

  const resetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
    setSortOrder('newest');
  };

  const hasActiveFilterOrSearch =
    selectedFilter !== 'all' || searchQuery.trim().length > 0;

  const openCreateCollectionModal = (suggestion = '') => {
    setEditingCollection(null);
    setSuggestedTitle(suggestion);
    setFormOpen(true);
  };

  const openEditCollectionModal = (collection: FragmentCollection) => {
    setEditingCollection(collection);
    setSuggestedTitle('');
    setFormOpen(true);
  };

  return (
    <div className="space-y-10">
      {/* Editorial Archive Header */}
      <header className="border-b border-[#E3DFD6] dark:border-[#333333] pb-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-5xl sm:text-6xl font-medium leading-[1.03] tracking-tight text-[#242424] dark:text-[#F5F3EE]">
              Your Archive.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#57534E] dark:text-[#A5A5A5]">
              수집한 모든 시간과 취향의 기록
            </p>
          </div>

          <div className="text-left sm:text-right space-y-0.5 shrink-0">
            <p className="font-mono-index text-xs text-[#242424] dark:text-[#F5F3EE] tabular-nums">
              총 {String(fragments.length).padStart(2, '0')}개의 조각 ·{' '}
              {String(collections.length).padStart(2, '0')}개의 컬렉션
            </p>
            {archiveTab === 'fragments' && hasActiveFilterOrSearch && (
              <p className="font-mono-index text-[11px] text-[#A34B3E] dark:text-[#D47A6C] tabular-nums">
                현재 {String(filteredFragments.length).padStart(2, '0')}건 표시 중
              </p>
            )}
          </div>
        </div>

        {/* Top-Level Archive Section Switcher: 모든 조각 / 컬렉션 서가 */}
        <div className="mt-7 flex items-center gap-6 border-t border-[#E3DFD6]/80 dark:border-[#333333] pt-2">
          <button
            type="button"
            onClick={() => {
              setArchiveTab('fragments');
              setActiveCollectionId(null);
            }}
            className={`min-h-[44px] py-2 border-b-2 text-xs sm:text-sm transition-colors inline-flex items-center gap-2 ${
              archiveTab === 'fragments'
                ? 'border-[#242424] dark:border-[#F5F3EE] text-[#242424] dark:text-[#F5F3EE] font-semibold'
                : 'border-transparent text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
            }`}
          >
            <span>모든 조각</span>
            <span className="font-editorial italic text-xs opacity-70">Fragments</span>
          </button>

          <button
            type="button"
            onClick={() => setArchiveTab('collections')}
            className={`min-h-[44px] py-2 border-b-2 text-xs sm:text-sm transition-colors inline-flex items-center gap-2 ${
              archiveTab === 'collections'
                ? 'border-[#242424] dark:border-[#F5F3EE] text-[#242424] dark:text-[#F5F3EE] font-semibold'
                : 'border-transparent text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
            }`}
          >
            <span>컬렉션 서가</span>
            <span className="font-editorial italic text-xs opacity-70">Collections</span>
            <span className="font-mono-index text-[11px] text-[#A34B3E] dark:text-[#D47A6C] tabular-nums">
              {collections.length}
            </span>
          </button>
        </div>
      </header>

      {archiveTab === 'collections' ? (
        activeCollection ? (
          <div key={activeCollection.id} className="animate-page-enter">
            <CollectionDetailView
              collection={activeCollection}
              fragments={fragments}
              onBack={() => {
                setActiveCollectionId(null);
                const savedY = collectionShelfScrollRef.current;
                requestAnimationFrame(() => {
                  window.scrollTo({ top: savedY, behavior: 'auto' });
                });
              }}
              onOpenFragment={onOpenFragment}
              onOpenPicker={(col) => setPickerCollectionId(col.id)}
              onEditCollection={openEditCollectionModal}
              onRemoveFragment={onRemoveFragmentFromCollection}
              onDeleteCollection={async (colId) => {
                await onDeleteCollection(colId);
                setActiveCollectionId(null);
              }}
            />
          </div>
        ) : (
          <div className="animate-page-enter">
            <CollectionGallery
              collections={collections}
              fragments={fragments}
              onOpenCollection={(col) => {
                collectionShelfScrollRef.current = window.scrollY;
                setActiveCollectionId(col.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onCreateCollection={openCreateCollectionModal}
              onEditCollection={openEditCollectionModal}
              onReorderCollection={onReorderCollection}
            />
          </div>
        )
      ) : (
        <>
          {/* Search, Sort & View Modes */}
          <section aria-label="아카이브 검색 및 보기 설정" className="space-y-6">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="제목, 내용, 태그, 아티스트, 곡명, 장소로 검색..."
                  className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="검색어 지우기"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]"
                  >
                    <X className="w-4 h-4 stroke-[1.5]" />
                  </button>
                )}
              </div>

              {/* Sort & 3 View Modes */}
              <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                <label htmlFor="archive-sort-select" className="sr-only">
                  정렬 기준
                </label>
                <select
                  id="archive-sort-select"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as ArchiveSort)}
                  className="min-h-[44px] px-3 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#F5F3EE] dark:bg-[#171717] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424]"
                >
                  <option value="newest">최신순</option>
                  <option value="oldest">오래된순</option>
                  <option value="edited">최근 수정순</option>
                </select>

                <div
                  role="group"
                  aria-label="보기 방식 선택"
                  className="flex items-center border border-[#E3DFD6] dark:border-[#333333] rounded-[2px] bg-[#F5F3EE] dark:bg-[#171717]"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    aria-label="에디토리얼 갤러리 보기"
                    aria-pressed={viewMode === 'gallery'}
                    title="에디토리얼 갤러리"
                    className={`min-h-[44px] px-3 flex items-center gap-1.5 text-xs press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                      viewMode === 'gallery'
                        ? 'bg-[#242424] text-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#171717]'
                        : 'text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span className="hidden sm:inline">갤러리</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="연대기 리스트 보기"
                    aria-pressed={viewMode === 'list'}
                    title="연대기 리스트"
                    className={`min-h-[44px] px-3 flex items-center gap-1.5 text-xs press-feedback transition-colors border-l border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                      viewMode === 'list'
                        ? 'bg-[#242424] text-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#171717]'
                        : 'text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span className="hidden sm:inline">리스트</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('calendar')}
                    aria-label="월간 캘린더 보기"
                    aria-pressed={viewMode === 'calendar'}
                    title="월간 캘린더"
                    className={`min-h-[44px] px-3 flex items-center gap-1.5 text-xs press-feedback transition-colors border-l border-[#E3DFD6] dark:border-[#333333] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                      viewMode === 'calendar'
                        ? 'bg-[#242424] text-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#171717]'
                        : 'text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span className="hidden sm:inline">캘린더</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Underline Filter Bar: 전체, 사진, 문장, 음악, 장소, 감정, 즐겨찾기 */}
            <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto border-b border-[#E3DFD6] dark:border-[#333333]">
              {FILTER_OPTIONS.map((opt) => {
                const isActive = selectedFilter === opt.id;
                const count = getFilterCount(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedFilter(opt.id)}
                    className={`min-h-[44px] py-2 border-b-2 text-xs press-feedback transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] ${
                      isActive
                        ? 'border-[#A34B3E] dark:border-[#D47A6C] text-[#242424] dark:text-[#F5F3EE] font-semibold'
                        : 'border-transparent text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    <span>{opt.labelKo}</span>
                    <span className="font-mono-index text-[10.5px] opacity-65 tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Main Content Area / Empty States */}
          {fragments.length === 0 ? (
            <div className="py-24 text-center border border-dashed border-[#D5D0C5] dark:border-[#333333] px-6">
              <p className="font-editorial italic text-2xl sm:text-3xl text-[#242424] dark:text-[#F5F3EE]">
                Your archive is waiting.
              </p>
              <p className="mt-3 text-sm text-[#57534E] dark:text-[#A5A5A5] max-w-md mx-auto leading-relaxed">
                아직 보관된 조각이 없습니다. 일상의 사진, 문장, 음악, 장소와 감정을 하나씩 수집해 보세요.
              </p>
              {onCreateNew && (
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="mt-7 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <PenLine className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>첫 번째 조각 남기기</span>
                </button>
              )}
            </div>
          ) : filteredFragments.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-[#D5D0C5] dark:border-[#333333] px-6">
              <p className="font-editorial italic text-2xl text-[#6E6A63] dark:text-[#A5A5A5]">
                No matching fragments found.
              </p>
              <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#A5A5A5]">
                선택한 필터나 검색어와 일치하는 기록이 없습니다.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 min-h-[44px] px-4 py-2 rounded-[2px] border border-[#242424] dark:border-[#F5F3EE] text-xs font-medium hover:bg-[#242424] hover:text-[#F5F3EE] dark:hover:bg-[#F5F3EE] dark:hover:text-[#171717] transition-colors"
              >
                필터 및 검색 초기화
              </button>
            </div>
          ) : viewMode === 'calendar' ? (
            <ArchiveCalendarView fragments={filteredFragments} onOpen={onOpenFragment} />
          ) : viewMode === 'gallery' ? (
            <div className="space-y-14">
              {monthGroups.map((group) => (
                <section key={group.key} aria-label={group.labelKo}>
                  <div className="flex items-baseline justify-between gap-4 pb-3 mb-7 border-b border-[#E3DFD6] dark:border-[#333333]">
                    <div className="flex items-baseline gap-3">
                      <h2 className="text-sm font-semibold text-[#242424] dark:text-[#F5F3EE]">
                        {group.labelKo}
                      </h2>
                      <span className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                        {group.labelEn}
                      </span>
                    </div>
                    <span className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5] tabular-nums">
                      {String(group.items.length).padStart(2, '0')}
                    </span>
                  </div>

                  <ArchiveMasonryGallery
                    fragments={group.items}
                    onOpen={onOpenFragment}
                    onToggleFavorite={onToggleFavorite}
                  />
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-12">
              {monthGroups.map((group) => (
                <section key={group.key} aria-label={group.labelKo}>
                  <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#242424] dark:border-[#E3DFD6]">
                    <div className="flex items-baseline gap-3">
                      <h2 className="text-sm font-semibold text-[#242424] dark:text-[#F5F3EE]">
                        {group.labelKo}
                      </h2>
                      <span className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                        {group.labelEn}
                      </span>
                    </div>
                    <span className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5] tabular-nums">
                      {String(group.items.length).padStart(2, '0')} ENTRIES
                    </span>
                  </div>

                  <div>
                    {group.items.map((frag) => (
                      <FragmentCard
                        key={frag.id}
                        fragment={frag}
                        variant="compact"
                        onOpen={onOpenFragment}
                        onToggleFavorite={onToggleFavorite}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Collection Modals */}
      <CollectionFormModal
        isOpen={formOpen}
        editingCollection={editingCollection}
        initialSuggestedTitle={suggestedTitle}
        fragments={fragments}
        onClose={() => setFormOpen(false)}
        onSubmit={onSaveCollection}
      />

      <FragmentPickerModal
        isOpen={Boolean(pickerCollection)}
        collection={pickerCollection}
        fragments={fragments}
        onClose={() => setPickerCollectionId(null)}
        onSaveSelection={onUpdateCollectionFragments}
      />
    </div>
  );
};
