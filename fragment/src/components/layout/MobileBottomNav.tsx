import React from 'react';
import { BookOpen, Compass, Home, PlusSquare, User } from 'lucide-react';
import { NAV_ITEMS, NavSection } from '../../types/fragment';

interface MobileBottomNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
}

const SECTION_ICONS: Record<NavSection, React.ComponentType<{ className?: string }>> = {
  home: Home,
  archive: Compass,
  create: PlusSquare,
  recap: BookOpen,
  profile: User,
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="모바일 하단 내비게이션"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[56px] bg-[#F5F3EE] dark:bg-[#171717] border-t border-[#E3DFD6] dark:border-[#333333]"
    >
      <div className="grid grid-cols-5 h-full max-w-lg mx-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = SECTION_ICONS[item.id];
          const isActive = activeSection === item.id;
          const mobileLabel = item.id === 'profile' ? '마이' : item.labelKo;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 press-feedback transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C] ${
                isActive
                  ? 'text-[#A34B3E] dark:text-[#D47A6C]'
                  : 'text-[#7A756D] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-4 right-4 h-[2px] bg-[#A34B3E] dark:bg-[#D47A6C]"
                />
              )}
              <Icon className="w-[18px] h-[18px] stroke-[1.6]" />
              <span
                className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-normal'
                }`}
              >
                {mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
