import type { LegacyCurriculum } from './src/types';

/**
 * ❄️ Dondurulmuş vanilla müfredat kopyası (script.js tüketir).
 * Kanonik kaynak: src/data/curriculum.ts — sapma denetimi: `npm run audit:curriculum`.
 *
 * NOT: Bu bildirim yalnızca editör IntelliSense desteği içindir (script.js).
 * tsconfig `include: ["src"]` olduğundan `tsc --noEmit` bu dosyayı DERLEMEZ;
 * beyan ile gerçek veri arasındaki uyum `audit:curriculum` ile dolaylı korunur.
 */
export declare const CURRICULUM: LegacyCurriculum;
