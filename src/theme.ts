import { useEffect, useState } from 'react';
export type Theme='light'|'dark';
const KEY='cosmic-anatomy.theme';
export const SCENE_COLORS:Record<Theme,{background:string;ground:string}>={dark:{background:'#070b08',ground:'#17251a'},light:{background:'#f3f8f2',ground:'#dcebd9'}};
export function useTheme(){const [theme,setTheme]=useState<Theme>(()=>document.documentElement.dataset.theme==='dark'?'dark':'light');useEffect(()=>{document.documentElement.dataset.theme=theme;document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content',SCENE_COLORS[theme].background)},[theme]);const toggle=()=>{const next:Theme=theme==='dark'?'light':'dark';try{localStorage.setItem(KEY,next)}catch{}setTheme(next)};return{theme,toggle}}
