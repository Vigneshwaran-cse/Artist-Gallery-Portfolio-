import React from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

/** Hair-thin terracotta line that fills as the visitor moves down the page. */
export const ScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  return <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-[55] h-[3px] origin-left bg-gradient-to-r from-[#D8B6A5] via-[#A85F48] to-[#704638]" style={{ scaleX }} />;
};
