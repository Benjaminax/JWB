import { BookOpen, Search } from 'lucide-react';

type KnowledgeTabProps = Record<string, any>;

export function KnowledgeTab(props: KnowledgeTabProps) {
  const { activeDoc, filteredKnowledgeSections, isDark, knowledgeActiveTopic, knowledgeSearch, mobilePanels, setKnowledgeActiveTopic, setKnowledgeSearch, togglePanel } = props;
  return (
      <div className="flex flex-col md:flex-row h-full animate-in fade-in duration-300 overflow-hidden relative">
        {/* Sidebar - Desktop only */}
        <div className={`hidden md:flex w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r flex-col overflow-hidden ${isDark ? 'border-white/10 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
          <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="relative">
              <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
              <input
                id="input-knowledge-search"
                name="knowledgeSearch"
                type="text"
                placeholder="Search docs..."
                value={knowledgeSearch || ''}
                onChange={e => setKnowledgeSearch && setKnowledgeSearch(e.target.value)}
                className={`w-full pl-8 pr-3 py-2 border rounded-lg text-xs focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/20' : 'bg-gray-100 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-4 px-3 no-scrollbar">
            {(filteredKnowledgeSections || []).map((section: any) => (
              <div key={section.group} className="mb-5">
                <p className={`text-[9px] font-black uppercase tracking-[0.2em] px-3 mb-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{section.group}</p>
                <div className="space-y-0.5">
                  {(section.items || []).map((item: any) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setKnowledgeActiveTopic && setKnowledgeActiveTopic(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${knowledgeActiveTopic === item.id
                          ? `${isDark ? 'bg-white/10 text-white font-semibold' : 'bg-gray-200 text-gray-900 font-semibold'}`
                          : `${isDark ? 'text-neutral-400 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`
                        }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {activeDoc ? (
            <div className="max-w-3xl mx-auto p-8">
              {activeDoc.content}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                  <BookOpen size={24} className={isDark ? 'text-neutral-400' : 'text-gray-500'} />
                </div>
                <p className={`text-sm ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Select a topic from the sidebar</p>
              </div>
            </div>
          )}
        </div>

        {/* Mobile floating button */}
        <div className="md:hidden fixed bottom-6 right-6 z-50">
          <button
            type="button"
            onClick={() => togglePanel && togglePanel('knowledge-menu')}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-blue-600 hover:bg-blue-500' : 'bg-blue-600 hover:bg-blue-500'} text-white`}
          >
            <BookOpen size={24} />
          </button>
        </div>

        {/* Mobile menu overlay */}
        {mobilePanels && mobilePanels['knowledge-menu'] && (
          <div className="md:hidden fixed inset-0 z-40">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => togglePanel && togglePanel('knowledge-menu')}
            />
            <div className={`absolute bottom-20 right-6 w-72 rounded-2xl shadow-2xl overflow-hidden ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                <div className="relative">
                  <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
                  <input
                    id="input-knowledge-search-mobile"
                    name="knowledgeSearchMobile"
                    type="text"
                    placeholder="Search docs..."
                    value={knowledgeSearch || ''}
                    onChange={e => setKnowledgeSearch && setKnowledgeSearch(e.target.value)}
                    className={`w-full pl-8 pr-3 py-2 border rounded-lg text-xs focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/20' : 'bg-gray-100 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
                  />
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto custom-scrollbar">
                {(filteredKnowledgeSections || []).map((section: any) => (
                  <div key={section.group} className="mb-4">
                    <p className={`text-[9px] font-black uppercase tracking-[0.2em] px-4 mb-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{section.group}</p>
                    <div className="space-y-0.5">
                      {(section.items || []).map((item: any) => (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => {
                            setKnowledgeActiveTopic && setKnowledgeActiveTopic(item.id);
                            togglePanel && togglePanel('knowledge-menu');
                          }}
                          className={`w-full text-left px-4 py-3 text-xs font-medium transition-colors ${knowledgeActiveTopic === item.id
                              ? `${isDark ? 'bg-white/10 text-white font-semibold' : 'bg-gray-200 text-gray-900 font-semibold'}`
                              : `${isDark ? 'text-neutral-400 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`
                            }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
}
