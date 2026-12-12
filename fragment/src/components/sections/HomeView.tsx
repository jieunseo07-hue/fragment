import React, { useMemo } from 'react';
import {
  ArrowRight,
  Camera,
  Disc3,
  Feather,
  MapPin,
  PenLine,
  Quote,
  User,
} from 'lucide-react';
import {
  CuratorProfile,
  FragmentItem,
  FragmentType,
  NavSection,
} from '../../types/fragment';
import { formatEditorialDate, formatKoreanDate } from '../../utils/format';
import { EditorialImage } from '../common/EditorialImage';
import { MasonryFragmentTile } from '../home/MasonryFragmentTile';

interface HomeViewProps {
  fragments: FragmentItem[];
  profile: CuratorProfile;
  onOpenFragment: (fragment: FragmentItem) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onNavigate: (section: NavSection) => void;
  onStartCreateWithType: (type: FragmentType) => void;
}

const QUICK_CAPTURE_OPTIONS: {
  type: FragmentType;
  labelKo: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { type: 'photo', labelKo: '사진', labelEn: 'Photo', icon: Camera },
  { type: 'thought', labelKo: '문장', labelEn: 'Quote', icon: Quote },
  { type: 'music', labelKo: '음악', labelEn: 'Music', icon: Disc3 },
  { type: 'place', labelKo: '장소', labelEn: 'Place', icon: MapPin },
  { type: 'emotion', labelKo: '감정', labelEn: 'Mood', icon: Feather },
];

