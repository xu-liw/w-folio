import React from 'react';
import { AppSettings, ContentBlock } from '../types';
import { GlobeIcon } from '../components/Icons';
import { TabKey } from '../components/SidebarMenu';

interface AboutPageProps {
  appSettings: AppSettings;
  getAssetUrl: (url?: string) => string;
  renderContentBlocks: (blocks: ContentBlock[]) => React.ReactNode;
  onNavigate: (tab: TabKey) => void;
  footer: React.ReactNode;
}

const AboutPage: React.FC<AboutPageProps> = ({
  appSettings,
  getAssetUrl,
  renderContentBlocks,
  onNavigate,
  footer,
}) => {
  return (
    <div key="about" className="animate-fade-in-up flex flex-col min-h-full">
      <div className="relative w-full h-48 md:h-64 lg:h-80 bg-stone-200 overflow-hidden shrink-0">
        <img
          src={getAssetUrl(appSettings.aboutCoverImageUrl || '/images/lg/coming_soon.png')}
          onError={(e) => {
            (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
          }}
          alt="About Cover"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
        <div className="absolute bottom-6 left-6 md:bottom-10 md:left-10 text-white">
          <h2 className="text-3xl md:text-4xl font-bold font-serif mb-2 text-shadow tracking-widest">
            about
          </h2>
          <p className="text-white/80 text-sm md:text-base font-serif tracking-[0.2em]">
            w. folio
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-6 md:p-10 mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-stone-200 pb-4 mb-8 gap-2">
          <span className="text-lg font-bold text-[#000053] tracking-widest">
            LIWEI HSU
          </span>
          <span className="text-sm text-stone-500 font-serif tracking-widest">
            2026/12/22
          </span>
        </div>

        <div className="blog-content mb-10">
          {renderContentBlocks(appSettings.aboutContent || [])}
        </div>

        <div className="pt-8 border-t border-stone-200 text-center">
          <h3 className="text-lg font-bold text-stone-700 mb-6 font-serif">w. folio</h3>

          <div className="flex flex-wrap justify-center gap-4 mb-6">
            <button onClick={() => onNavigate('home')} className="px-5 py-2 rounded-full border border-stone-200 hover:border-[#000053] hover:text-[#000053] text-stone-600 transition-all active:scale-95 font-serif cursor-pointer">home</button>
            <button onClick={() => onNavigate('dining')} className="px-5 py-2 rounded-full border border-stone-200 hover:border-[#000053] hover:text-[#000053] text-stone-600 transition-all active:scale-95 font-serif cursor-pointer">guide</button>
            <button onClick={() => onNavigate('travel')} className="px-5 py-2 rounded-full border border-stone-200 hover:border-[#000053] hover:text-[#000053] text-stone-600 transition-all active:scale-95 font-serif cursor-pointer">places</button>
            <button onClick={() => onNavigate('story')} className="px-5 py-2 rounded-full border border-stone-200 hover:border-[#000053] hover:text-[#000053] text-stone-600 transition-all active:scale-95 font-serif cursor-pointer">journal</button>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {appSettings.socialLinks?.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-3 bg-stone-100 hover:bg-stone-200 rounded-full text-stone-700 font-bold transition-all active:scale-95"
              >
                <GlobeIcon className="w-4 h-4 text-[#000053]" />
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {footer}
    </div>
  );
};

export default AboutPage;
