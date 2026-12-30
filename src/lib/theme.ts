/** Runs before first paint, inlined in <head>, so a stored theme never flashes. */
export const THEME_BOOTSTRAP = `(function(){try{if(localStorage.getItem('reel-theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}})()`;
