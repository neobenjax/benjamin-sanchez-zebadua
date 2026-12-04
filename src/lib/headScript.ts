/**
 * Pre-paint head script (SIDE-40 / Story Mode).
 * - Sets data-pg="1" when ?pg=1 is in the query string and exits immediately (never sets data-booting).
 * - Otherwise, on `/` for a first-visit non-reduced-motion browser, sets data-booting="pre"
 *   so the hero does not flash before BootSequence mounts (with a 3s safety timeout).
 */
export const HEAD_SCRIPT =
  "(function(){var d=document.documentElement;if(/[?&]pg=1(?:&|$)/.test(location.search)){d.dataset.pg='1';return}try{if(location.pathname==='/'&&!sessionStorage.getItem('bsz-booted')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.dataset.booting='pre';setTimeout(function(){if(d.dataset.booting==='pre')delete d.dataset.booting},3000)}}catch(e){}})()";
