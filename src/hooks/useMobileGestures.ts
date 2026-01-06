'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { vibrate, HapticPatterns } from '@/lib/pwa';

// =============================================================================
// Swipe Gesture Hook
// =============================================================================

export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

interface SwipeOptions {
  threshold?: number; // Minimum distance for swipe (default: 50)
  velocityThreshold?: number; // Minimum velocity (default: 0.3)
  enableHaptics?: boolean;
  onSwipe?: (direction: SwipeDirection) => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

interface SwipeState {
  startX: number;
  startY: number;
  startTime: number;
  isSwiping: boolean;
}

export function useSwipe<T extends HTMLElement>(options: SwipeOptions = {}) {
  const {
    threshold = 50,
    velocityThreshold = 0.3,
    enableHaptics = true,
    onSwipe,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
  } = options;

  const ref = useRef<T>(null);
  const stateRef = useRef<SwipeState>({
    startX: 0,
    startY: 0,
    startTime: 0,
    isSwiping: false,
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      stateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        isSwiping: true,
      };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!stateRef.current.isSwiping) return;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - stateRef.current.startX;
      const deltaY = touch.clientY - stateRef.current.startY;
      const deltaTime = Date.now() - stateRef.current.startTime;

      const velocityX = Math.abs(deltaX) / deltaTime;
      const velocityY = Math.abs(deltaY) / deltaTime;

      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      let direction: SwipeDirection | null = null;

      if (absX > absY && absX > threshold && velocityX > velocityThreshold) {
        direction = deltaX > 0 ? 'right' : 'left';
      } else if (absY > absX && absY > threshold && velocityY > velocityThreshold) {
        direction = deltaY > 0 ? 'down' : 'up';
      }

      if (direction) {
        if (enableHaptics) {
          vibrate(HapticPatterns.light);
        }

        onSwipe?.(direction);

        switch (direction) {
          case 'left':
            onSwipeLeft?.();
            break;
          case 'right':
            onSwipeRight?.();
            break;
          case 'up':
            onSwipeUp?.();
            break;
          case 'down':
            onSwipeDown?.();
            break;
        }
      }

      stateRef.current.isSwiping = false;
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [threshold, velocityThreshold, enableHaptics, onSwipe, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown]);

  return ref;
}

// =============================================================================
// Pinch Zoom Hook
// =============================================================================

interface PinchZoomOptions {
  minScale?: number;
  maxScale?: number;
  enableHaptics?: boolean;
  onZoomChange?: (scale: number) => void;
  onZoomEnd?: (scale: number) => void;
}

interface PinchState {
  initialDistance: number;
  initialScale: number;
  isPinching: boolean;
}

export function usePinchZoom<T extends HTMLElement>(options: PinchZoomOptions = {}) {
  const {
    minScale = 0.5,
    maxScale = 3,
    enableHaptics = true,
    onZoomChange,
    onZoomEnd,
  } = options;

  const ref = useRef<T>(null);
  const [scale, setScale] = useState(1);
  const stateRef = useRef<PinchState>({
    initialDistance: 0,
    initialScale: 1,
    isPinching: false,
  });

  const getDistance = useCallback((touches: TouchList): number => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        stateRef.current = {
          initialDistance: getDistance(e.touches),
          initialScale: scale,
          isPinching: true,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!stateRef.current.isPinching || e.touches.length !== 2) return;
      e.preventDefault();

      const distance = getDistance(e.touches);
      const scaleChange = distance / stateRef.current.initialDistance;
      let newScale = stateRef.current.initialScale * scaleChange;

      // Clamp scale
      newScale = Math.max(minScale, Math.min(maxScale, newScale));

      setScale(newScale);
      onZoomChange?.(newScale);
    };

    const handleTouchEnd = () => {
      if (stateRef.current.isPinching) {
        stateRef.current.isPinching = false;
        if (enableHaptics) {
          vibrate(HapticPatterns.light);
        }
        onZoomEnd?.(scale);
      }
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: false });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [scale, minScale, maxScale, enableHaptics, getDistance, onZoomChange, onZoomEnd]);

  const resetZoom = useCallback(() => {
    setScale(1);
    onZoomChange?.(1);
  }, [onZoomChange]);

  return { ref, scale, setScale, resetZoom };
}

// =============================================================================
// Pull to Refresh Hook
// =============================================================================

interface PullToRefreshOptions {
  threshold?: number; // Pull distance to trigger refresh (default: 80)
  maxPull?: number; // Maximum pull distance (default: 150)
  enableHaptics?: boolean;
  onRefresh: () => Promise<void> | void;
}

interface PullState {
  startY: number;
  isPulling: boolean;
  pullDistance: number;
}