export const HomeView: React.FC<HomeViewProps> = ({
  fragments,
  profile,
  onOpenFragment,
  onToggleFavorite,
  onNavigate,
  onStartCreateWithType,
}) => {
  const now = new Date();
  const todayIso = now.toISOString();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const monthlyStats = useMemo(() => {
    const thisMonthItems = fragments.filter((f) => {
      const d = new Date(f.createdAt);
      return (
        !Number.isNaN(d.getTime()) &&
        d.getFullYear() === currentYear &&
        d.getMonth() === currentMonth
      );
    });

    const uniqueDays = new Set(
      thisMonthItems.map((f) => formatEditorialDate(f.createdAt)).filter(Boolean)
    );

    const previewItems = (thisMonthItems.length > 0 ? thisMonthItems : fragments).slice(0, 5);

    return {
      count: thisMonthItems.length,
      activeDays: uniqueDays.size,
      previewItems,
    };
  }, [fragments, currentYear, currentMonth]);

  const recentFragments = useMemo(() => fragments.slice(0, 9), [fragments]);

  return (
    <div className="space-y-14 md:space-y-16">
      {/* Editorial Header */}
      <header className="border-b border-[#E3DFD6] dark:border-[#333333] pb-9 md:pb-11">
        {/* Top Meta Bar: Wordmark, Today's Date, Minimal Profile Icon */}
        <div className="flex items-center justify-between gap-4 pb-7 border-b border-[#E3DFD6]/80 dark:border-[#333333]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE]">
              FRAGMENT
            </span>
            <span className="text-[#D5D0C5] dark:text-[#333333]" aria-hidden="true">
              /
            </span>
            <time
              dateTime={todayIso.slice(0, 10)}
              className="font-mono-index text-[11px] sm:text-xs text-[#6E6A63] dark:text-[#A5A5A5] truncate"
            >
              {formatEditorialDate(todayIso)} · {formatKoreanDate(todayIso)}
            </time>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="마이페이지 및 프로필로 이동"
            title={`${profile.name} · 마이페이지`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-end gap-2.5 text-[#57534E] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE] transition-colors shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <span className="hidden sm:inline text-xs font-medium">{profile.name}</span>
            <span className="w-8 h-8 border border-[#D5D0C5] dark:border-[#333333] bg-[#ECE8DF]/50 dark:bg-[#242424] flex items-center justify-center overflow-hidden">
              {profile.avatarData ? (
                <img
                  src={profile.avatarData}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 stroke-[1.5]" />
              )}
            </span>
          </button>
        </div>

        {/* Oversized Editorial Headline & Korean Subtitle */}
        <div className="pt-8 md:pt-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[68px] font-medium leading-[1.02] tracking-tight text-[#242424] dark:text-[#F5F3EE] text-balance">
              Life, in fragments.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#57534E] dark:text-[#A5A5A5]">
              오늘의 작은 순간을 기록해 보세요.
            </p>
          </div>

          <p className="font-mono-index text-[11px] uppercase tracking-widest text-[#8A857B] dark:text-[#A5A5A5] lg:text-right shrink-0">
            {profile.archiveTitle}
          </p>
        </div>
      </header>

      {/* Quick Capture */}
      <section aria-label="빠른 기록" className="border-b border-[#E3DFD6] dark:border-[#333333] pb-10">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-xs font-medium tracking-wide text-[#57534E] dark:text-[#A5A5A5]">
            빠른 기록
          </h2>
          <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
            Quick Capture
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-l border-[#E3DFD6] dark:border-[#333333]">
          {QUICK_CAPTURE_OPTIONS.map((option, idx) => {
            const Icon = option.icon;
            const isLastOddMobile = idx === QUICK_CAPTURE_OPTIONS.length - 1;
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => onStartCreateWithType(option.type)}
                className={`group min-h-[64px] px-4 py-3.5 border-r border-b border-[#E3DFD6] dark:border-[#333333] bg-[#F5F3EE] dark:bg-[#171717] hover:bg-[#ECE8DF] dark:hover:bg-[#242424] text-left press-feedback transition-colors flex flex-col justify-between gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                  isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <Icon className="w-4 h-4 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] group-hover:text-[#A34B3E] dark:group-hover:text-[#D47A6C] transition-colors" />
                  <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5]">
                    {option.labelEn}
                  </span>
                </div>
                <span className="text-sm font-medium text-[#242424] dark:text-[#F5F3EE]">
                  {option.labelKo}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Empty State or Content */}
      {fragments.length === 0 ? (
        <section
          aria-label="빈 아카이브 안내"
          className="py-20 sm:py-28 px-6 border border-dashed border-[#D5D0C5] dark:border-[#333333] text-center"
        >
          <p className="font-editorial italic text-3xl sm:text-4xl text-[#242424] dark:text-[#F5F3EE]">
            An uncollected day.
          </p>
          <p className="mt-4 text-sm text-[#57534E] dark:text-[#A5A5A5] max-w-md mx-auto leading-relaxed">
            아직 수집된 기억의 조각이 없습니다. 오늘 마주친 빛이나 짧은 문장, 귀에 맴도는 음악을 첫 번째 기록으로 남겨 보세요.
          </p>
          <button
            type="button"
            onClick={() => onStartCreateWithType('photo')}
            className="mt-8 min-h-[46px] px-6 py-2.5 rounded-[2px] bg-[#242424] hover:bg-[#A34B3E] dark:bg-[#F5F3EE] dark:hover:bg-[#A8B09C] text-[#F5F3EE] dark:text-[#171717] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <PenLine className="w-3.5 h-3.5 stroke-[1.6]" />
            <span>첫 번째 조각 기록하기</span>
          </button>
        </section>
      ) : (
        <>
          {/* Monthly Overview */}
          <section
            aria-label="이번 달 아카이브 요약"
            className="border-b border-[#E3DFD6] dark:border-[#333333] pb-12"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
              {/* Left: Real Monthly Metrics */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                    Monthly Overview · {currentYear}.{String(currentMonth + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-baseline gap-4">
                  <span className="font-editorial text-6xl sm:text-7xl font-medium leading-none tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                    {String(monthlyStats.count).padStart(2, '0')}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-[#242424] dark:text-[#F5F3EE]">
                      {currentMonth + 1}월에 수집한 조각
                    </p>
                    <p className="text-xs text-[#6E6A63] dark:text-[#A5A5A5] tabular-nums">
                      기록한 날 {monthlyStats.activeDays}일 · 전체 아카이브 {fragments.length}건
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('recap')}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#A34B3E] dark:text-[#D47A6C] hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                >
                  <span>월간 회고 리포트 보기</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>

              {/* Right: Minimal Visual Contact-Sheet Preview of Recent Memories */}
              <div className="lg:col-span-7 min-w-0">
                <div className="flex items-baseline justify-between mb-3">
                  <span className="text-xs font-medium text-[#57534E] dark:text-[#A5A5A5]">
                    최근 기억 미리보기
                  </span>
                  <span className="font-mono-index text-[10.5px] text-[#7A756D] dark:text-[#A5A5A5]">
                    CONTACT SHEET
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 sm:gap-3">
                  {monthlyStats.previewItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenFragment(item)}
                      aria-label={`${item.title} 열어보기`}
                      className="group text-left min-w-0 press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-[#ECE8DF] dark:bg-[#242424] border border-[#E3DFD6] dark:border-[#333333]">
                        {item.imageData ? (
                          <EditorialImage
                            src={item.imageData}
                            alt={item.title}
                            className="w-full h-full transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="w-full h-full p-1.5 sm:p-2 flex flex-col justify-between bg-[#ECE8DF] dark:bg-[#242424]">
                            <span className="font-mono-index text-[9px] text-[#7A756D] dark:text-[#A5A5A5] truncate">
                              {item.issueNumber}
                            </span>
                            <p className="font-editorial italic text-[11px] sm:text-xs leading-tight text-[#242424] dark:text-[#F5F3EE] line-clamp-3">
                              {item.title}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="mt-1.5 block font-mono-index text-[10px] text-[#7A756D] dark:text-[#A5A5A5] truncate">
                        {formatEditorialDate(item.createdAt).slice(5)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Recent Fragments: Editorial Masonry Grid */}
          <section aria-label="최근 수집된 조각">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
                  Recent Fragments
                </p>
                <h2 className="mt-0.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE]">
                  최근 수집된 조각들
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('archive')}
                className="min-h-[44px] px-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#A34B3E] dark:text-[#D47A6C] hover:underline whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <span>전체 아카이브</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>

            {/* True Editorial Masonry Columns */}
            <div className="columns-1 sm:columns-2 md:columns-1 lg:columns-2 xl:columns-3 gap-8 lg:gap-10">
              {recentFragments.map((frag) => (
                <MasonryFragmentTile
                  key={frag.id}
                  fragment={frag}
                  onOpen={onOpenFragment}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
