// The inside of June's big washer, one for the chapters VII and XI: const WD = await berthaOf(K)
import { makeDrum } from '../../engine/mk/drum.js';

export async function berthaOf(K) {
  if (K.bertha) return K.bertha;
  const P = await K.place('laundry'), WD = makeDrum().mount(P.L); P.sc.add(WD.group);
  // hidden before every shot of the three places that share this scene; a place opened later is caught when it comes
  const on = new Set(), wrap = n => { const w = K.worlds[n]; if (!w || on.has(n)) return; on.add(n); const r0 = w.reset; w.reset = c => { WD.see(null); r0(c); }; }; ['laundry', 'street', 'attic'].forEach(wrap); K.berthaWrap = () => ['laundry', 'street', 'attic'].forEach(wrap); WD.see(null);
  return (K.bertha = WD);
}
