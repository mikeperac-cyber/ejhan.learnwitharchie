import { useState, useMemo, useRef, type ReactElement } from 'react';
import { CREATURE_STATE_MACHINES } from '../data/creatureStateMachines';
import { evaluateAllCreatures } from '../lib/creatureMetrics';
import { getOysters, spendOysters } from '../lib/feynmanEngine';

export function ShopView(): ReactElement {
  const [pearls, setPearls] = useState<number>(() => {
    const raw = localStorage.getItem('archie_pearls');
    return raw ? Number.parseInt(raw, 10) : 150;
  });

  const [oysters, setOysters] = useState<number>(() => getOysters());
  const [notice, setNotice] = useState<string | null>(null);
  const [openedChest, setOpenedChest] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [unlockedThemes, setUnlockedThemes] = useState({
    sahil: localStorage.getItem('unlocked_sahil') === 'true',
    karatahta: localStorage.getItem('unlocked_karatahta') === 'true',
  });

  const metrics = useMemo(() => evaluateAllCreatures(), []);

  const playAudio = (path: string) => {
    try {
      const audio = new Audio(path);
      void audio.play();
    } catch {
      // ignore
    }
  };

  const buyTheme = (theme: 'sahil' | 'karatahta', cost: number) => {
    setNotice(null);
    if (pearls < cost) {
      setNotice('Yeterli incin yok! Odaklanarak daha fazla inci kazanabilirsin.');
      return;
    }
    const newPearls = pearls - cost;
    setPearls(newPearls);
    localStorage.setItem('archie_pearls', newPearls.toString());

    if (theme === 'sahil') {
      localStorage.setItem('unlocked_sahil', 'true');
      setUnlockedThemes((prev) => ({ ...prev, sahil: true }));
    } else {
      localStorage.setItem('unlocked_karatahta', 'true');
      setUnlockedThemes((prev) => ({ ...prev, karatahta: true }));
    }
    playAudio('/sounds/magazasatinalma.mp3');
  };

  const triggerChestAnimation = (pool = CREATURE_STATE_MACHINES) => {
    setIsVideoPlaying(true);
    setOpenedChest(null);

    setTimeout(() => {
      setIsVideoPlaying(false);
      const randomCreature = pool[Math.floor(Math.random() * pool.length)];
      setOpenedChest(randomCreature.name);
      playAudio('/sounds/magazasatinalma.mp3');
    }, 2800);
  };

  const openChest = () => {
    setNotice(null);
    if (pearls < 50) {
      setNotice('Sandık açmak için en az 50 inci gerekir!');
      return;
    }
    const newPearls = pearls - 50;
    setPearls(newPearls);
    localStorage.setItem('archie_pearls', newPearls.toString());
    triggerChestAnimation(CREATURE_STATE_MACHINES);
  };

  const openCoralChestWithOysters = () => {
    setNotice(null);
    if (!spendOysters(10)) {
      setNotice(
        'Mercan Sandığı için 10 İstiridye gerekir! AI Öğretmen (Lemmy Feynman anlatımı) ile İstiridye kazanabilirsin.'
      );
      return;
    }
    setOysters(getOysters());
    const coralPool = CREATURE_STATE_MACHINES.filter((c) => c.category === 'coral');
    triggerChestAnimation(coralPool.length > 0 ? coralPool : CREATURE_STATE_MACHINES);
  };

  return (
    <div className="shop-view-container">
      {/* Top Wallet Bar */}
      <div className="shop-header">
        <div>
          <h2>🌊 Akvaryum & Okyanus Mağazası</h2>
          <p>
            Odaklanarak İnci (🦪), AI Öğretmen ve Feynman anlatımlarıyla İstiridye (🪸) kazan; yeni
            canlılar ve tahta temaları keşfet!
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div className="shop-pearl-badge">
            <span className="pearl-icon">🦪</span>
            <span className="pearl-amount">{pearls} İnci</span>
          </div>
          <div
            className="shop-pearl-badge"
            title="Feynman Anlatımı ve Sokratik Diyalog ile kazanılır"
          >
            <span className="pearl-icon">🪸</span>
            <span className="pearl-amount">{oysters} İstiridye</span>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className="chest-reward-banner"
          role="status"
          style={{ marginBottom: '12px', borderColor: '#f59e0b' }}
        >
          ⚠️ {notice}
        </div>
      )}

      {/* Chest Section */}
      <div className="shop-chest-section">
        <div className="shop-chest-card">
          <div className="chest-visual-area">
            {isVideoPlaying ? (
              <video
                ref={videoRef}
                src="/videos/sandik.mp4"
                preload="metadata"
                autoPlay
                playsInline
                className="chest-video-player"
              />
            ) : (
              <img
                src="/images/balon.png"
                alt="Gizemli Okyanus Sandığı"
                loading="lazy"
                className="chest-static-img"
              />
            )}
          </div>

          <div className="chest-info-area">
            <h3>🎁 Gizemli Okyanus & Mercan Sandığı</h3>
            <p>
              İçinden nadir veya epik bir su altı canlısı çıkabilir. Akvaryumundaki biyo-bilişsel
              kolonini genişlet!
            </p>
            {openedChest && (
              <div className="chest-reward-banner">
                🎉 Tebrikler! <strong>{openedChest}</strong> kazandın!
              </div>
            )}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="chest-open-btn"
                onClick={openChest}
                disabled={isVideoPlaying}
              >
                {isVideoPlaying ? 'Sandık Açılıyor...' : '50 İnci ile Sandık Aç 🦪'}
              </button>
              <button
                type="button"
                className="chest-open-btn"
                onClick={openCoralChestWithOysters}
                disabled={isVideoPlaying}
                style={{
                  background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                }}
              >
                {isVideoPlaying ? 'Açılıyor...' : '10 İstiridye ile Mercan Sandığı Aç 🪸'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Themes Store */}
      <div className="shop-themes-section">
        <h3>🎨 Yazı Tahtası Temaları</h3>
        <p className="shop-section-sub">
          Quiz ve çalışma esnasında karalama tahtası arka planını kişiselleştir:
        </p>

        <div className="shop-themes-grid">
          {/* Sahil Theme */}
          <div className="shop-theme-card">
            <div
              className="theme-preview"
              style={{ backgroundImage: "url('/images/sahiltahta.jpg')" }}
            />
            <div className="theme-card-body">
              <strong>🏖️ Gerçekçi Sahil Tahtası</strong>
              <p>Dalga sesleri eşliğinde sahil kumu dokusu.</p>
              {unlockedThemes.sahil ? (
                <span className="theme-owned-badge">✅ Açıldı</span>
              ) : (
                <button
                  type="button"
                  className="theme-buy-btn"
                  onClick={() => buyTheme('sahil', 100)}
                >
                  100 İnci ile Aç 🦪
                </button>
              )}
            </div>
          </div>

          {/* Karatahta Theme */}
          <div className="shop-theme-card">
            <div
              className="theme-preview"
              style={{ backgroundImage: "url('/images/yazitahtasi.jpg')" }}
            />
            <div className="theme-card-body">
              <strong>🏫 Klasik Okul Kara Tahtası</strong>
              <p>Nostaljik yeşil yazı tahtası tebeşir hissi.</p>
              {unlockedThemes.karatahta ? (
                <span className="theme-owned-badge">✅ Açıldı</span>
              ) : (
                <button
                  type="button"
                  className="theme-buy-btn"
                  onClick={() => buyTheme('karatahta', 100)}
                >
                  100 İnci ile Aç 🦪
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Aquarium Sanctuary Preview */}
      <div className="shop-aquarium-section">
        <h3>🪸 Okyanus Sığınağı Canlı Akvaryum</h3>
        <div
          className="shop-aquarium-tank"
          style={{ backgroundImage: "url('/images/akvaryumarkaplan.jpg')" }}
        >
          <div className="aquarium-overlay-grid">
            {CREATURE_STATE_MACHINES.slice(0, 8).map((c) => {
              const state = metrics.get(c.id)?.state ?? 'HEALTHY';
              return (
                <div
                  key={c.id}
                  className={`aquarium-creature-bubble state-${state.toLowerCase()}`}
                >
                  <span className="creature-mini-icon">
                    {c.category === 'fish' ? '🐠' : '🪸'}
                  </span>
                  <span className="creature-mini-name">{c.name}</span>
                  <span className="creature-mini-status">
                    {state === 'HEALTHY'
                      ? '💚 Formda'
                      : state === 'STRESTE'
                        ? '⚠️ Streste'
                        : '🌊 Kayıp'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
