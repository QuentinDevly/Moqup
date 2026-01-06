"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

// Base skeleton component with shimmer effect
interface SkeletonProps {
  className?: string;
  rounded?: "none" | "sm" | "md" | "lg" | "full" | "xl" | "2xl";
  style?: React.CSSProperties;
}

const roundedClasses = {
  none: "",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

export function Skeleton({ className = "", rounded = "md", style }: SkeletonProps) {
  return (
    <div
      className={`relative overflow-hidden bg-bg-subtle ${roundedClasses[rounded]} ${className}`}
      style={style}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 50%, transparent 100%)",
        }}
        animate={{
          x: ["-100%", "100%"],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </div>
  );
}

// Skeleton for text lines
interface SkeletonTextProps {
  lines?: number;
  className?: string;
  lastLineWidth?: string;
}

export function SkeletonText({
  lines = 3,
  className = "",
  lastLineWidth = "70%",
}: SkeletonTextProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-4"
          style={{
            width: i === lines - 1 ? lastLineWidth : "100%",
          }}
        />
      ))}
    </div>
  );
}

// Extended Skeleton with style prop
function SkeletonWithStyle({
  className = "",
  rounded = "md",
  style,
}: SkeletonProps & { style?: React.CSSProperties }) {
  return (
    <div
      className={`relative overflow-hidden bg-bg-subtle ${roundedClasses[rounded]} ${className}`}
      style={style}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 50%, transparent 100%)",
        }}
        animate={{
          x: ["-100%", "100%"],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </div>
  );
}

// Project Card Skeleton
export function ProjectCardSkeleton() {
  return (
    <div className="bg-bg-card border border-border rounded-2xl overflow-hidden">
      {/* Thumbnail */}
      <Skeleton className="aspect-video w-full" rounded="none" />

      {/* Content */}
      <div className="p-5">
        {/* Title and badge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-16" rounded="full" />
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    </div>
  );
}

// File Card Skeleton
export function FileCardSkeleton() {
  return (
    <div className="bg-bg-card border border-border rounded-2xl overflow-hidden">
      {/* Thumbnail */}
      <Skeleton className="aspect-video w-full" rounded="none" />

      {/* Content */}
      <div className="p-5">
        {/* Title and badge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-1">
            <Skeleton className="w-4 h-4" rounded="sm" />
            <Skeleton className="h-5 flex-1" />
          </div>
          <Skeleton className="h-5 w-16" rounded="full" />
        </div>

        {/* Info row */}
        <div className="flex items-center gap-3">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-4 pt-0 flex items-center gap-2 border-t border-border mt-0">
        <Skeleton className="flex-1 h-8" rounded="lg" />
        <Skeleton className="flex-1 h-8" rounded="lg" />
      </div>
    </div>
  );
}

// Annotation Item Skeleton
export function AnnotationItemSkeleton() {
  return (
    <div className="p-5">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <Skeleton className="w-7 h-7 shrink-0" rounded="full" />

        <div className="flex-1 min-w-0">
          {/* Author and timestamp */}
          <div className="flex items-center gap-2 mb-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-12" rounded="full" />
          </div>

          {/* Comment */}
          <Skeleton className="h-4 w-full mb-1" />
          <Skeleton className="h-4 w-3/4 mb-3" />

          {/* Meta and actions */}
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-20" rounded="full" />
            <Skeleton className="h-6 w-16" rounded="full" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Skeleton
export function StatCardSkeleton() {
  return (
    <div className="bg-bg-card border border-border rounded-2xl p-5 relative overflow-hidden">
      {/* Glow effect placeholder */}
      <div className="absolute -top-10 -right-10 w-24 h-24 bg-bg-subtle rounded-full blur-[40px]" />

      <div className="relative">
        {/* Icon and trend */}
        <div className="flex items-start justify-between mb-3">
          <Skeleton className="w-10 h-10" rounded="xl" />
          <Skeleton className="w-12 h-5" />
        </div>

        {/* Value */}
        <Skeleton className="h-8 w-24 mb-2" />

        {/* Title */}
        <Skeleton className="h-4 w-32 mb-2" />

        {/* Comparison */}
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  );
}

// Activity Item Skeleton
export function ActivityItemSkeleton() {
  return (
    <div className="flex items-start gap-3 p-3">
      <Skeleton className="w-8 h-8 shrink-0" rounded="full" />
      <div className="flex-1">
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

// Table Row Skeleton
export function TableRowSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <tr className="border-b border-border">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="p-4">
          <Skeleton className="h-4" style={{ width: `${60 + Math.random() * 40}%` }} />
        </td>
      ))}
    </tr>
  );
}

// Wrapper for skeleton groups
interface SkeletonGroupProps {
  children: ReactNode;
  count: number;
  className?: string;
}

export function SkeletonGroup({
  children,
  count,
  className = "",
}: SkeletonGroupProps) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.05 }}
        >
          {children}
        </motion.div>
      ))}
    </div>
  );
}

// User Avatar Skeleton
export function UserAvatarSkeleton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  return <Skeleton className={sizeClasses[size]} rounded="full" />;
}

// Button Skeleton
export function ButtonSkeleton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "h-8 w-20",
    md: "h-10 w-28",
    lg: "h-12 w-36",
  };

  return <Skeleton className={sizeClasses[size]} rounded="full" />;
}

// Input Skeleton
export function InputSkeleton() {
  return <Skeleton className="h-12 w-full" rounded="xl" />;
}

// Badge Skeleton
export function BadgeSkeleton() {
  return <Skeleton className="h-6 w-16" rounded="full" />;
}

// Image Skeleton
export function ImageSkeleton({ aspectRatio = "video" }: { aspectRatio?: "video" | "square" | "portrait" }) {
  const aspectClasses = {
    video: "aspect-video",
    square: "aspect-square",
    portrait: "aspect-[3/4]",
  };

  return <Skeleton className={`w-full ${aspectClasses[aspectRatio]}`} rounded="xl" />;
}

export default Skeleton;