export function usePullToRefresh<T extends HTMLElement>(options: PullToRefreshOptions) {
  const {
    threshold = 80,
    maxPull = 150,
    enableHaptics = true,
    onRefresh,
  } = options;

  const ref = useRef<T>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [canPull, setCanPull] = useState(false);
  const stateRef = useRef<PullState>({
    startY: 0,
    isPulling: false,
    pullDistance: 0,
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      // Only start pull if at top of scroll
      if (element.scrollTop === 0) {
        stateRef.current = {
          startY: e.touches[0].clientY,
          isPulling: true,
          pullDistance: 0,
        };
        setCanPull(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!stateRef.current.isPulling || isRefreshing) return;

      const deltaY = e.touches[0].clientY - stateRef.current.startY;

      if (deltaY > 0 && element.scrollTop === 0) {
        e.preventDefault();
        const distance = Math.min(deltaY * 0.5, maxPull); // Add resistance
        stateRef.current.pullDistance = distance;
        setPullDistance(distance);

        // Haptic feedback at threshold
        if (distance >= threshold && stateRef.current.pullDistance < threshold) {
          if (enableHaptics) {
            vibrate(HapticPatterns.medium);
          }
        }
      }
    };

    const handleTouchEnd = async () => {
      if (!stateRef.current.isPulling) return;

      if (stateRef.current.pullDistance >= threshold && !isRefreshing) {
        setIsRefreshing(true);
        if (enableHaptics) {
          vibrate(HapticPatterns.success);
        }

        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
        }
      }

      stateRef.current.isPulling = false;
      stateRef.current.pullDistance = 0;
      setPullDistance(0);
      setCanPull(false);
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [threshold, maxPull, enableHaptics, isRefreshing, onRefresh]);

  const progress = Math.min(pullDistance / threshold, 1);

  return {
    ref,
    pullDistance,
    progress,
    isRefreshing,
    canPull,
  };
}

// =============================================================================
// Long Press Hook
// =============================================================================

interface LongPressOptions {
  duration?: number; // Time in ms to trigger (default: 500)
  enableHaptics?: boolean;
  onLongPress: () => void;
  onPressStart?: () => void;
  onPressEnd?: () => void;
}

export function useLongPress<T extends HTMLElement>(options: LongPressOptions) {
  const {
    duration = 500,
    enableHaptics = true,
    onLongPress,
    onPressStart,
    onPressEnd,
  } = options;

  const ref = useRef<T>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleStart = () => {
      isLongPressRef.current = false;
      onPressStart?.();

      timerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        if (enableHaptics) {
          vibrate(HapticPatterns.heavy);
        }
        onLongPress();
      }, duration);
    };

    const handleEnd = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      onPressEnd?.();
    };

    const handleMove = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    element.addEventListener('touchstart', handleStart, { passive: true });
    element.addEventListener('touchend', handleEnd, { passive: true });
    element.addEventListener('touchmove', handleMove, { passive: true });
    element.addEventListener('mousedown', handleStart);
    element.addEventListener('mouseup', handleEnd);
    element.addEventListener('mouseleave', handleEnd);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      element.removeEventListener('touchstart', handleStart);
      element.removeEventListener('touchend', handleEnd);
      element.removeEventListener('touchmove', handleMove);
      element.removeEventListener('mousedown', handleStart);
      element.removeEventListener('mouseup', handleEnd);
      element.removeEventListener('mouseleave', handleEnd);
    };
  }, [duration, enableHaptics, onLongPress, onPressStart, onPressEnd]);

  return ref;
}

// =============================================================================
// Double Tap Hook
// =============================================================================

interface DoubleTapOptions {
  delay?: number; // Max time between taps (default: 300)
  enableHaptics?: boolean;
  onDoubleTap: () => void;
  onSingleTap?: () => void;
}

export function useDoubleTap<T extends HTMLElement>(options: DoubleTapOptions) {
  const {
    delay = 300,
    enableHaptics = true,
    onDoubleTap,
    onSingleTap,
  } = options;

  const ref = useRef<T>(null);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleTap = () => {
      const now = Date.now();
      const timeSinceLastTap = now - lastTapRef.current;

      if (timeSinceLastTap < delay && timeSinceLastTap > 0) {
        // Double tap
        if (singleTapTimerRef.current) {
          clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        if (enableHaptics) {
          vibrate(HapticPatterns.medium);
        }
        onDoubleTap();
        lastTapRef.current = 0;
      } else {
        // Potential single tap
        lastTapRef.current = now;
        singleTapTimerRef.current = setTimeout(() => {
          onSingleTap?.();
        }, delay);
      }
    };

    element.addEventListener('touchend', handleTap, { passive: true });

    return () => {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
      element.removeEventListener('touchend', handleTap);
    };
  }, [delay, enableHaptics, onDoubleTap, onSingleTap]);

  return ref;
}
