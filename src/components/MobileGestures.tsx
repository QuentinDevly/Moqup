'use client';

import { ReactNode, useState, useCallback } from 'react';
import { usePullToRefresh, useSwipe, usePinchZoom } from '@/hooks/useMobileGestures';

// =============================================================================
// Pull to Refresh Container
// =============================================================================

interface PullToRefreshProps {
  children: ReactNode;
  onRefresh: () => Promise<void> | void;
  className?: string;
  indicatorClassName?: string;
}

export function PullToRefresh({
  children,
  onRefresh,
  className = '',
  indicatorClassName = '',
}: PullToRefreshProps) {
  const { ref, pullDistance, progress, isRefreshing, canPull } = usePullToRefresh<HTMLDivElement>({
    onRefresh,
    threshold: 80,
    maxPull: 150,
  });

  return (
    <div className={`relative ${className}`}>
      {/* Pull indicator */}
      <div
        className={`absolute left-0 right-0 flex items-center justify-center transition-opacity pointer-events-none ${indicatorClassName}`}
        style={{
          top: -60,
          opacity: canPull ? 1 : 0,
          transform: `translateY(${pullDistance}px)`,
        }}
      >
        <div className={`w-10 h-10 bg-neutral-800 rounded-full flex items-center justify-center ${
          isRefreshing ? 'animate-spin' : ''
        }`}>
          {isRefreshing ? (
            <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg
              className="w-5 h-5 text-white transition-transform"
              style={{ transform: `rotate(${progress * 180}deg)` }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Content */}
      <div
        ref={ref}
        className="overflow-auto"
        style={{
          transform: canPull ? `translateY(${pullDistance}px)` : undefined,
          transition: canPull ? 'none' : 'transform 0.2s ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
}

// =============================================================================
// Swipeable Card
// =============================================================================

interface SwipeableCardProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  className?: string;
}

export function SwipeableCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  leftAction,
  rightAction,
  className = '',
}: SwipeableCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const ref = useSwipe<HTMLDivElement>({
    threshold: 100,
    onSwipeLeft: () => {
      setOffsetX(-200);
      setTimeout(() => {
        onSwipeLeft?.();
        setOffsetX(0);
      }, 200);
    },
    onSwipeRight: () => {
      setOffsetX(200);
      setTimeout(() => {
        onSwipeRight?.();
        setOffsetX(0);
      }, 200);
    },
  });

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Background actions */}
      <div className="absolute inset-0 flex">
        <div className="flex-1 bg-green-600 flex items-center justify-start px-4">
          {rightAction || (
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        <div className="flex-1 bg-red-600 flex items-center justify-end px-4">
          {leftAction || (
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          )}
        </div>
      </div>

      {/* Card content */}
      <div
        ref={ref}
        className="relative bg-neutral-900 transition-transform"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
}

// =============================================================================
// Zoomable Image
// =============================================================================

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
  onZoomChange?: (scale: number) => void;
}

export function ZoomableImage({
  src,
  alt,
  className = '',
  onZoomChange,
}: ZoomableImageProps) {
  const { ref, scale, resetZoom } = usePinchZoom<HTMLDivElement>({
    minScale: 1,
    maxScale: 4,
    onZoomChange,
  });

  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleDoubleTap = useCallback(() => {
    if (scale > 1) {
      resetZoom();
      setPosition({ x: 0, y: 0 });
    }
  }, [scale, resetZoom]);

  return (
    <div
      ref={ref}
      className={`overflow-hidden touch-none ${className}`}
      onDoubleClick={handleDoubleTap}
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain pointer-events-none"
        style={{
          transform: `scale(${scale}) translate(${position.x}px, ${position.y}px)`,
          transition: 'transform 0.1s ease-out',
        }}
        draggable={false}
      />

      {/* Zoom indicator */}
      {scale > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/70 rounded-full text-white text-sm">
          {Math.round(scale * 100)}%
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Swipeable Tabs
// =============================================================================

interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

interface SwipeableTabsProps {
  tabs: Tab[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  className?: string;
}

export function SwipeableTabs({
  tabs,
  defaultTab,
  onChange,
  className = '',
}: SwipeableTabsProps) {
  const [activeIndex, setActiveIndex] = useState(() => {
    const index = tabs.findIndex((t) => t.id === defaultTab);
    return index >= 0 ? index : 0;
  });

  const ref = useSwipe<HTMLDivElement>({
    onSwipeLeft: () => {
      if (activeIndex < tabs.length - 1) {
        const newIndex = activeIndex + 1;
        setActiveIndex(newIndex);
        onChange?.(tabs[newIndex].id);
      }
    },
    onSwipeRight: () => {
      if (activeIndex > 0) {
        const newIndex = activeIndex - 1;
        setActiveIndex(newIndex);
        onChange?.(tabs[newIndex].id);
      }
    },
  });

  return (
    <div className={className}>
      {/* Tab headers */}
      <div className="flex border-b border-neutral-800">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveIndex(index);
              onChange?.(tab.id);
            }}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors relative ${
              index === activeIndex ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {tab.label}
            {index === activeIndex && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div ref={ref} className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {tabs.map((tab) => (
            <div key={tab.id} className="w-full flex-shrink-0">
              {tab.content}
            </div>
          ))}
        </div>
      </div>

      {/* Page indicators */}
      <div className="flex justify-center gap-1.5 py-3">
        {tabs.map((_, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full transition-colors ${
              index === activeIndex ? 'bg-violet-500' : 'bg-neutral-700'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Bottom Sheet
// =============================================================================

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  className?: string;
}

export function BottomSheet({
  isOpen,
  onClose,
  children,
  title,
  className = '',
}: BottomSheetProps) {
  const ref = useSwipe<HTMLDivElement>({
    onSwipeDown: onClose,
    threshold: 50,
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        ref={ref}
        className={`absolute bottom-0 left-0 right-0 bg-neutral-900 rounded-t-2xl max-h-[90vh] overflow-hidden animate-slide-up safe-area-pb ${className}`}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-neutral-700 rounded-full" />
        </div>

        {/* Header */}
        {title && (
          <div className="px-4 pb-3 border-b border-neutral-800">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
          </div>
        )}

        {/* Content */}
        <div className="overflow-auto max-h-[calc(90vh-80px)]">
          {children}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Draggable List Item
// =============================================================================

interface DraggableListItemProps {
  children: ReactNode;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  className?: string;
}

export function DraggableListItem({
  children,
  onDragStart,
  onDragEnd,
  className = '',
}: DraggableListItemProps) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      className={`touch-none ${isDragging ? 'opacity-50 scale-105' : ''} transition-all ${className}`}
      draggable
      onDragStart={() => {
        setIsDragging(true);
        onDragStart?.();
      }}
      onDragEnd={() => {
        setIsDragging(false);
        onDragEnd?.();
      }}
    >
      <div className="flex items-center gap-3">
        {/* Drag handle */}
        <div className="p-2 text-neutral-500 cursor-grab active:cursor-grabbing">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
