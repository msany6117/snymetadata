import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Globe,
  Sparkles,
} from 'lucide-react';

export type WorkspaceTab = 'metadata' | 'studio' | 'techbg' | 'hazeglow' | 'settings';
export type PublicRouteTab = 'home' | 'about' | WorkspaceTab;

interface HomePageProps {
  onNavigate: (tab: PublicRouteTab) => void;
  assetCount: number;
}

export default function HomePage({ onNavigate, assetCount }: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-[100dvh] bg-[#f8fafc] text-slate-900 font-sans flex flex-col overflow-x-hidden">
      {/* Top Navigation Bar — Three-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#f8fafc]/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="w-full px-4 sm:px-6 lg:px-12 xl:px-16 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#top"
            aria-label="SNYMETADATA Home"
            className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-sm"
          >
            <img
              src="/assets/aistudio/LOGO_MAIN_8eaf34b9.png"
              alt="SNYMETADATA"
              className="h-8 sm:h-10 lg:h-11 w-auto object-contain"
            />
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('metadata')}
              className="min-h-[40px] sm:min-h-0 px-3.5 sm:px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all duration-200 hover:-translate-y-0.5 shadow-xs cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {assetCount > 0 ? `Resume Studio (${assetCount})` : 'Open Studio'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Minimal Hero Split */}
        <section className="w-full px-4 sm:px-6 lg:px-12 xl:px-16 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-16 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2"
            >
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span>Adobe Stock</span>
                  <span aria-hidden="true">·</span>
                  <span>Shutterstock</span>
                  <span aria-hidden="true">·</span>
                  <span>Freepik</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-slate-950 leading-[1.08] text-balance max-w-2xl"
                  style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.75rem)' }}
                >
                  All Your Stock Asset Tools In One Studio.
                </h1>

                <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Generate SEO titles, tags, and CSVs, batch-package numbered PSD or EPS pairs with
                  JPG previews, and render procedural backgrounds in one studio.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('metadata')}
                  className="w-full sm:w-auto min-h-[46px] sm:min-h-0 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <span>Open Metadata Generator</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="w-full sm:w-auto min-h-[46px] sm:min-h-0 px-5 py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 hover:border-slate-300 text-sm font-semibold rounded-xl transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0"
                >
                  About
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="group w-full h-full min-h-[210px] sm:min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-[#eceef2] transition-all duration-300 hover:border-slate-300 hover:shadow-md">
                {!heroImgFailed ? (
                  <img
                    src="/assets/aistudio/3D_UI_elements_illustration_aaa9ca43_2K-Picsart-AiImageEnhancer_0adc622b.jpg"
                    alt="SNYMETADATA 3D stock studio illustration with SEO tags, CSV export, PSD and EPS artwork"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-center block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
                  />
                ) : (
                  <div className="w-full h-full min-h-[210px] sm:min-h-[320px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200">
                    <Sparkles className="w-10 h-10 text-indigo-600 mb-3" />
                    <p className="text-sm font-bold text-slate-800">SNYMETADATA Workspace</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Quiet Minimal Footer — Theme-Harmonized */}
      <footer className="border-t border-slate-200 bg-[#f8fafc] pb-safe">
        <div className="w-full px-4 sm:px-6 lg:px-12 xl:px-16 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <img
              src="/assets/aistudio/LOGO_SQUIRE_e4988ca5.png"
              alt=""
              aria-hidden="true"
              className="w-4 h-4 object-contain shrink-0"
            />
            <span className="font-bold text-slate-900">SNYMETADATA</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Developed By SNY247™</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://sny247.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 sm:h-8 px-3 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Globe className="w-3 h-3 text-indigo-600" />
              <span>Website</span>
            </a>

            <a
              href="https://wa.me/8801618985090"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 sm:h-8 px-3 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="WhatsApp: 01618985090"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true">
                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.79 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.81-4.19-4.96-4.38-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.14.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
              </svg>
              <span>WhatsApp</span>
            </a>

            <a
              href="https://www.youtube.com/channel/UCV6frnsNl3RMtXbCTU57Z2A?sub_confirmation=1"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 sm:h-8 px-3 bg-slate-900 hover:bg-indigo-600 text-white rounded-lg text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Subscribe to SNY247™ on YouTube"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span>Subscribe on YouTube</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
