import { Drips, Witch } from './Witchery';

/**
 * Opening curtain: Rinn flies past while the moon fills, then the curtain lifts
 * with potion dripping off its edge. About two seconds, pure CSS (`.intro` in
 * `witch.css`), so it never waits for JavaScript and cannot get stuck.
 *
 * The script runs before first paint and shows it once per visit. Links to a
 * section, reduced motion and visitors without JavaScript go straight to the
 * page. A click skips it. Once lifted the attribute turns to `done`: the curtain
 * is gone, while the hero keeps the delays its running entrance started with.
 */
const showOnce = `(function(){try{var r=document.documentElement;if(location.hash||sessionStorage.getItem('rinnoz-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;sessionStorage.setItem('rinnoz-intro','1');r.setAttribute('data-intro','on');document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.intro'))r.removeAttribute('data-intro')});document.addEventListener('animationend',function(e){if(e.animationName==='intro-lift')r.setAttribute('data-intro','done')});}catch(e){}})();`;

export function Intro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: showOnce }} />
      <div className="intro" aria-hidden="true">
        <div className="intro-moon">
          <i />
        </div>
        <p className="intro-name font-display">RinnOZ</p>
        <div className="intro-flight">
          <Witch />
        </div>
        <svg className="intro-drips" viewBox="0 0 1440 110" preserveAspectRatio="xMidYMin slice">
          <Drips />
        </svg>
      </div>
    </>
  );
}
