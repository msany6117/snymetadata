import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Globe,
  Sparkles,
  WhatsappLogo,
  YoutubeLogo,
} from './Icons';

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
              alt="SNYMETADATA Studio logo"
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
              <WhatsappLogo className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href="https://www.youtube.com/channel/UCV6frnsNl3RMtXbCTU57Z2A?sub_confirmation=1"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 sm:h-8 px-3 bg-slate-900 hover:bg-indigo-600 text-white rounded-lg text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Subscribe to SNY247™ on YouTube"
            >
              <YoutubeLogo className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
              <span>Subscribe on YouTube</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
