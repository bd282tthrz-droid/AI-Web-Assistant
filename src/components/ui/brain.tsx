"use client";

import type { Variants } from "motion/react";
import { motion, useAnimation } from "motion/react";
import type { HTMLAttributes } from "react";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";

import { cn } from "@/utils/cn";

export interface BrainIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface BrainIconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

// 所有描边动画共用的时序（呼吸节奏）
const BRAIN_TRANSITION = {
  duration: 1.4,
  repeat: Number.POSITIVE_INFINITY,
  repeatType: "mirror",
  ease: "easeInOut",
} as const;

// 路径变体工厂：normal 静止，animate 按各自参数呼吸（路径收缩→回弹）
const pathVariant = (minLen: number, peakOffset: number): Variants => ({
  normal: { pathLength: 1, pathOffset: 0 },
  animate: {
    pathLength: [1, minLen, 1],
    pathOffset: [0, peakOffset, 0],
    transition: BRAIN_TRANSITION,
  },
});

// 动路径：d + 各自的呼吸参数（pathLength 收缩幅度 / 峰值偏移）
const BRAIN_MOTION_PATHS: readonly { d: string; minLen: number; offset: number }[] = [
  { d: "M12 18V5", minLen: 0.4, offset: 0.25 },
  { d: "M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4", minLen: 0.5, offset: 0.25 },
  { d: "M12 5A3 3 0 1 1 17.598 6.5", minLen: 0.8, offset: 0.07 },
  { d: "M12 5A3 3 0 1 0 6.402 6.5", minLen: 0.8, offset: 0.07 },
  { d: "M18 18a4 4 0 0 0 2-7.464", minLen: 0.8, offset: 0.14 },
  { d: "M6 18a4 4 0 0 1-2-7.464", minLen: 0.8, offset: 0.14 },
];

// 静态路径：整体图形骨架，不参与描边动画
const BRAIN_STATIC_PATHS: readonly string[] = [
  "M17.997 5.125a4 4 0 0 1 2.526 5.77",
  "M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",
  "M6.003 5.125a4 4 0 0 0-2.526 5.77",
];

const BrainIcon = forwardRef<BrainIconHandle, BrainIconProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 28, ...props }, ref) => {
    const controls = useAnimation();
    const isControlledRef = useRef(false);

    useImperativeHandle(ref, () => {
      isControlledRef.current = true;

      return {
        startAnimation: () => controls.start("animate"),
        stopAnimation: () => controls.start("normal"),
      };
    });

    const handleMouseEnter = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) {
          onMouseEnter?.(e);
        } else {
          controls.start("animate");
        }
      },
      [controls, onMouseEnter]
    );

    const handleMouseLeave = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) {
          onMouseLeave?.(e);
        } else {
          controls.start("normal");
        }
      },
      [controls, onMouseLeave]
    );

    return (
      <div className={cn(className)} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} {...props}>
        <motion.svg
          animate={controls}
          fill="none"
          height={size}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          variants={{
            normal: { scale: 1, strokeWidth: 2 },
            animate: {
              scale: [1, 1.08, 1],
              strokeWidth: [2, 2.25, 2],
              transition: BRAIN_TRANSITION,
            },
          }}
          viewBox="0 0 24 24"
          width={size}
          xmlns="http://www.w3.org/2000/svg">
          {BRAIN_MOTION_PATHS.map(({ d, minLen, offset }) => (
            <motion.path key={d} animate={controls} d={d} variants={pathVariant(minLen, offset)} />
          ))}
          {BRAIN_STATIC_PATHS.map((d) => (
            <path key={d} d={d} />
          ))}
        </motion.svg>
      </div>
    );
  }
);

BrainIcon.displayName = "BrainIcon";

export { BrainIcon };