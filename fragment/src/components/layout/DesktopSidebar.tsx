import React from 'react';
import { BookOpen, Compass, Home, PlusSquare, User } from 'lucide-react';
import { CuratorProfile, NAV_ITEMS, NavSection } from '../../types/fragment';

interface DesktopSidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  totalCount: number;
  favoriteCount: number;
  profile: CuratorProfile;
}

const SECTION_ICONS: Record<NavSection, React.ComponentType<{ className?: string }>> = {
  home: Home,
  archive: Compass,
  create: PlusSquare,
  recap: BookOpen,
  profile: User,
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeSection,
  onNavigate,
  totalCount,
  favoriteCount,
  profile,
}) => {
  return (
    <aside
      aria-label="주 내비게이션"
      className="hidden md:flex md:w-56 lg:w-64 xl:w-72 shrink-0 flex-col justify-between border-r border-[#E3DFD6] dark:border-[#333333] bg-[#F5F3EE] dark:bg-[#171717] sticky top-0 h-screen px-5 lg:px-7 py-9 lg:py-10"
    >
      <div>
        {/* Editorial Masthead */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-left group press-feedback focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C]"
        >
          <span className="block font-editorial text-[30px] lg:text-[34px] leading-none font-semibold tracking-tight text-[#242424] dark:text-[#F5F3EE]">
            FRAGMENT
          </span>
          <span className="mt-2 block font-editorial italic text-sm text-[#6E6A63] dark:text-[#A5A5A5]">
            Collect the little things.
          </span>
        </button>

        <div className="my-8 border-t border-[#E3DFD6] dark:border-[#333333]" />

        {/* Swiss Typographic Navigation */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item, idx) => {
            const Icon = SECTION_ICONS[item.id];
            const isActive = activeSection === item.id;
            const indexNum = String(idx + 1).padStart(2, '0');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[46px] flex items-center justify-between py-2.5 border-b border-transparent text-left press-feedback transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A34B3E] dark:focus-visible:ring-[#D47A6C] ${
                  isActive
                    ? 'border-b-[#242424] dark:border-b-[#F5F3EE] text-[#242424] dark:text-[#F5F3EE]'
                    : 'text-[#6E6A63] dark:text-[#A5A5A5] hover:text-[#242424] dark:hover:text-[#F5F3EE]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono-index text-[10px] tracking-wider transition-colors ${
                      isActive
                        ? 'text-[#A34B3E] dark:text-[#D47A6C]'
                        : 'text-[#9A958C] dark:text-[#A5A5A5]'
                    }`}
                  >
                    {indexNum}
                  </span>
                  <Icon
                    className={`w-4 h-4 shrink-0 stroke-[1.5] transition-colors ${
                      isActive
                        ? 'text-[#A34B3E] dark:text-[#D47A6C]'
                        : 'text-[#7A756D] dark:text-[#A5A5A5]'
                    }`}
                  />
                  <span
                    className={`text-sm whitespace-nowrap truncate ${
                      isActive ? 'font-semibold' : 'font-normal'
                    }`}
                  >
                    {item.labelKo}
                  </span>
                </span>
                <span className="font-editorial italic text-xs text-[#8A857B] dark:text-[#A5A5A5] whitespace-nowrap shrink-0">
                  {item.labelEn}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Editorial Colophon */}
      <div className="pt-6 border-t border-[#E3DFD6] dark:border-[#333333] space-y-3">
        <div className="space-y-1">
          <p className="font-mono-index text-[10px] tracking-widest uppercase text-[#8A857B] dark:text-[#A5A5A5] truncate">
            {profile.archiveTitle}
          </p>
          <p className="text-xs font-medium text-[#242424] dark:text-[#F5F3EE] truncate">
            편집 · {profile.name}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#6E6A63] dark:text-[#A5A5A5] tabular-nums">
          <span>조각 {String(totalCount).padStart(2, '0')}</span>
          <span aria-hidden="true">/</span>
          <span>보관 {String(favoriteCount).padStart(2, '0')}</span>
        </div>
      </div>
    </aside>
  );
};
