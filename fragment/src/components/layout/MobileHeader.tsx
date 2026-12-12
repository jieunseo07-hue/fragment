import React from 'react';
import { PenLine } from 'lucide-react';
import { NAV_ITEMS, NavSection } from '../../types/fragment';

interface MobileHeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ activeSection, onNavigate }) => {
  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection);

  return (
    <header className="md:hidden sticky top-0 z-30 h-12 px-4 flex items-center justify-between bg-[#F5F3EE] dark:bg-[#171717] border-b border-[#E3DFD6] dark:border-[#333333]">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="font-editorial text-[21px] font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE] whitespace-nowrap shrink-0 min-h-[44px] flex items-center press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C]"
      >
        FRAGMENT
      </button>

      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xs font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
          {currentNav?.labelKo}
        </span>
        <span className="font-editorial italic text-xs text-[#7A756D] dark:text-[#A5A5A5] whitespace-nowrap shrink-0">
          {currentNav?.labelEn}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('create')}
        aria-label="새 조각 기록하기"
        className="min-h-[44px] min-w-[44px] flex items-center justify-end text-[#A34B3E] dark:text-[#D47A6C] press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C]"
      >
        <PenLine className="w-[18px] h-[18px] stroke-[1.6]" />
      </button>
    </header>
  );
};
