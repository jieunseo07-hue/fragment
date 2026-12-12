import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FRAGMENT_TYPE_META, FragmentItem } from '../../types/fragment';
import { formatEditorialDate, formatTimeShort } from '../../utils/format';

interface ArchiveCalendarViewProps {
  fragments: FragmentItem[];
  onOpen: (fragment: FragmentItem) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const ENGLISH_MONTHS = [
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

export const ArchiveCalendarView: React.FC<ArchiveCalendarViewProps> = ({
  fragments,
  onOpen,
}) => {
  const initialDate = useMemo(() => {
    if (fragments.length > 0) {
      const latest = new Date(fragments[0].createdAt);
      if (!Number.isNaN(latest.getTime())) {
        return new Date(latest.getFullYear(), latest.getMonth(), 1);
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [fragments]);

  const [cursorMonth, setCursorMonth] = useState<Date>(initialDate);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();

  const fragmentsByDay = useMemo(() => {
    const map = new Map<string, FragmentItem[]>();
    fragments.forEach((frag) => {
      const d = new Date(frag.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const list = map.get(key) || [];
      list.push(frag);
      map.set(key, list);
    });
    return map;
  }, [fragments]);

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; dateKey: string | null }[] = [];

    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push({ day: null, dateKey: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;
      cells.push({ day, dateKey });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: null });
    }
    return cells;
  }, [year, month]);

  const monthFragments = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return fragments.filter((f) => {
      const d = new Date(f.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return key.startsWith(prefix);
    });
  }, [fragments, year, month]);

  const displayedList = useMemo(() => {
    if (selectedDayKey) {
      return fragmentsByDay.get(selectedDayKey) || [];
    }
    return monthFragments;
  }, [selectedDayKey, fragmentsByDay, monthFragments]);

  const moveMonth = (delta: number) => {
    setSelectedDayKey(null);
    setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-10">
      {/* Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E3DFD6] dark:border-[#333333]">
        <div>
          <p className="font-editorial italic text-base text-[#7A756D] dark:text-[#A5A5A5]">
            {ENGLISH_MONTHS[month]} {year}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#242424] dark:text-[#F5F3EE] tabular-nums">
            {year}년 {month + 1}월
            <span className="ml-3 text-xs font-normal text-[#6E6A63] dark:text-[#A5A5A5]">
              수집 {monthFragments.length}건
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            aria-label="이전 달"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#E3DFD6] dark:border-[#333333] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setSelectedDayKey(null);
              setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="min-h-[44px] px-3.5 text-xs font-medium border border-[#E3DFD6] dark:border-[#333333] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            이번 달
          </button>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label="다음 달"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#E3DFD6] dark:border-[#333333] hover:border-[#242424] dark:hover:border-[#F5F3EE] press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
          >
            <ChevronRight className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div>
        <div className="grid grid-cols-7 border-b border-[#242424] dark:border-[#E3DFD6] pb-2">
          {WEEKDAYS.map((day, idx) => (
            <div
              key={day}
              className={`text-center text-[11px] font-medium ${
                idx === 0
                  ? 'text-[#A34B3E] dark:text-[#D47A6C]'
                  : 'text-[#6E6A63] dark:text-[#A5A5A5]'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 border-l border-[#E3DFD6] dark:border-[#333333]">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.dateKey) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[72px] sm:min-h-[96px] border-r border-b border-[#E3DFD6] dark:border-[#333333] bg-[#ECE8DF]/20 dark:bg-[#171717]"
                />
              );
            }

            const dayItems = fragmentsByDay.get(cell.dateKey) || [];
            const hasItems = dayItems.length > 0;
            const isSelected = selectedDayKey === cell.dateKey;
            const previewImage = dayItems.find((i) => i.imageData)?.imageData;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() =>
                  setSelectedDayKey((prev) => (prev === cell.dateKey ? null : cell.dateKey))
                }
                className={`relative min-h-[72px] sm:min-h-[104px] p-2 border-r border-b border-[#E3DFD6] dark:border-[#333333] text-left flex flex-col justify-between transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] ${
                  isSelected
                    ? 'bg-[#ECE8DF] dark:bg-[#242424] ring-1 ring-inset ring-[#A34B3E]'
                    : hasItems
                      ? 'bg-[#F5F3EE] dark:bg-[#171717] hover:bg-[#ECE8DF]/60 dark:hover:bg-[#242424]'
                      : 'bg-[#F5F3EE] dark:bg-[#171717]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`font-mono-index text-xs tabular-nums ${
                      hasItems
                        ? 'font-semibold text-[#242424] dark:text-[#F5F3EE]'
                        : 'text-[#8A857B] dark:text-[#A5A5A5]'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {hasItems && (
                    <span className="font-mono-index text-[10px] text-[#A34B3E] dark:text-[#D47A6C] font-medium">
                      {dayItems.length}
                    </span>
                  )}
                </div>

                {hasItems && (
                  <div className="mt-1.5 w-full">
                    {previewImage ? (
                      <div className="w-full h-9 sm:h-12 overflow-hidden bg-[#E3DFD6] dark:bg-[#242424]">
                        <img
                          src={previewImage}
                          alt={dayItems[0].title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <p className="hidden sm:block text-[10.5px] leading-tight text-[#57534E] dark:text-[#A5A5A5] line-clamp-2">
                        {dayItems[0].title}
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day or Month Fragments List */}
      <section aria-label="선택된 날짜의 조각 목록">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h3 className="text-sm font-semibold text-[#242424] dark:text-[#F5F3EE]">
            {selectedDayKey
              ? `${selectedDayKey.replace(/-/g, '.')} 기록`
              : `${year}년 ${month + 1}월의 모든 기록`}
          </h3>
          {selectedDayKey && (
            <button
              type="button"
              onClick={() => setSelectedDayKey(null)}
              className="min-h-[44px] px-2 text-xs text-[#A34B3E] dark:text-[#D47A6C] hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
            >
              월 전체 보기
            </button>
          )}
        </div>

        {displayedList.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#6E6A63] dark:text-[#A5A5A5] border-t border-b border-[#E3DFD6] dark:border-[#333333]">
            이 기간에 기록된 조각이 없습니다.
          </p>
        ) : (
          <div className="border-t border-[#E3DFD6] dark:border-[#333333]">
            {displayedList.map((frag) => (
              <button
                key={frag.id}
                type="button"
                onClick={() => onOpen(frag)}
                className="w-full min-h-[60px] py-4 border-b border-[#E3DFD6] dark:border-[#333333] flex items-center justify-between gap-4 text-left hover:bg-[#ECE8DF]/45 dark:hover:bg-[#242424] px-2 -mx-2 press-feedback transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E]"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono-index text-[11px] text-[#7A756D] dark:text-[#A5A5A5]">
                    {formatEditorialDate(frag.createdAt)} {formatTimeShort(frag.createdAt)} ·{' '}
                    {FRAGMENT_TYPE_META[frag.type].labelKo}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
                    {frag.title}
                  </p>
                </div>
                {frag.imageData && (
                  <img
                    src={frag.imageData}
                    alt={frag.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-cover shrink-0 bg-[#ECE8DF] dark:bg-[#242424]"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
