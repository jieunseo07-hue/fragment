/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { FragmentDetailModal } from './components/common/FragmentDetailModal';
import { DesktopSidebar } from './components/layout/DesktopSidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { MobileHeader } from './components/layout/MobileHeader';
import { ArchiveView } from './components/sections/ArchiveView';
import { CreateView } from './components/sections/CreateView';
import { HomeView } from './components/sections/HomeView';
import { ProfileView } from './components/sections/ProfileView';
import { RecapView } from './components/sections/RecapView';
import { DEFAULT_PROFILE } from './data/seedFragments';
import {
  deleteAllArchiveRecords,
  deleteCollectionById,
  deleteFragmentById,
  generateNextIssueNumber,
  getAllCollections,
  getAllFragments,
  importArchiveBundle,
  initializeArchive,
  resetToSeedArchive,
  saveAllCollections,
  saveCollection,
  saveFragment,
  saveProfile,
  setFragmentCollections,
} from './services/archiveDb';
import {
  ArchiveExportBundle,
  CuratorProfile,
  FragmentCollection,
  FragmentItem,
  FragmentType,
  MoodType,
  NavSection,
} from './types/fragment';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [fragments, setFragments] = useState<FragmentItem[]>([]);
  const [collections, setCollections] = useState<FragmentCollection[]>([]);
  const [profile, setProfile] = useState<CuratorProfile>(DEFAULT_PROFILE);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedFragment, setSelectedFragment] = useState<FragmentItem | null>(null);
  const [editingFragment, setEditingFragment] = useState<FragmentItem | null>(null);
  const [createInitialType, setCreateInitialType] = useState<FragmentType>('photo');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Unsaved changes guard & navigation/scroll preservation
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNavTarget, setPendingNavTarget] = useState<{
    section: NavSection;
    type?: FragmentType;
  } | null>(null);

  const scrollPositionsRef = useRef<Partial<Record<NavSection, number>>>({});
  const returnSectionRef = useRef<NavSection>('home');
  const modalReturnScrollRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  useEffect(() => {
    let active = true;
    initializeArchive()
      .then((data) => {
        if (!active) return;
        setFragments(data.fragments);
        setCollections(data.collections);
        setProfile(data.profile);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        profile.theme === 'dark' || (profile.theme === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();

    if (profile.theme !== 'system' || typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyTheme();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [profile.theme]);

  // Warn browser tab close/refresh when unsaved changes exist
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Lock background scroll & preserve scroll position while FragmentDetailModal is open
  const handleOpenFragment = useCallback((fragment: FragmentItem) => {
    modalReturnScrollRef.current = window.scrollY;
    setSelectedFragment(fragment);
  }, []);

  const handleCloseFragmentModal = useCallback(() => {
    setSelectedFragment(null);
    const savedY = modalReturnScrollRef.current;
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
    });
  }, []);

  const performNavigation = useCallback(
    (section: NavSection, options?: { createType?: FragmentType; restoreScroll?: boolean }) => {
      scrollPositionsRef.current[activeSection] = window.scrollY;

      if (section === 'create' && activeSection !== 'create') {
        returnSectionRef.current = activeSection;
      }

      if (section !== 'create') {
        setEditingFragment(null);
      }

      if (options?.createType) {
        setEditingFragment(null);
        setCreateInitialType(options.createType);
      }

      setHasUnsavedChanges(false);
      setPendingNavTarget(null);
      setActiveSection(section);

      if (options?.restoreScroll) {
        const savedY = scrollPositionsRef.current[section] || 0;
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: 'auto' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeSection]
  );

  const handleNavigate = (section: NavSection) => {
    if (section === activeSection && section !== 'create') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (hasUnsavedChanges && section !== activeSection) {
      setPendingNavTarget({ section });
      return;
    }

    performNavigation(section);
  };

  const handleStartCreateWithType = (type: FragmentType) => {
    if (hasUnsavedChanges && activeSection !== 'create') {
      setPendingNavTarget({ section: 'create', type });
      return;
    }
    performNavigation('create', { createType: type });
  };

  const handleBackFromCreate = () => {
    const target = returnSectionRef.current || 'home';
    performNavigation(target, { restoreScroll: true });
  };

  const handleToggleFavorite = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = fragments.find((f) => f.id === id);
    if (!target) return;

    const updated: FragmentItem = {
      ...target,
      isFavorite: !target.isFavorite,
      updatedAt: new Date().toISOString(),
    };
    await saveFragment(updated);
    const refreshed = await getAllFragments();
    setFragments(refreshed);
    if (selectedFragment?.id === id) {
      setSelectedFragment(updated);
    }
    showToast(updated.isFavorite ? '즐겨찾기에 추가했습니다.' : '즐겨찾기를 해제했습니다.');
  };

  const handleSetFeatured = async (id: string) => {
    const target = fragments.find((f) => f.id === id);
    if (!target) return;
    const updated: FragmentItem = {
      ...target,
      isFavorite: target.isFavorite,
      isFeatured: !target.isFeatured,
      updatedAt: new Date().toISOString(),
    };
    await saveFragment(updated);
    const refreshed = await getAllFragments();
    setFragments(refreshed);
    setSelectedFragment(updated);
    showToast(updated.isFeatured ? '홈 매거진 표지로 지정되었습니다.' : '표지 지정을 해제했습니다.');
  };

  const handleSaveFragment = async (payload: {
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
  }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? fragments.find((f) => f.id === payload.id) : undefined;
    const fragmentId = existing?.id || `frag-${Date.now()}`;

    const item: FragmentItem = {
      id: fragmentId,
      issueNumber: existing?.issueNumber || generateNextIssueNumber(fragments),
      type: payload.type,
      title: payload.title,
      subtitle: payload.subtitle,
      content: payload.content,
      imageData: payload.imageData,
      imageCaption: payload.imageCaption,
      musicTitle: payload.musicTitle,
      musicArtist: payload.musicArtist,
      placeName: payload.placeName,
      mood: payload.mood,
      tags: payload.tags,
      isFavorite: existing?.isFavorite || false,
      isFeatured: payload.isFeatured,
      createdAt: payload.createdAt,
      updatedAt: now,
    };

    await saveFragment(item);
    const updatedCollections = await setFragmentCollections(fragmentId, payload.collectionIds);
    const refreshed = await getAllFragments();

    setFragments(refreshed);
    setCollections(updatedCollections);
    setHasUnsavedChanges(false);
    setEditingFragment(null);

    if (existing) {
      const target = returnSectionRef.current || 'archive';
      setActiveSection(target);
      const savedY = scrollPositionsRef.current[target] || 0;
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    } else {
      setActiveSection('archive');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    showToast(existing ? '기록이 수정되었습니다.' : '새로운 조각이 아카이브에 보관되었습니다.');
  };

  const handleDeleteFragment = async (id: string) => {
    await deleteFragmentById(id);
    const [refreshedFragments, refreshedCollections] = await Promise.all([
      getAllFragments(),
      getAllCollections(),
    ]);
    setFragments(refreshedFragments);
    setCollections(refreshedCollections);
    setSelectedFragment(null);
    const savedY = modalReturnScrollRef.current;
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
    });
    showToast('아카이브에서 삭제되었습니다.');
  };

  const handleEditFromModal = (fragment: FragmentItem) => {
    returnSectionRef.current = activeSection;
    scrollPositionsRef.current[activeSection] = modalReturnScrollRef.current;
    setSelectedFragment(null);
    setEditingFragment(fragment);
    setHasUnsavedChanges(false);
    setActiveSection('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Collection Handlers
  const handleSaveCollection = async (payload: {
    id?: string;
    title: string;
    description?: string;
    coverImageData?: string;
  }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? collections.find((c) => c.id === payload.id) : undefined;
    const nextOrder = existing
      ? existing.order
      : collections.reduce((max, c) => Math.max(max, c.order), -1) + 1;

    const col: FragmentCollection = {
      id: existing?.id || `col-${Date.now()}`,
      title: payload.title,
      description: payload.description,
      coverImageData: payload.coverImageData,
      fragmentIds: existing?.fragmentIds || [],
      order: nextOrder,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await saveCollection(col);
    const refreshed = await getAllCollections();
    setCollections(refreshed);
    showToast(existing ? '컬렉션 정보가 수정되었습니다.' : '새 컬렉션이 만들어졌습니다.');
  };

  const handleDeleteCollection = async (collectionId: string) => {
    await deleteCollectionById(collectionId);
    const refreshed = await getAllCollections();
    setCollections(refreshed);
    showToast('컬렉션이 삭제되었습니다. 원본 조각은 유지됩니다.');
  };

  const handleReorderCollection = async (collectionId: string, direction: 'prev' | 'next') => {
    const idx = collections.findIndex((c) => c.id === collectionId);
    if (idx < 0) return;
    const targetIdx = direction === 'prev' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= collections.length) return;

    const copy = [...collections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);

    const reindexed = copy.map((c, i) => ({
      ...c,
      order: i,
    }));

    setCollections(reindexed);
    await saveAllCollections(reindexed);
  };

  const handleUpdateCollectionFragments = async (collectionId: string, fragmentIds: string[]) => {
    const target = collections.find((c) => c.id === collectionId);
    if (!target) return;

    const updated: FragmentCollection = {
      ...target,
      fragmentIds,
      updatedAt: new Date().toISOString(),
    };
    await saveCollection(updated);
    const refreshed = await getAllCollections();
    setCollections(refreshed);
    showToast('컬렉션에 포함된 조각을 업데이트했습니다.');
  };

  const handleRemoveFragmentFromCollection = async (collectionId: string, fragmentId: string) => {
    const target = collections.find((c) => c.id === collectionId);
    if (!target) return;

    const updated: FragmentCollection = {
      ...target,
      fragmentIds: target.fragmentIds.filter((id) => id !== fragmentId),
      updatedAt: new Date().toISOString(),
    };
    await saveCollection(updated);
    const refreshed = await getAllCollections();
    setCollections(refreshed);
    showToast('컬렉션에서 제외했습니다.');
  };

  const handleToggleFragmentInCollection = async (fragmentId: string, collectionId: string) => {
    const target = collections.find((c) => c.id === collectionId);
    if (!target) return;

    const exists = target.fragmentIds.includes(fragmentId);
    const updated: FragmentCollection = {
      ...target,
      fragmentIds: exists
        ? target.fragmentIds.filter((id) => id !== fragmentId)
        : [...target.fragmentIds, fragmentId],
      updatedAt: new Date().toISOString(),
    };
    await saveCollection(updated);
    const refreshed = await getAllCollections();
    setCollections(refreshed);
    showToast(exists ? `'${target.title}'에서 제외했습니다.` : `'${target.title}'에 담았습니다.`);
  };

  // Profile & Backup Handlers
  const handleSaveProfile = async (next: CuratorProfile) => {
    await saveProfile(next);
    setProfile(next);
  };

  const handleImportBundle = async (bundle: ArchiveExportBundle) => {
    const restored = await importArchiveBundle(bundle);
    setFragments(restored.fragments);
    setCollections(restored.collections);
    setProfile(restored.profile);
  };

  const handleResetSample = async () => {
    const restored = await resetToSeedArchive();
    setFragments(restored.fragments);
    setCollections(restored.collections);
    setProfile(restored.profile);
  };

  const handleDeleteAllRecords = async () => {
    const cleared = await deleteAllArchiveRecords();
    setFragments(cleared.fragments);
    setCollections(cleared.collections);
    setSelectedFragment(null);
    setEditingFragment(null);
  };

  const favoriteCount = fragments.filter((f) => f.isFavorite).length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] overflow-x-clip">
      {/* Desktop Left Editorial Sidebar */}
      <DesktopSidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        totalCount={fragments.length}
        favoriteCount={favoriteCount}
        profile={profile}
      />

      {/* Mobile Compact Top Bar */}
      <MobileHeader activeSection={activeSection} onNavigate={handleNavigate} />

      {/* Main Content Stage */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 xl:px-14 pt-7 pb-24 md:py-12 lg:py-14">
          {isLoading ? (
            <div className="py-24 text-center space-y-2">
              <p className="font-editorial italic text-2xl text-[#7A756D] dark:text-[#A5A5A5]">
                FRAGMENT
              </p>
              <p className="text-xs text-[#7A756D] dark:text-[#A5A5A5]">
                아카이브를 불러오는 중입니다...
              </p>
            </div>
          ) : (
            <div key={activeSection} className="animate-page-enter">
              {activeSection === 'home' && (
                <HomeView
                  fragments={fragments}
                  profile={profile}
                  onOpenFragment={handleOpenFragment}
                  onToggleFavorite={handleToggleFavorite}
                  onNavigate={handleNavigate}
                  onStartCreateWithType={handleStartCreateWithType}
                />
              )}

              {activeSection === 'archive' && (
                <ArchiveView
                  fragments={fragments}
                  collections={collections}
                  onOpenFragment={handleOpenFragment}
                  onToggleFavorite={handleToggleFavorite}
                  onCreateNew={() => handleStartCreateWithType('photo')}
                  onSaveCollection={handleSaveCollection}
                  onDeleteCollection={handleDeleteCollection}
                  onReorderCollection={handleReorderCollection}
                  onUpdateCollectionFragments={handleUpdateCollectionFragments}
                  onRemoveFragmentFromCollection={handleRemoveFragmentFromCollection}
                />
              )}

              {activeSection === 'create' && (
                <CreateView
                  initialType={createInitialType}
                  editingFragment={editingFragment}
                  collections={collections}
                  onSave={handleSaveFragment}
                  onBack={handleBackFromCreate}
                  onDirtyChange={setHasUnsavedChanges}
                />
              )}

              {activeSection === 'recap' && (
                <RecapView fragments={fragments} onOpenFragment={handleOpenFragment} />
              )}

              {activeSection === 'profile' && (
                <ProfileView
                  profile={profile}
                  fragments={fragments}
                  collections={collections}
                  onSaveProfile={handleSaveProfile}
                  onImportBundle={handleImportBundle}
                  onDeleteAllRecords={handleDeleteAllRecords}
                  onResetSample={handleResetSample}
                  onDirtyChange={setHasUnsavedChanges}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation */}
      <MobileBottomNav activeSection={activeSection} onNavigate={handleNavigate} />

      {/* Editorial Detail Reader Modal */}
      <FragmentDetailModal
        fragment={selectedFragment}
        collections={collections}
        onClose={handleCloseFragmentModal}
        onToggleFavorite={(id) => handleToggleFavorite(id)}
        onSetFeatured={handleSetFeatured}
        onToggleInCollection={handleToggleFragmentInCollection}
        onEdit={handleEditFromModal}
        onDelete={handleDeleteFragment}
      />

      {/* Unsaved Changes Navigation Guard Dialog */}
      {pendingNavTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-nav-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#242424]/70 p-4 animate-modal-backdrop-enter"
          onClick={() => setPendingNavTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#F5F3EE] dark:bg-[#171717] text-[#242424] dark:text-[#F5F3EE] border border-[#E3DFD6] dark:border-[#333333] p-6 space-y-5 animate-modal-panel-enter"
          >
            <div>
              <p className="font-editorial italic text-xs text-[#A34B3E] dark:text-[#D47A6C]">
                Unsaved Changes
              </p>
              <h2 id="unsaved-nav-title" className="mt-1 text-base font-semibold">
                저장하지 않은 변경 사항이 있습니다
              </h2>
              <p className="mt-2 text-xs text-[#57534E] dark:text-[#A5A5A5] leading-relaxed">
                현재 작성하거나 수정 중인 내용이 아직 저장되지 않았습니다. 다른 화면으로 이동하면
                입력한 내용이 사라집니다.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E3DFD6] dark:border-[#333333]">
              <button
                type="button"
                onClick={() => setPendingNavTarget(null)}
                className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                계속 작성
              </button>
              <button
                type="button"
                onClick={() =>
                  performNavigation(pendingNavTarget.section, {
                    createType: pendingNavTarget.type,
                  })
                }
                className="min-h-[44px] px-4 py-2 rounded-[2px] bg-[#A34B3E] text-[#F5F3EE] text-xs font-semibold hover:bg-[#8A3D32] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#242424]"
              >
                저장하지 않고 이동
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiet Editorial Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-8 right-4 sm:right-8 z-50 px-4 py-2.5 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#242424] dark:bg-[#F5F3EE] text-[#F5F3EE] dark:text-[#171717] text-xs font-medium inline-flex items-center gap-2 animate-toast-enter"
        >
          <Check className="w-3.5 h-3.5 stroke-[2] shrink-0 text-[#A8B09C] dark:text-[#5C6650]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
