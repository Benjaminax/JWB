import React from "react";
import { ArrowLeft, Home, Search, HelpCircle } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface NotFoundPageProps {
  onNavigate: (page: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="min-h-screen bg-[color:var(--background)] flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center py-24">
        
        {/* Large 404 display */}
        <div className="relative mb-8 select-none">
          <h1 
            className="text-[12rem] md:text-[16rem] font-black leading-none text-[#f5f5f5] tracking-tighter"
            style={{ fontFamily: "var(--font-display)" }}
          >
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-white/80 backdrop-blur-md px-6 py-4 rounded-2xl shadow-xl border border-[#eeeeee]">
              <span className="text-xl md:text-2xl font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>
                Page not found
              </span>
            </div>
          </div>
        </div>

        <p className="text-[#616161] max-w-md text-lg mb-10 leading-relaxed">
          The page you're looking for doesn't exist or has been moved. 
          Let's get you back on track.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl mb-16">
          <button 
            onClick={() => onNavigate("landing")}
            className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-[#eeeeee] rounded-xl hover:border-black hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">
              <Home size={18} />
            </div>
            <span className="font-semibold text-[#111111]">Back to Home</span>
          </button>
          
          <button 
            onClick={() => onNavigate("docs")}
            className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-[#eeeeee] rounded-xl hover:border-black hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">
              <Search size={18} />
            </div>
            <span className="font-semibold text-[#111111]">Documentation</span>
          </button>

          <button 
            onClick={() => onNavigate("help-center")}
            className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-[#eeeeee] rounded-xl hover:border-black hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">
              <HelpCircle size={18} />
            </div>
            <span className="font-semibold text-[#111111]">Help Center</span>
          </button>
        </div>

        <button 
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              onNavigate("landing");
            }
          }}
          className="flex items-center gap-2 text-sm font-medium text-[#757575] hover:text-black transition-colors"
        >
          <ArrowLeft size={16} />
          Return to previous page
        </button>

      </div>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
