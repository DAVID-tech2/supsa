import React from 'react';
import { Megaphone } from 'lucide-react';
import type { Announcement } from '../../lib/types';

interface AnnouncementTickerProps {
  announcements: Announcement[];
}

export const AnnouncementTicker: React.FC<AnnouncementTickerProps> = ({
  announcements,
}) => {
  if (!announcements || announcements.length === 0) {
    return null;
  }

  const items = announcements.map((a) => ({
    id: a.id,
    text: `${a.title}: ${a.content}`,
  }));

  return (
    <div
      role="region"
      aria-label="Official SUPSA Announcements"
      className="bg-[#081933] text-white border-b border-[#132F57] overflow-hidden"
    >
      <div className="flex items-center">
        <div className="shrink-0 bg-[#C81E2B] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 z-10">
          <Megaphone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Notice</span>
        </div>
        <div className="flex-1 overflow-hidden py-1.5">
          <div className="supsa-ticker-track gap-12 px-4 text-xs font-medium text-[#E0F2FE]">
            {[...items, ...items].map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="whitespace-nowrap flex items-center gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00AEEF]" />
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

