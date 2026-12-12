import React, { useMemo, useState } from 'react';
import { Disc3, MapPin, RefreshCw } from 'lucide-react';
import {
  FRAGMENT_TYPE_META,
  FragmentItem,
  FragmentType,
  MOOD_META,
  MoodType,
} from '../../types/fragment';
import { formatEditorialDate, formatMonthLabel } from '../../utils/format';

interface RecapViewProps {
  fragments: FragmentItem[];
  onOpenFragment: (fragment: FragmentItem) => void;
}

export const RecapView: React.FC<RecapViewProps> = ({ fragments, onOpenFragment }) => {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [randomSeedIndex, setRandomSeedIndex] = useState<number>(0);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    fragments.forEach((f) => {
      const d = new Date(f.createdAt);
      if (!Number.isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        keys.add(key);
      }
    });
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [fragments]);

  const scopedFragments = useMemo(() => {
    if (selectedMonth === 'all') return fragments;
    return fragments.filter((f) => {
      const d = new Date(f.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return key === selectedMonth;
    });
  }, [fragments, selectedMonth]);

  const stats = useMemo(() => {
    const uniqueDays = new Set(
      scopedFragments.map((f) => formatEditorialDate(f.createdAt)).filter(Boolean)
    );
    const totalChars = scopedFragments.reduce(
      (acc, f) => acc + f.content.replace(/\s+/g, '').length,
      0
    );
    const favCount = scopedFragments.filter((f) => f.isFavorite).length;

    const typeCounts = (Object.keys(FRAGMENT_TYPE_META) as FragmentType[]).map((type) => ({
      type,
      labelKo: FRAGMENT_TYPE_META[type].labelKo,
      labelEn: FRAGMENT_TYPE_META[type].labelEn,
      count: scopedFragments.filter((f) => f.type === type).length,
    }));

    const moodCounts = (Object.keys(MOOD_META) as MoodType[])
      .map((mood) => ({
        mood,
        labelKo: MOOD_META[mood].labelKo,
        labelEn: MOOD_META[mood].labelEn,
        count: scopedFragments.filter((f) => f.mood === mood).length,
      }))
      .sort((a, b) => b.count - a.count);

    const soundtracks = scopedFragments
      .filter((f) => f.musicTitle)
      .map((f) => ({
        fragment: f,
        title: f.musicTitle!,
        artist: f.musicArtist || 'Unknown Artist',
      }));

    const placeMap = new Map<string, FragmentItem[]>();
    scopedFragments.forEach((f) => {
      if (f.placeName) {
        const list = placeMap.get(f.placeName) || [];
        list.push(f);
        placeMap.set(f.placeName, list);
      }
    });
    const places = Array.from(placeMap.entries()).map(([name, items]) => ({
      name,
      count: items.length,
      latest: items[0],
    }));

    return {
      total: scopedFragments.length,
      uniqueDays: uniqueDays.size,
      totalChars,
      favCount,
      typeCounts,
      moodCounts,
      soundtracks,
      places,
    };
  }, [scopedFragments]);

  const featuredMemory = useMemo(() => {
    if (scopedFragments.length === 0) return null;
    return scopedFragments[randomSeedIndex % scopedFragments.length];
  }, [scopedFragments, randomSeedIndex]);

  const handleDrawAnother = () => {
    if (scopedFragments.length <= 1) return;
    setRandomSeedIndex((prev) => (prev + 1) % scopedFragments.length);
  };

  return (
    <div className="space-y-12">
      {/* Header & Period Switch */}
      <header className="border-b border-[#E3DFD6] dark:border-[#333333] pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
            Editorial Retrospective
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE]">
            계절과 감정의 회고
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="recap-month-select" className="sr-only">
            회고 기간 선택
          </label>
          <select
            id="recap-month-select"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setRandomSeedIndex(0);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] bg-[#F5F3EE] dark:bg-[#171717] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] focus:outline-none focus:border-[#242424]"
          >
            <option value="all">전체 아카이브 기간</option>
            {monthOptions.map((ym) => {
              const [year, month] = ym.split('-');
              return (
                <option key={ym} value={ym}>
                  {year}년 {Number(month)}월 에디션
                </option>
              );
            })}
          </select>
        </div>
      </header>

      {scopedFragments.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-[#D5D0C5] dark:border-[#333333] px-6">
          <p className="font-editorial italic text-xl text-[#6E6A63] dark:text-[#A5A5A5]">
            No retrospective data for this period.
          </p>
          <p className="mt-2 text-sm text-[#57534E] dark:text-[#A5A5A5]">
            해당 기간에 수집된 조각이 아직 없습니다.
          </p>
        </div>
      ) : (
        <>
          {/* Swiss 4-Column Hairline Typographic Strip (No boxed cards) */}
          <section
            aria-label="아카이브 요약 지표"
            className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#E3DFD6] dark:border-[#333333] pb-9 gap-y-6"
          >
            <div className="lg:pr-6 lg:border-r lg:border-[#E3DFD6] dark:lg:border-[#333333]">
              <p className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5]">
                Collected · 수집된 조각
              </p>
              <p className="mt-2 font-editorial text-5xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                {String(stats.total).padStart(2, '0')}
              </p>
            </div>
            <div className="lg:px-6 lg:border-r lg:border-[#E3DFD6] dark:lg:border-[#333333]">
              <p className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5]">
                Days · 기록한 날
              </p>
              <p className="mt-2 font-editorial text-5xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                {String(stats.uniqueDays).padStart(2, '0')}
              </p>
            </div>
            <div className="lg:px-6 lg:border-r lg:border-[#E3DFD6] dark:lg:border-[#333333]">
              <p className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5]">
                Characters · 글자 수
              </p>
              <p className="mt-2 font-editorial text-5xl font-medium tabular-nums text-[#242424] dark:text-[#F5F3EE]">
                {stats.totalChars.toLocaleString()}
              </p>
            </div>
            <div className="lg:pl-6">
              <p className="text-[11px] uppercase tracking-wider text-[#7A756D] dark:text-[#A5A5A5]">
                Saved · 즐겨찾기
              </p>
              <p className="mt-2 font-editorial text-5xl font-medium tabular-nums text-[#A34B3E] dark:text-[#D47A6C]">
                {String(stats.favCount).padStart(2, '0')}
              </p>
            </div>
          </section>

          {/* Editorial Pull-Quote / Random Memory Rediscovery */}
          {featuredMemory && (
            <section
              aria-label="다시 꺼내어 보는 문장"
              className="pb-10 border-b border-[#E3DFD6] dark:border-[#333333]"
            >
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <p className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                    Memory Pull-Quote · {formatMonthLabel(featuredMemory.createdAt)}
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-[#242424] dark:text-[#F5F3EE]">
                    우연한 기억 꺼내기
                  </h2>
                </div>
                {scopedFragments.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDrawAnother}
                    className="min-h-[44px] px-4 py-2 rounded-[2px] border border-[#E3DFD6] dark:border-[#333333] text-xs font-medium text-[#242424] dark:text-[#F5F3EE] hover:border-[#242424] dark:hover:border-[#F5F3EE] inline-flex items-center gap-1.5 whitespace-nowrap press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                  >
                    <RefreshCw className="w-3.5 h-3.5 stroke-[1.5]" />
                    다른 조각 뽑기
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenFragment(featuredMemory)}
                className="w-full text-left p-6 sm:p-10 bg-[#ECE8DF]/70 dark:bg-[#242424] border border-[#E3DFD6] dark:border-[#333333] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <p className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
                  {featuredMemory.issueNumber} / {formatEditorialDate(featuredMemory.createdAt)} /{' '}
                  {MOOD_META[featuredMemory.mood].labelKo}
                </p>
                <blockquote className="mt-4 font-editorial text-2xl sm:text-3xl italic leading-relaxed text-[#242424] dark:text-[#F5F3EE] break-words">
                  <span className="text-[#A34B3E] dark:text-[#D47A6C]">“</span>
                  {featuredMemory.content.slice(0, 145)}
                  {featuredMemory.content.length > 145 ? '…' : ''}
                  <span className="text-[#A34B3E] dark:text-[#D47A6C]">”</span>
                </blockquote>
                <p className="mt-5 text-xs font-medium text-[#A34B3E] dark:text-[#D47A6C]">
                  {featuredMemory.title} — 전체 읽기
                </p>
              </button>
            </section>
          )}

          {/* Category & Mood Spectrum Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 border-b border-[#E3DFD6] dark:border-[#333333] pb-12">
            {/* Mood Spectrum */}
            <section aria-label="감정의 스펙트럼">
              <p className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                Emotional Palette
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#242424] dark:text-[#F5F3EE] mb-6">
                감정의 스펙트럼
              </h2>

              <div className="space-y-4">
                {stats.moodCounts.map((item, idx) => {
                  const pct =
                    stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
                  const isTop = idx === 0 && item.count > 0;
                  return (
                    <div key={item.mood} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#242424] dark:text-[#F5F3EE]">
                          {item.labelKo}{' '}
                          <span className="font-editorial italic text-[#7A756D] dark:text-[#A5A5A5] font-normal ml-1">
                            {item.labelEn}
                          </span>
                        </span>
                        <span className="font-mono-index text-[#6E6A63] dark:text-[#A5A5A5] tabular-nums">
                          {item.count}건 ({pct}%)
                        </span>
                      </div>
                      <div className="h-[3px] w-full bg-[#E3DFD6] dark:bg-[#333333] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isTop
                              ? 'bg-[#A34B3E] dark:bg-[#D47A6C]'
                              : 'bg-[#A8B09C] dark:bg-[#A8B09C]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Category Breakdown */}
            <section aria-label="수집 유형 분포">
              <p className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                Fragments by Medium
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#242424] dark:text-[#F5F3EE] mb-6">
                수집 유형별 구성
              </h2>

              <div className="divide-y divide-[#E3DFD6] dark:divide-[#333333] border-t border-b border-[#E3DFD6] dark:border-[#333333]">
                {stats.typeCounts.map((item) => (
                  <div
                    key={item.type}
                    className="py-3.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <span className="font-medium text-[#242424] dark:text-[#F5F3EE]">
                        {item.labelKo}
                      </span>
                      <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5] ml-2">
                        {item.labelEn}
                      </span>
                    </div>
                    <span className="font-mono-index text-xs text-[#57534E] dark:text-[#A5A5A5] tabular-nums">
                      {String(item.count).padStart(2, '0')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Collected Soundtrack & Places Index */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <section aria-label="수집된 사운드트랙">
              <p className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                Collected Soundtracks
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#242424] dark:text-[#F5F3EE] mb-5">
                기억의 사운드트랙
              </h2>

              {stats.soundtracks.length === 0 ? (
                <p className="text-xs text-[#6E6A63] dark:text-[#A5A5A5] py-4">
                  아직 기록된 음악이 없습니다.
                </p>
              ) : (
                <ul className="divide-y divide-[#E3DFD6] dark:divide-[#333333] border-t border-[#E3DFD6] dark:border-[#333333]">
                  {stats.soundtracks.map((track, idx) => (
                    <li key={`${track.fragment.id}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => onOpenFragment(track.fragment)}
                        className="w-full min-h-[54px] py-3 flex items-center justify-between gap-3 text-left hover:bg-[#ECE8DF]/50 dark:hover:bg-[#242424] px-2 -mx-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Disc3 className="w-4 h-4 stroke-[1.5] text-[#A34B3E] dark:text-[#D47A6C] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
                              {track.title}
                            </p>
                            <p className="text-xs text-[#6E6A63] dark:text-[#A5A5A5] truncate">
                              {track.artist}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5] shrink-0">
                          {track.fragment.issueNumber}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="머물렀던 장소 인덱스">
              <p className="font-editorial italic text-sm text-[#7A756D] dark:text-[#A5A5A5]">
                Places Archive
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#242424] dark:text-[#F5F3EE] mb-5">
                머물렀던 장소 인덱스
              </h2>

              {stats.places.length === 0 ? (
                <p className="text-xs text-[#6E6A63] dark:text-[#A5A5A5] py-4">
                  아직 기록된 장소가 없습니다.
                </p>
              ) : (
                <ul className="divide-y divide-[#E3DFD6] dark:divide-[#333333] border-t border-[#E3DFD6] dark:border-[#333333]">
                  {stats.places.map((place) => (
                    <li key={place.name}>
                      <button
                        type="button"
                        onClick={() => onOpenFragment(place.latest)}
                        className="w-full min-h-[54px] py-3 flex items-center justify-between gap-3 text-left hover:bg-[#ECE8DF]/50 dark:hover:bg-[#242424] px-2 -mx-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MapPin className="w-4 h-4 stroke-[1.5] text-[#7A756D] dark:text-[#A5A5A5] shrink-0" />
                          <span className="text-sm font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
                            {place.name}
                          </span>
                        </div>
                        <span className="font-mono-index text-xs text-[#6E6A63] dark:text-[#A5A5A5] tabular-nums shrink-0">
                          {place.count}회 기록
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};
