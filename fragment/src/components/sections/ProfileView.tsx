import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  compressImageFile,
  estimateArchiveStorageBytes,
} from '../../services/archiveDb';
import {
  ArchiveExportBundle,
  CuratorProfile,
  FragmentCollection,
  FragmentItem,
  ThemePreference,
} from '../../types/fragment';
import { formatEditorialDate } from '../../utils/format';

interface ProfileViewProps {
  profile: CuratorProfile;
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  onSaveProfile: (next: CuratorProfile) => Promise<void>;
  onImportBundle: (bundle: ArchiveExportBundle) => Promise<void>;
  onDeleteAllRecords: () => Promise<void>;
  onResetSample: () => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  fragments,
  collections,
  onSaveProfile,
  onImportBundle,
  onDeleteAllRecords,
  onResetSample,
  onDirtyChange,
}) => {
  const [name, setName] = useState(profile.name);
  const [archiveTitle, setArchiveTitle] = useState(profile.archiveTitle);
  const [bio, setBio] = useState(profile.bio);
  const [motto, setMotto] = useState(profile.motto);
  const [avatarData, setAvatarData] = useState(profile.avatarData);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Explicit Delete All confirmation states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);
  const [confirmSampleReset, setConfirmSampleReset] = useState(false);

  // Storage estimate state
  const [storageInfo, setStorageInfo] = useState<{
    archiveBytes: number;
    quotaUsageBytes?: number;
    quotaTotalBytes?: number;
  }>({ archiveBytes: 0 });

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(profile.name);
    setArchiveTitle(profile.archiveTitle);
    setBio(profile.bio);
    setMotto(profile.motto);
    setAvatarData(profile.avatarData);
  }, [profile]);

  const isProfileDirty = useMemo(
    () =>
      name !== profile.name ||
      archiveTitle !== profile.archiveTitle ||
      bio !== profile.bio ||
      motto !== profile.motto,
    [name, archiveTitle, bio, motto, profile]
  );

  useEffect(() => {
    onDirtyChange?.(isProfileDirty);
  }, [isProfileDirty, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  useEffect(() => {
    let active = true;
    estimateArchiveStorageBytes(fragments, collections, profile).then((res) => {
      if (active) setStorageInfo(res);
    });
    return () => {
      active = false;
    };
  }, [fragments, collections, profile]);

  const archiveStats = useMemo(() => {
    const favoriteCount = fragments.filter((f) => f.isFavorite).length;
    const photoCount = fragments.filter((f) => Boolean(f.imageData)).length;
    const totalChars = fragments.reduce(
      (acc, f) => acc + f.content.replace(/\s+/g, '').length,
      0
    );
    const activeDays = new Set(
      fragments.map((f) => formatEditorialDate(f.createdAt)).filter(Boolean)
    ).size;

    return {
      totalFragments: fragments.length,
      totalCollections: collections.length,
      favoriteCount,
      photoCount,
      totalChars,
      activeDays,
    };
  }, [fragments, collections]);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setProfileError('표시 이름을 입력해 주세요.');
      return;
    }
    setProfileError(null);
    await onSaveProfile({
      ...profile,
      name: name.trim(),
      archiveTitle: archiveTitle.trim() || 'PERSONAL ARCHIVE',
      bio: bio.trim(),
      motto: motto.trim() || 'Collect the little things.',
      avatarData,
      updatedAt: new Date().toISOString(),
    });
    showNotice('개인 프로필이 저장되었습니다.');
  };

  const handleThemeSwitch = async (theme: ThemePreference) => {
    await onSaveProfile({
      ...profile,
      theme,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('이미지 파일만 업로드할 수 있습니다.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, 480);
      setAvatarData(compressed);
      await onSaveProfile({
        ...profile,
        avatarData: compressed,
        updatedAt: new Date().toISOString(),
      });
      showNotice('프로필 사진이 저장되었습니다.');
    } catch {
      showNotice('이미지를 처리하는 중 오류가 발생했습니다.');
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarData(undefined);
    await onSaveProfile({
      ...profile,
      avatarData: undefined,
      updatedAt: new Date().toISOString(),
    });
    showNotice('프로필 사진이 제거되었습니다.');
  };

  const handleExportJson = () => {
    const bundle: ArchiveExportBundle = {
      version: 2,
      exportedAt: new Date().toISOString(),
      profile,
      fragments,
      collections,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fragment-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(
      `조각 ${fragments.length}개와 컬렉션 ${collections.length}개가 포함된 백업을 내보냈습니다.`
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ArchiveExportBundle;
      if (!parsed || !Array.isArray(parsed.fragments)) {
        throw new Error('INVALID_BUNDLE');
      }
      await onImportBundle(parsed);
      const colCount = Array.isArray(parsed.collections) ? parsed.collections.length : 0;
      showNotice(
        `조각 ${parsed.fragments.length}개, 컬렉션 ${colCount}개를 성공적으로 복원했습니다.`
      );
    } catch {
      showNotice('올바른 FRAGMENT 백업 JSON 파일이 아닙니다.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleConfirmDeleteAll = async () => {
    if (!deleteAcknowledged) return;
    await onDeleteAllRecords();
    setShowDeleteConfirm(false);
    setDeleteAcknowledged(false);
    showNotice('현재 기기의 모든 아카이브 기록이 삭제되었습니다.');
  };

  const themeOptions: {
    id: ThemePreference;
    labelKo: string;
    labelEn: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'light',
      labelKo: '라이트 모드',
      labelEn: 'Light',
      desc: '따뜻한 아이보리 종이 질감 (#F5F3EE)',
      icon: Sun,
    },
    {
      id: 'dark',
      labelKo: '다크 모드',
      labelEn: 'Dark',
      desc: '차분한 밤의 데스크 (#171717)',
      icon: Moon,
    },
    {
      id: 'system',
      labelKo: '시스템 설정',
      labelEn: 'System',
      desc: '기기 및 OS 화면 설정을 따름',
      icon: Monitor,
    },
  ];

  return (
    <div className="space-y-14">
      {/* Header */}
      <header className="border-b border-[#E3DFD6] dark:border-[#333333] pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
            Curator Desk & Preferences
          </p>
          <h1 className="mt-1 font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#242424] dark:text-[#F5F3EE] text-balance">
            Profile & Settings.
          </h1>
          <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#A5A5A5]">
            개인 프로필, 화면 테마 및 로컬 데이터 관리
          </p>
        </div>

        {isProfileDirty && (
          <span className="font-mono-index text-[11px] text-[#A34B3E] dark:text-[#D47A6C] shrink-0">
            저장되지 않은 변경사항 있음
          </span>
        )}
      </header>

      {statusMsg && (
        <div
          role="status"
          className="px-4 py-3 border border-[#A8B09C] bg-[#A8B09C]/15 text-xs font-medium text-[#242424] dark:text-[#F5F3EE] flex items-center gap-2 animate-page-enter"
        >
          <Check className="w-4 h-4 stroke-[1.6] shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* 1. Personal Profile & Total Archive Statistics (Desktop 2-Column Editorial Spread) */}
      <section
        aria-label="개인 프로필 및 아카이브 통계"
        className="border-b border-[#E3DFD6] dark:border-[#333333] pb-12"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Profile Identity & Form */}
          <div className="lg:col-span-7 space-y-8 min-w-0">
            <div className="flex items-center gap-5">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="프로필 사진 업로드"
                className="w-20 h-20 overflow-hidden border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF] dark:bg-[#242424] flex items-center justify-center shrink-0 hover:opacity-85 press-feedback transition-opacity focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                {avatarData ? (
                  <img
                    src={avatarData}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-7 h-7 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5]" />
                )}
              </button>

              <div className="min-w-0">
                <p className="text-lg font-semibold text-[#242424] dark:text-[#F5F3EE] truncate">
                  {profile.name}
                </p>
                <p className="font-editorial italic text-sm text-[#6E6A63] dark:text-[#A5A5A5] truncate">
                  {profile.motto}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center text-[#A34B3E] dark:text-[#D47A6C] hover:underline font-medium focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                  >
                    {avatarData ? '프로필 사진 변경' : '프로필 사진 업로드'}
                  </button>
                  {avatarData && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="min-h-[44px] inline-flex items-center text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                    >
                      사진 삭제
                    </button>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleProfileSave} noValidate className="space-y-5">
              {profileError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 border border-[#A34B3E] bg-[#A34B3E]/10 text-xs text-[#A34B3E] dark:text-[#D47A6C]"
                >
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="curator-name"
                    className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                  >
                    표시 이름 <span className="font-editorial italic ml-1">Display Name *</span>
                  </label>
                  <input
                    id="curator-name"
                    type="text"
                    value={name}
                    aria-invalid={Boolean(profileError)}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (profileError) setProfileError(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="archive-title"
                    className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                  >
                    아카이브 타이틀 <span className="font-editorial italic ml-1">Edition</span>
                  </label>
                  <input
                    id="archive-title"
                    type="text"
                    value={archiveTitle}
                    onChange={(e) => setArchiveTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm font-mono-index text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="curator-bio"
                  className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                >
                  개인 소개 <span className="font-editorial italic ml-1">Introduction</span>
                </label>
                <textarea
                  id="curator-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="나만의 아카이브를 설명하는 짧은 문장을 적어 보세요."
                  className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm leading-relaxed text-[#242424] dark:text-[#F5F3EE] placeholder:text-[#8A857B] dark:placeholder:text-[#A5A5A5]/60 focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
              </div>

              <div>
                <label
                  htmlFor="curator-motto"
                  className="block text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] mb-1.5"
                >
                  개인 모토 <span className="font-editorial italic ml-1">Motto</span>
                </label>
                <input
                  id="curator-motto"
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/35 dark:bg-[#242424] text-sm font-editorial italic text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424] dark:focus:border-[#F5F3EE]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <Check className="w-4 h-4 stroke-[1.6]" />
                  프로필 저장하기
                </button>
                {isProfileDirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setName(profile.name);
                      setArchiveTitle(profile.archiveTitle);
                      setBio(profile.bio);
                      setMotto(profile.motto);
                      setProfileError(null);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#57534E] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] press-feedback transition-colors"
                  >
                    변경 취소
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right: Total Archive Statistics */}
          <div className="lg:col-span-5 min-w-0">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#242424] dark:text-[#F5F3EE]">
                전체 아카이브 통계
              </h2>
              <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
                Archive Statistics
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 border-t border-l border-[#E3DFD6] dark:border-[#333333]">
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">총 조각</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                  {String(archiveStats.totalFragments).padStart(2, '0')}
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">컬렉션</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                  {String(archiveStats.totalCollections).padStart(2, '0')}
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">사진 기록</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                  {String(archiveStats.photoCount).padStart(2, '0')}
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">즐겨찾기</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#A34B3E] dark:text-[#D47A6C]">
                  {String(archiveStats.favoriteCount).padStart(2, '0')}
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">기록한 날</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                  {String(archiveStats.activeDays).padStart(2, '0')}
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#E3DFD6] dark:border-[#333333]">
                <p className="text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">작성 글자</p>
                <p className="mt-1.5 font-editorial text-3xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                  {archiveStats.totalChars.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Appearance: Light / Dark / System */}
      <section
        aria-label="화면 테마 설정"
        className="border-b border-[#E3DFD6] dark:border-[#333333] pb-12"
      >
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="text-base font-semibold text-[#242424] dark:text-[#F5F3EE]">
            화면 테마
          </h2>
          <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
            Appearance
          </span>
        </div>
        <p className="text-xs text-[#6E6A63] dark:text-[#A5A5A5] mb-5">
          라이트 모드, 다크 모드 또는 기기의 시스템 화면 설정을 선택할 수 있습니다.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#E3DFD6] dark:border-[#333333]">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const isActive = profile.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleThemeSwitch(opt.id)}
                aria-pressed={isActive}
                className={`min-h-[76px] p-4 border-r border-b border-[#E3DFD6] dark:border-[#333333] text-left flex flex-col justify-between press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                  isActive
                    ? 'bg-[#ECE8DF] dark:bg-[#242424] text-[#242424] dark:text-[#F5F3EE]'
                    : 'bg-[#F5F3EE] dark:bg-[#171717] text-[#57534E] dark:text-[#A5A5A5] hover:bg-[#ECE8DF]/50 dark:hover:bg-[#242424]/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    <Icon
                      className={`w-4 h-4 stroke-[1.5] ${
                        isActive ? 'text-[#A34B3E] dark:text-[#D47A6C]' : ''
                      }`}
                    />
                    {opt.labelKo}
                  </span>
                  <span className="font-editorial italic text-xs opacity-75">{opt.labelEn}</span>
                </div>
                <span className="mt-2 text-[11px] text-[#6E6A63] dark:text-[#A5A5A5]">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Data Management & 4. Privacy (2-Column Editorial Spread on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* 3. Data Management */}
        <section
          aria-label="데이터 관리 및 백업"
          className="lg:col-span-7 space-y-6 min-w-0"
        >
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#242424] dark:text-[#F5F3EE]">
                데이터 백업 및 저장 공간 관리
              </h2>
              <p className="mt-1 text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
                업로드한 사진, 작성한 글, 컬렉션 구성 및 프로필 정보가 모두 포함된 JSON 백업을 생성하거나 복원합니다.
              </p>
            </div>
            <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5] hidden sm:inline shrink-0 ml-4">
              Data Management
            </span>
          </div>

          {/* Approximate Local Storage Usage */}
          <div className="p-5 bg-[#ECE8DF]/50 dark:bg-[#242424] border border-[#E3DFD6] dark:border-[#333333] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <HardDrive className="w-4 h-4 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#242424] dark:text-[#F5F3EE]">
                  로컬 저장 공간 사용량 (추정)
                </p>
                <p className="mt-0.5 text-xs text-[#6E6A63] dark:text-[#A5A5A5] tabular-nums">
                  아카이브 데이터 크기: 약 {formatBytes(storageInfo.archiveBytes)}
                  {storageInfo.quotaUsageBytes !== undefined &&
                    storageInfo.quotaTotalBytes !== undefined && (
                      <>
                        {' '}
                        · 브라우저 전체 할당량 중{' '}
                        {formatBytes(storageInfo.quotaUsageBytes)} 사용
                      </>
                    )}
                </p>
              </div>
            </div>

            <span className="font-mono-index text-xs text-[#A34B3E] dark:text-[#D47A6C] tabular-nums shrink-0">
              {formatBytes(storageInfo.archiveBytes)}
            </span>
          </div>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportJson}
          />

          {/* Backup / Restore / Sample Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[44px] px-4 py-2 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <Download className="w-4 h-4 stroke-[1.5]" />
              전체 아카이브 백업 내보내기 (.json)
            </button>

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] hover:border-[#242424] dark:hover:border-[#F5F3EE] inline-flex items-center gap-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              <Upload className="w-4 h-4 stroke-[1.5]" />
              백업 파일 불러오기
            </button>

            {!confirmSampleReset ? (
              <button
                type="button"
                onClick={() => setConfirmSampleReset(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] text-xs font-medium text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] inline-flex items-center gap-1.5 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
                샘플 에디션 복원
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6E6A63] dark:text-[#A5A5A5]">
                  초기 샘플 6개로 되돌릴까요?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmSampleReset(false)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs press-feedback"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onResetSample();
                    setConfirmSampleReset(false);
                    showNotice('초기 샘플 에디션으로 복원되었습니다.');
                  }}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-[2px] bg-[#242424] dark:bg-[#F5F3EE] text-[#F5F3EE] dark:text-[#171717] text-xs font-medium press-feedback"
                >
                  복원 확인
                </button>
              </div>
            )}
          </div>

          {/* Delete All Records with Explicit Confirmation */}
          <div className="pt-4 border-t border-[#E3DFD6] dark:border-[#333333]">
            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(true);
                  setDeleteAcknowledged(false);
                }}
                className="min-h-[44px] px-2 py-2 text-xs font-medium text-[#A34B3E] dark:text-[#D47A6C] hover:underline inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                모든 기록 삭제하기
              </button>
            ) : (
              <div className="p-5 border border-[#A34B3E] bg-[#A34B3E]/5 dark:bg-[#242424] space-y-4 animate-page-enter">
                <div>
                  <p className="text-sm font-semibold text-[#A34B3E] dark:text-[#D47A6C]">
                    모든 아카이브 기록 영구 삭제
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] dark:text-[#A5A5A5] leading-relaxed">
                    현재 저장된 조각 {fragments.length}개(업로드된 사진 포함)와 컬렉션{' '}
                    {collections.length}개가 이 브라우저에서 완전히 삭제되며 되돌릴 수 없습니다.
                    필요한 기록이 있다면 삭제 전에 JSON 백업 파일을 먼저 내보내세요.
                  </p>
                </div>

                <label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deleteAcknowledged}
                    onChange={(e) => setDeleteAcknowledged(e.target.checked)}
                    className="w-4 h-4 accent-[#A34B3E] rounded-none shrink-0"
                  />
                  <span className="text-xs font-medium text-[#242424] dark:text-[#F5F3EE]">
                    모든 기록과 첨부 이미지가 영구 삭제됨을 확인했습니다.
                  </span>
                </label>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeleteAcknowledged(false);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#D5D0C5] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] press-feedback"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    disabled={!deleteAcknowledged}
                    onClick={handleConfirmDeleteAll}
                    className="min-h-[44px] px-4 py-2 rounded-[2px] bg-[#A34B3E] text-[#F5F3EE] text-xs font-semibold disabled:opacity-40 press-feedback transition-opacity"
                  >
                    모든 기록 영구 삭제
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. Privacy & Local-Only Notice */}
        <section aria-label="개인정보 및 로컬 저장 안내" className="lg:col-span-5 space-y-3 min-w-0">
          <div className="flex items-center gap-2 text-[#242424] dark:text-[#F5F3EE]">
            <ShieldCheck className="w-4 h-4 stroke-[1.5] text-[#5C6650] dark:text-[#A8B09C]" />
            <h2 className="text-sm font-semibold">개인정보 및 로컬 저장 안내</h2>
            <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5] ml-auto">
              Local Privacy
            </span>
          </div>

          <div className="text-xs text-[#57534E] dark:text-[#A5A5A5] leading-[1.85] space-y-3">
            <p>
              FRAGMENT에 작성하신 모든 문장, 업로드한 사진, 컬렉션 및 설정은 외부 서버로 전송되지
              않으며{' '}
              <strong className="font-semibold text-[#242424] dark:text-[#F5F3EE]">
                현재 사용 중인 기기와 브라우저 내부 저장소(IndexedDB)에만 보관
              </strong>
              됩니다.
            </p>
            <p>
              별도의 회원가입, 로그인 또는 클라우드 자동 동기화는 제공되지 않으므로, 다른 기기나
              브라우저에서는 기록이 자동으로 공유되지 않습니다. 브라우저 캐시 및 사이트 데이터를
              삭제하면 기록이 함께 사라질 수 있으니 주기적으로 백업 내보내기 기능을 이용해 안전한
              곳에 보관하시기 바랍니다.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
