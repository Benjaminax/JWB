"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "./utils";

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  // Wrap the raw TabsPrimitive.List in a scrollable container to ensure ancestor overflow rules
  // don't hide the horizontal scrollbar. Also add a wheel handler for natural horizontal scrolling
  // when vertical wheel events are used (common on trackpads and mice).
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  React.useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    // Inject a small global CSS override to ensure overflow isn't hidden by ancestor rules.
    if (typeof window !== 'undefined' && !document.getElementById('tabs-overflow-override')) {
      const style = document.createElement('style');
      style.id = 'tabs-overflow-override';
      style.innerHTML = `
        [data-slot="tabs-list-wrapper"] { overflow-x: auto !important; -webkit-overflow-scrolling: touch !important; }
        [data-slot="tabs-list-wrapper"]::-webkit-scrollbar { height: 10px; }
      `;
      document.head.appendChild(style);
    }

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 0);
      setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 1);
    };

    // Observe size/content changes inside the wrapper (e.g., tabs added/removed)
    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;

    try {
      const listEl = el.querySelector('[data-slot="tabs-list"]') as HTMLElement | null;
      if (listEl && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          // debounce microtask to allow layout to settle
          requestAnimationFrame(() => {
            update();
          });
        });
        ro.observe(listEl);
      }

      if (listEl && typeof MutationObserver !== 'undefined') {
        mo = new MutationObserver(() => {
          // When children change, update scroll state and ensure active tab is visible
          requestAnimationFrame(() => {
            update();
            // scroll active into view if present
            const active = listEl.querySelector('[data-state="active"]') as HTMLElement | null;
            if (active) {
              try { active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) { /* ignore */ }
            }
          });
        });
        mo.observe(listEl, { childList: true, subtree: false });
      }
    } catch (e) {
      // Ignore if observers not supported
    }

    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    // Support custom refresh events dispatched from app (e.g., after workspace files load)
    const onRefresh = () => {
      // reset scroll to start and update
      el.scrollLeft = 0;
      update();
      const listEl = el.querySelector('[data-slot="tabs-list"]') as HTMLElement | null;
      if (listEl) {
        const active = listEl.querySelector('[data-state="active"]') as HTMLElement | null;
        if (active) {
          try { active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
        }
      }
    };
    document.addEventListener('tabs-refresh', onRefresh);

    return () => {
      el.removeEventListener('scroll', update as any);
      window.removeEventListener('resize', update);
      document.removeEventListener('tabs-refresh', onRefresh);
      if (ro) { ro.disconnect(); ro = null; }
      if (mo) { mo.disconnect(); mo = null; }
    };
  }, []);

  const scrollBy = (distance: number) => {
    const el = wrapperRef.current;
    if (!el) return;
    el.scrollBy({ left: distance, behavior: 'smooth' });
  };

  // Drag-to-scroll state
  const isDragging = React.useRef(false);
  const dragStartX = React.useRef(0);
  const dragStartScroll = React.useRef(0);

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = wrapperRef.current;
    if (!el) return;
    isDragging.current = true;
    dragStartX.current = e.clientX;
    dragStartScroll.current = el.scrollLeft;
    (e.currentTarget as HTMLDivElement).classList.add('cursor-grabbing');
    (e.currentTarget as HTMLDivElement).style.userSelect = 'none';
  };
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = wrapperRef.current;
    if (!el || !isDragging.current) return;
    const delta = e.clientX - dragStartX.current;
    el.scrollLeft = dragStartScroll.current - delta;
  };
  const endDrag = (e?: React.MouseEvent<HTMLDivElement>) => {
    const el = wrapperRef.current;
    if (!el) return;
    isDragging.current = false;
    if (e) {
      (e.currentTarget as HTMLDivElement).classList.remove('cursor-grabbing');
      (e.currentTarget as HTMLDivElement).style.userSelect = '';
    } else {
      // remove on wrapper directly
      try { el.classList.remove('cursor-grabbing'); el.style.userSelect = ''; } catch (e) {}
    }
  };

  return (
    <div
      data-slot="tabs-list-wrapper"
      ref={wrapperRef}
      className={cn("w-full overflow-x-auto max-w-full relative")}
      onWheel={(e: React.WheelEvent<HTMLDivElement>) => {
        // Convert vertical wheel into horizontal scroll for convenience
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          (e.currentTarget as HTMLDivElement).scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onDoubleClick={() => {
        // Double click recenters active tab
        const el = wrapperRef.current;
        if (!el) return;
        const listEl = el.querySelector('[data-slot="tabs-list"]') as HTMLElement | null;
        if (listEl) {
          const active = listEl.querySelector('[data-state="active"]') as HTMLElement | null;
          if (active) {
            try { active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
          }
        }
      }}
    >
      {/* Left chevron */}
      {canScrollLeft && (
        <button
          aria-label="Scroll left"
          onClick={() => scrollBy(-220)}
          className="absolute left-1 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full p-1"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
      )}

      <TabsPrimitive.List
        data-slot="tabs-list"
        // Allow horizontal scrolling for long tab strips (e.g., IDE open files)
        className={cn(
          "bg-muted text-muted-foreground inline-flex h-9 w-max items-center rounded-xl p-[3px] whitespace-nowrap gap-1",
          className,
        )}
        {...props}
      />

      {/* Right chevron */}
      {canScrollRight && (
        <button
          aria-label="Scroll right"
          onClick={() => scrollBy(220)}
          className="absolute right-1 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full p-1"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
        </button>
      )}
    </div>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      // Do not force equal-width tabs (flex-1) so long tab lists can scroll naturally
      className={cn(
        "data-[state=active]:bg-card dark:data-[state=active]:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 text-foreground dark:text-muted-foreground inline-flex h-[calc(100%-1px)] items-center justify-center gap-1.5 rounded-xl border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
