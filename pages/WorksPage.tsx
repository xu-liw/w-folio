import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  WORK_CATEGORIES,
  WORK_PROJECTS,
  WorkCategory,
  WorkProject,
} from '../data/works';
import WorksSphere, { SphereItem } from '../components/WorksSphere';

interface WorksPageProps {
  getAssetUrl: (url: string | undefined) => string;
  onShareTab: (tab: string, projectId?: string) => void;
  initialProjectId?: string | null;
  onProjectUrlChange: (projectId: string | null) => void;
  footer: React.ReactNode;
}

interface FlyingTransition {
  imageUrl: string;
  from: DOMRect;
  to: DOMRect | null;
  stage: 'start' | 'end';
}

const WorksPage: React.FC<WorksPageProps> = ({
  getAssetUrl,
  onShareTab,
  initialProjectId,
  onProjectUrlChange,
  footer,
}) => {
  const [viewMode, setViewMode] = useState<'space' | 'index'>('space');
  const [activeCategory, setActiveCategory] = useState<WorkCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<WorkProject | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showLiveEmbed, setShowLiveEmbed] = useState(false);
  const [flying, setFlying] = useState<FlyingTransition | null>(null);
  const [heroHiddenForFlight, setHeroHiddenForFlight] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const heroFrameRef = useRef<HTMLDivElement>(null);
  const modalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialProjectId) {
      const found = WORK_PROJECTS.find(p => p.id === initialProjectId) || null;
      if (found) {
        setSelectedProject(found);
        setShowLiveEmbed(false);
        setIsClosing(false);
        requestAnimationFrame(() => {
          modalScrollRef.current?.scrollTo(0, 0);
          setIsModalVisible(true);
        });
      }
    } else {
      setSelectedProject(null);
      setShowLiveEmbed(false);
      setIsModalVisible(false);
      setIsClosing(false);
    }
  }, [initialProjectId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewImage) {
          setPreviewImage(null);
        } else if (selectedProject) {
          closeProject();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewImage, selectedProject]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return WORK_PROJECTS.filter(project => {
      const matchesCategory = activeCategory === 'all' || project.categories.includes(activeCategory);
      if (!matchesCategory) return false;
      if (!query) return true;

      const haystack = [
        project.name,
        project.zhTitle,
        project.summary,
        project.myRole,
        project.date,
        ...project.categories,
        ...project.artifacts.map(a => `${a.title} ${a.caption || ''}`),
        ...project.credits.map(c => `${c.name} ${c.role}`),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [activeCategory, searchQuery]);

  const sphereItems: SphereItem[] = useMemo(() => {
    const collected: SphereItem[] = [];
    filteredProjects.forEach(project => {
      collected.push({
        id: `${project.id}-cover`,
        projectId: project.id,
        name: project.name,
        zhTitle: project.zhTitle,
        imageUrl: project.coverUrl,
      });
      project.artifacts.forEach(artifact => {
        if (!artifact.category) return;
        if (activeCategory === 'all' || artifact.category === activeCategory) {
          collected.push({
            id: `${project.id}-${artifact.id}`,
            projectId: project.id,
            name: project.name,
            zhTitle: artifact.title,
            imageUrl: artifact.imageUrl,
          });
        }
      });
    });
    return collected;
  }, [filteredProjects, activeCategory]);

  const launchProjectWithTransition = (
    project: WorkProject,
    sourceRect: DOMRect | null,
    imageUrl: string
  ) => {
    setSelectedProject(project);
    setShowLiveEmbed(false);
    setIsClosing(false);
    onProjectUrlChange(project.id);

    if (sourceRect) {
      setHeroHiddenForFlight(true);
      setIsModalVisible(false);
      setFlying({
        imageUrl,
        from: sourceRect,
        to: null,
        stage: 'start',
      });

      requestAnimationFrame(() => {
        modalScrollRef.current?.scrollTo(0, 0);
        requestAnimationFrame(() => {
          const heroRect = heroFrameRef.current?.getBoundingClientRect() || null;
          setIsModalVisible(true);
          if (heroRect) {
            setFlying({
              imageUrl,
              from: sourceRect,
              to: heroRect,
              stage: 'end',
            });
            setTimeout(() => {
              setHeroHiddenForFlight(false);
              setFlying(null);
            }, 520);
          } else {
            setHeroHiddenForFlight(false);
            setFlying(null);
          }
        });
      });
    } else {
      setIsModalVisible(false);
      requestAnimationFrame(() => {
        modalScrollRef.current?.scrollTo(0, 0);
        setIsModalVisible(true);
      });
    }
  };

  const handleSelectSphereItem = (item: SphereItem, rect: DOMRect) => {
    const found = WORK_PROJECTS.find(p => p.id === item.projectId);
    if (!found) return;
    launchProjectWithTransition(found, rect, found.coverUrl);
  };

  const handleSelectIndexProject = (project: WorkProject, e: React.MouseEvent<HTMLButtonElement>) => {
    const imgEl = e.currentTarget.querySelector('img');
    const rect = imgEl ? imgEl.getBoundingClientRect() : null;
    launchProjectWithTransition(project, rect, project.coverUrl);
  };

  const closeProject = () => {
    if (isClosing) return;
    setIsClosing(true);
    setIsModalVisible(false);
    setPreviewImage(null);
    setShowLiveEmbed(false);
    setTimeout(() => {
      setSelectedProject(null);
      setHeroHiddenForFlight(false);
      setFlying(null);
      setIsClosing(false);
      onProjectUrlChange(null);
    }, 320);
  };

  const modalHeroUrl = selectedProject?.coverUrl || '/images/lg/coming_soon.png';

  return (
    <div className="min-h-full flex flex-col bg-[#f8f8f6] text-[#000053]">
      <div className="max-w-5xl w-full mx-auto px-6 md:px-10 pt-10 md:pt-14 pb-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-stone-200 pb-6">
          <h1 className="font-serif text-3xl md:text-4xl font-bold tracking-wide text-[#000053]">
            works
          </h1>

          <div className="flex items-center gap-5 font-sans text-xs tracking-[0.14em] uppercase">
            <button
              type="button"
              onClick={() => setViewMode('space')}
              className={`cursor-pointer pb-1 transition-colors duration-200 ${
                viewMode === 'space'
                  ? 'text-[#000053] font-semibold border-b border-[#000053]'
                  : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              space
            </button>
            <button
              type="button"
              onClick={() => setViewMode('index')}
              className={`cursor-pointer pb-1 transition-colors duration-200 ${
                viewMode === 'index'
                  ? 'text-[#000053] font-semibold border-b border-[#000053]'
                  : 'text-stone-400 hover:text-stone-700'
              }`}
            >
              index
            </button>
            <span className="h-3 w-px bg-stone-300" />
            <button
              type="button"
              onClick={() => onShareTab('works')}
              className="cursor-pointer pb-1 text-stone-500 hover:text-[#000053] transition-colors duration-200"
            >
              share
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-5">
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-xs tracking-[0.14em] uppercase">
            {WORK_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`cursor-pointer transition-colors duration-200 ${
                  activeCategory === cat.id
                    ? 'text-[#000053] font-semibold underline underline-offset-4'
                    : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-52 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="search works..."
              aria-label="Search works"
              className="w-full bg-transparent border-b border-stone-300 focus:border-[#000053] py-1 pr-6 font-sans text-xs text-[#000053] placeholder:text-stone-400 placeholder:tracking-[0.12em] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#000053] text-xs px-1 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        key={`${viewMode}-${activeCategory}-${searchQuery.trim() ? 'filtered' : 'all'}`}
        className="flex-1 w-full transition-opacity duration-300 ease-out"
      >
        {filteredProjects.length === 0 ? (
          <div className="py-24 text-center font-sans text-xs tracking-widest uppercase text-stone-400">
            {searchQuery.trim() ? 'no matching works found' : 'no projects in this category yet'}
          </div>
        ) : viewMode === 'space' ? (
          <div className="w-full max-w-5xl mx-auto px-4 pb-12">
            <WorksSphere
              items={sphereItems}
              getAssetUrl={getAssetUrl}
              onSelectItem={handleSelectSphereItem}
              paused={Boolean(selectedProject)}
            />
          </div>
        ) : (
          <div className="max-w-5xl w-full mx-auto px-6 md:px-10 py-8 pb-20">
            <div className="divide-y divide-stone-200 border-b border-stone-200">
              {filteredProjects.map(project => (
                <button
                  key={project.id}
                  type="button"
                  onClick={e => handleSelectIndexProject(project, e)}
                  className="w-full py-6 flex flex-col md:flex-row md:items-center gap-4 md:gap-8 text-left group cursor-pointer"
                >
                  <span className="font-sans text-xs tracking-widest text-stone-400 w-8 shrink-0">
                    {project.number}
                  </span>
                  <div className="w-24 h-16 shrink-0 overflow-hidden bg-stone-100 border border-stone-200/70 flex items-center justify-center">
                    <img
                      src={getAssetUrl(project.coverUrl)}
                      alt={project.name}
                      referrerPolicy="no-referrer"
                      onError={e => {
                        (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                      }}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-serif text-xl font-bold text-[#000053] group-hover:text-[#C5A059] transition-colors">
                      {project.name}
                    </h2>
                    <p className="font-sans text-xs text-stone-500 tracking-wide mt-0.5 truncate">
                      {project.zhTitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-sans text-[11px] uppercase tracking-[0.14em] text-stone-500 shrink-0">
                    <span>{project.categories.join(' / ')}</span>
                    <span className="text-stone-300">|</span>
                    <span>{project.isGroup ? 'group' : 'solo'}</span>
                    <span className="text-stone-300">|</span>
                    <span>{project.date}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {footer}

      {selectedProject && (
        <div
          ref={modalScrollRef}
          className={`fixed inset-0 z-[90] bg-[#f8f8f6] overflow-y-auto transition-opacity duration-300 ease-out ${
            isModalVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="sticky top-0 z-20 bg-[#f8f8f6]/92 backdrop-blur-md border-b border-stone-200 px-6 md:px-10 py-4 flex items-center justify-between">
            <button
              type="button"
              onClick={closeProject}
              className="font-sans text-xs uppercase tracking-[0.18em] text-stone-600 hover:text-[#000053] cursor-pointer transition-colors"
            >
              ← back to works
            </button>
            <button
              type="button"
              onClick={() => onShareTab('works', selectedProject.id)}
              className="font-sans text-xs uppercase tracking-[0.18em] text-stone-600 hover:text-[#000053] cursor-pointer transition-colors"
            >
              share
            </button>
          </div>

          <div
            className={`max-w-4xl mx-auto px-6 md:px-10 py-12 md:py-16 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isModalVisible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-stone-400 mb-3">
              {selectedProject.number} · {selectedProject.categories.join(' / ')}
            </p>
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#000053] leading-tight">
              {selectedProject.name}
            </h2>
            <p className="font-sans text-sm md:text-base text-stone-500 mt-2 tracking-wide">
              {selectedProject.zhTitle}
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 border-y border-stone-200 py-6 my-8 font-sans text-xs">
              <div>
                <p className="uppercase tracking-[0.16em] text-stone-400 mb-1">date</p>
                <p className="text-stone-800">{selectedProject.date}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.16em] text-stone-400 mb-1">type</p>
                <p className="text-stone-800">{selectedProject.isGroup ? 'group project' : 'solo project'}</p>
              </div>
              <div className="col-span-2">
                <p className="uppercase tracking-[0.16em] text-stone-400 mb-1">my role</p>
                <p className="text-stone-800">{selectedProject.myRole}</p>
              </div>
            </div>

            {selectedProject.liveUrl && selectedProject.allowEmbed && (
              <div className="flex items-center gap-4 mb-4 font-sans text-xs uppercase tracking-[0.16em]">
                <button
                  type="button"
                  onClick={() => setShowLiveEmbed(false)}
                  className={`cursor-pointer pb-1 transition-colors ${
                    !showLiveEmbed
                      ? 'text-[#000053] font-semibold border-b border-[#000053]'
                      : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  preview image
                </button>
                <button
                  type="button"
                  onClick={() => setShowLiveEmbed(true)}
                  className={`cursor-pointer pb-1 transition-colors ${
                    showLiveEmbed
                      ? 'text-[#000053] font-semibold border-b border-[#000053]'
                      : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  live preview
                </button>
              </div>
            )}

            <div
              ref={heroFrameRef}
              className="w-full mb-10 bg-stone-100 border border-stone-200/70 flex items-center justify-center overflow-hidden"
              style={{ minHeight: '260px' }}
            >
              {showLiveEmbed && selectedProject.liveUrl ? (
                <iframe
                  src={selectedProject.liveUrl}
                  title={selectedProject.name}
                  className="w-full h-[70vh] min-h-[460px] bg-white border-0"
                  loading="lazy"
                />
              ) : (
                <img
                  src={getAssetUrl(modalHeroUrl)}
                  alt={selectedProject.name}
                  referrerPolicy="no-referrer"
                  onError={e => {
                    (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                  }}
                  onClick={() => setPreviewImage({ url: modalHeroUrl, title: selectedProject.name })}
                  className={`w-full h-auto max-h-[70vh] object-contain cursor-zoom-in transition-opacity duration-300 ${
                    heroHiddenForFlight ? 'opacity-0' : 'opacity-100'
                  }`}
                />
              )}
            </div>

            <p className="font-serif text-base md:text-lg leading-relaxed text-stone-700 max-w-2xl mb-8">
              {selectedProject.summary}
            </p>

            {selectedProject.liveUrl && (
              <div className="mb-12">
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-sans text-xs uppercase tracking-[0.18em] px-5 py-2.5 bg-[#000053] text-white hover:bg-[#000053]/85 transition-colors"
                >
                  visit website →
                </a>
              </div>
            )}

            {selectedProject.artifacts.length > 0 && (
              <section className="mt-12 pt-10 border-t border-stone-200">
                <h3 className="font-sans text-xs uppercase tracking-[0.2em] text-stone-400 mb-6">
                  related works
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {selectedProject.artifacts.map(artifact => (
                    <figure key={artifact.id} className="group">
                      <div className="w-full overflow-hidden bg-stone-100 border border-stone-200/70 mb-3 flex items-center justify-center">
                        <img
                          src={getAssetUrl(artifact.imageUrl)}
                          alt={artifact.title}
                          referrerPolicy="no-referrer"
                          onError={e => {
                            (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
                          }}
                          onClick={() => setPreviewImage({ url: artifact.imageUrl, title: artifact.title })}
                          className="w-full h-auto max-h-[380px] object-contain cursor-zoom-in group-hover:scale-[1.015] transition-transform duration-300"
                        />
                      </div>
                      <figcaption>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-serif text-base font-bold text-[#000053]">
                            {artifact.title}
                          </span>
                          {artifact.category && (
                            <span className="font-sans text-[10px] uppercase tracking-[0.15em] text-stone-400">
                              {artifact.category}
                            </span>
                          )}
                        </div>
                        {artifact.caption && (
                          <p className="font-serif text-sm text-stone-500 mt-1">
                            {artifact.caption}
                          </p>
                        )}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {selectedProject.credits.length > 0 && (
              <section className="mt-16 pt-8 border-t border-stone-200">
                <h3 className="font-sans text-xs uppercase tracking-[0.2em] text-stone-400 mb-4">
                  credits
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-sans text-xs text-stone-600">
                  {selectedProject.credits.map((credit, idx) => (
                    <div key={`${credit.name}-${idx}`} className="flex items-baseline justify-between border-b border-stone-200/70 pb-2">
                      <span className="text-stone-800 font-medium">{credit.name}</span>
                      <span className="text-stone-400">{credit.role}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {flying && (
        <img
          src={getAssetUrl(flying.imageUrl)}
          alt=""
          referrerPolicy="no-referrer"
          className="fixed z-[105] object-contain pointer-events-none bg-stone-100 shadow-xl"
          style={{
            transition: 'all 500ms cubic-bezier(0.22, 1, 0.36, 1)',
            top: flying.stage === 'end' && flying.to ? flying.to.top : flying.from.top,
            left: flying.stage === 'end' && flying.to ? flying.to.left : flying.from.left,
            width: flying.stage === 'end' && flying.to ? flying.to.width : flying.from.width,
            height: flying.stage === 'end' && flying.to ? flying.to.height : flying.from.height,
          }}
        />
      )}

      {previewImage && (
        <div
          className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out transition-opacity duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <img
            src={getAssetUrl(previewImage.url)}
            alt={previewImage.title}
            referrerPolicy="no-referrer"
            onError={e => {
              (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
            }}
            className="max-w-full max-h-[82vh] object-contain"
          />
          <p className="font-serif text-sm text-white/80 mt-4">{previewImage.title}</p>
        </div>
      )}
    </div>
  );
};

export default WorksPage;
