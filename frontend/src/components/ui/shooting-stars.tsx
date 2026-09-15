"use client";
import React, { useEffect, useRef, useState } from "react";

interface Star {
  id: number;
  x: number;
  y: number;
  angle: number;
  scale: number;
  speed: number;
  distance: number;
}

interface ShootingStarsProps {
  minSpeed?: number;
  maxSpeed?: number;
  minDelay?: number;
  maxDelay?: number;
  starColor?: string;
  trailColor?: string;
  starWidth?: number;
  starHeight?: number;
  className?: string;
}

const getRandomStartPoint = () => {
  // Starts along the top or left edges, shoots diagonally down-right
  const side = Math.floor(Math.random() * 2); // 0 = top, 1 = left
  if (side === 0) {
    return { x: Math.random() * window.innerWidth, y: 0, angle: 45 };
  } else {
    return { x: 0, y: Math.random() * (window.innerHeight * 0.6), angle: 45 };
  }
};

export const ShootingStars: React.FC<ShootingStarsProps> = ({
  minSpeed = 12,
  maxSpeed = 22,
  minDelay = 600,
  maxDelay = 2400,
  starColor = "#111111",
  trailColor = "#555555",
  starWidth = 12,
  starHeight = 2,
  className = "",
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [stars, setStars] = useState<Star[]>([]);
  const starsRef = useRef<Star[]>([]);

  const createStar = () => {
    const { x, y, angle } = getRandomStartPoint();
    const newStar: Star = {
      id: Date.now() + Math.random(),
      x,
      y,
      angle,
      scale: 1,
      speed: Math.random() * (maxSpeed - minSpeed) + minSpeed,
      distance: 0,
    };
    starsRef.current = [...starsRef.current, newStar];
    setStars([...starsRef.current]);

    // Schedule removal
    const duration = (Math.max(window.innerWidth, window.innerHeight) * 1.5) / newStar.speed * (1000 / 60);
    setTimeout(() => {
      starsRef.current = starsRef.current.filter((s) => s.id !== newStar.id);
      setStars([...starsRef.current]);
    }, duration);
  };

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const delay = Math.random() * (maxDelay - minDelay) + minDelay;
      timeout = setTimeout(() => {
        createStar();
        schedule();
      }, delay);
    };
    schedule();
    return () => clearTimeout(timeout);
  }, [minDelay, maxDelay]);

  useEffect(() => {
    let animationId: number;
    const animate = () => {
      starsRef.current = starsRef.current.map((star) => {
        const radian = (star.angle * Math.PI) / 180;
        return {
          ...star,
          x: star.x + star.speed * Math.cos(radian),
          y: star.y + star.speed * Math.sin(radian),
          distance: star.distance + star.speed,
          scale: 1 + star.distance / 200,
        };
      }).filter((star) => {
        return (
          star.x < window.innerWidth + 200 &&
          star.y < window.innerHeight + 200
        );
      });
      setStars([...starsRef.current]);
      animationId = requestAnimationFrame(animate);
    };
    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <svg
      ref={svgRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    >
      <defs>
        <linearGradient id="starGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={trailColor} stopOpacity="0" />
          <stop offset="100%" stopColor={starColor} stopOpacity="1" />
        </linearGradient>
      </defs>
      {stars.map((star) => (
        <rect
          key={star.id}
          x={star.x}
          y={star.y}
          width={starWidth * star.scale}
          height={starHeight}
          fill="url(#starGradient)"
          transform={`rotate(${star.angle}, ${star.x + (starWidth * star.scale) / 2}, ${star.y + starHeight / 2})`}
          rx={starHeight / 2}
        />
      ))}
    </svg>
  );
};
