import { CAPTIONS } from './timeline.js';
import { soft } from './util.js';
export function captions() {
  const els = Object.entries(CAPTIONS).map(([k, r]) => ({ el: document.querySelector(`[data-beat=${k}]`), r, o: -1 }));
  return (s) => {
    for (const c of els) {
      const a = soft(c.r[0], c.r[0] + 0.3, s),
        b = soft(c.r[1] - 0.25, c.r[1], s),
        o = +(a * (1 - b)).toFixed(3);
      if (o === c.o) continue;
      c.o = o;
      c.el.style.opacity = o;
      c.el.style.visibility = o ? 'visible' : 'hidden';
      c.el.style.transform = `translate3d(0,${((1 - a) * 18 - b * 12).toFixed(2)}px,0)`;
    }
  };
}
