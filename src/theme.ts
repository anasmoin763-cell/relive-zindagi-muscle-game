import { useEffect, useState } from 'react';
export type Theme='light'|'dark';
const KEY='relive-zindagi.theme';
export const SCENE_COLORS:Record<Theme,{background:string;ground:string}>={dark:{background:'#14161c',ground:'#30343f'},light:{background:'#f4faf9',ground:'#d5e8e5'}};
export function useTheme(){const [theme,setTheme]=useState<Theme>(()=>document.documentElement.dataset.theme==='dark'?'dark':'light');useEffect(()=>{document.documentElement.dataset.theme=theme;document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content',SCENE_COLORS[theme].background)},[theme]);const toggle=()=>{const next:Theme=theme==='dark'?'light':'dark';try{localStorage.setItem(KEY,next)}catch{}setTheme(next)};return{theme,toggle}}
