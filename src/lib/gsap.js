import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export const hasMotion = () => document.documentElement.classList.contains('motion');
export const hasStage = () => document.documentElement.classList.contains('stage');

export { gsap, ScrollTrigger, SplitText, useGSAP };
