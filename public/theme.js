(function(){
  const key='club-theme',preference=matchMedia('(prefers-color-scheme: dark)');
  function apply(){
    let theme=localStorage.getItem(key);
    if(!['dark','light'].includes(theme))theme=preference.matches?'dark':'light';
    document.documentElement.dataset.theme=theme;
    document.querySelector('meta[name=theme-color]').content=theme==='dark'?'#191920':'#f5f5f4';
    for(const b of document.querySelectorAll('.theme-switch')){
      b.textContent=theme==='dark'?'☀ 라이트':'☾ 다크';
      b.setAttribute('aria-label',theme==='dark'?'라이트 모드로 전환':'다크 모드로 전환');
    }
  }
  apply();document.addEventListener('DOMContentLoaded',apply);
  preference.addEventListener('change',apply);window.addEventListener('storage',e=>{if(e.key===key)apply();});
  document.addEventListener('click',e=>{if(!e.target.closest('.theme-switch'))return;localStorage.setItem(key,document.documentElement.dataset.theme==='dark'?'light':'dark');apply();});
})();
