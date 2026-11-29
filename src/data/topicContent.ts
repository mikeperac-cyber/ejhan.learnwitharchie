import { getTopicById } from './curriculum';
import type { TopicNode } from '../types';

/**
 * Topic content bank — konu anlatımı (study explanations) for canonical
 * YKS topics. Curated entries are matched by normalized keywords against
 * the topic/subtopic name; uncovered topics receive a structured scaffold
 * generated from curriculum metadata so EVERY topic has study content.
 */

export interface ContentSection {
  heading: string;
  body: string;
}

export interface TopicContent {
  keywords: string[];
  subject: string;
  title: string;
  sections: ContentSection[];
  keyPoints: string[];
  commonMistakes: string[];
}

const sec = (heading: string, body: string): ContentSection => ({ heading, body });

const CURATED: TopicContent[] = [
  // ==================== MATEMATİK ====================
  {
    keywords: ['sayı kümeleri', 'dogal sayilar', 'tam sayilar', 'rasyonel', 'irrasyonel'],
    subject: 'Matematik',
    title: 'Sayı Kümeleri',
    sections: [
      sec('Ne Nedir?', 'Sayı kümeleri, sayıların özelliklerine göre sınıflandırılmasıdır: Doğal sayılar (0,1,2,...), Tam sayılar (negatifler dahil), Rasyonel sayılar (kesir olarak yazılabilenler: Q), İrrasyonel sayılar (sonsuza kadar devamsız ondalıklar: π, √2) ve Gerçek sayılar (Q ∪ irrasyonel = ℝ). Karmaşık sayılar (a+bi) gerçek sayıları da kapsar.'),
      sec('Nasıl Öğrenilir?', 'Her kümenin tanımını bir Venn şeması gibi düşün: her yeni küme öncekini kapsar. Örnek ver: -3 ∈ ℤ ama -3 ∉ ℕ. Küme işlemlerinde (∪, ∩, \\) eleman bazlı düşün.'),
      sec('Sınavda Dikkat', 'TYT\'de en çok sorulan: "hangisi irrasyoneldir?", "hangisi tam sayıdır?" gibi eleman-küme soruları. Devirli ondalık → rasyonel; devamsız → irrasyonel kuralını otomatikleştir.'),
    ],
    keyPoints: ['ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ ⊂ ℂ', 'Devirli ondalık açılımlar rasyoneldir', '√Asal irrasyoneldir, √KarekSayı rasyoneldir'],
    commonMistakes: ['0\'ın doğal sayı sayılıp sayılmayacağı — sınavda doğal sayılara 0 dahildir', 'Negatif kesirlerin rasyonel olduğunun unutulması'],
  },
  {
    keywords: ['uslu sayilar', 'koklu ifadeler', 'uslu', 'kok'],
    subject: 'Matematik',
    title: 'Üslü ve Kök İfadeler',
    sections: [
      sec('Ne Nedir?', 'Üslü sayı aⁿ, a\'nın n kez çarpılmasıdır. Temel kurallar: çarpımda üsler toplanır (aᵐ·aⁿ=aᵐ⁺ⁿ), bölmede çıkarılır, kuvvette çarpılır ((aᵐ)ⁿ=aᵐⁿ). Kök, üssün ters işlemidir: √a = a^(1/2), ³√a = a^(1/3).'),
      sec('Nasıl Öğrenilir?', 'Kuralları ayrı ayrı ezberleme; her kural için 2-3 örnek çöz. Özellikle 0⁰, 1ⁿ, (-1)ⁿ gibi özel durumları not et.'),
      sec('Sınavda Dikkat', 'Kök içinde kök varsa üsleri çarp. Parantez içi negatif taban ve çift dereceli kök → sonuç yok (gerçek sayılarda).'),
    ],
    keyPoints: ['a⁰ = 1 (a≠0)', '√(a²) = |a| — işarete dikkat!', '(aᵐ)ⁿ = aᵐⁿ', 'Kök derecesi büyüdükçe değer 1\'e yaklaşır'],
    commonMistakes: ['√(x²) = x yazmak — doğrusu |x|', 'Üslerin çarpımında toplamak (bölmede çıkar, kuvvette çarp)'],
  },
  {
    keywords: ['fonksiyon', 'birebir', 'oroten', 'fonksiyonlar'],
    subject: 'Matematik',
    title: 'Fonksiyonlar',
    sections: [
      sec('Ne Nedir?', 'Fonksiyon, her girdiğe tek bir çıktı eşleyen ilişkidir. f: A→B. Birebir (injective): farklı girdiler farklı çıktı verir. Örten (surjective): her çıktının bir girdisi vardır. Bileşke fonksiyon (f∘g)(x) = f(g(x)) önce g sonra f uygulanır.'),
      sec('Nasıl Öğrenilir?', 'Grafikten birebirlik/örtelilik okumayı öğren: düşey doğru testi birebirlik, yatay doğru testi örtelliktir.'),
      sec('Sınavda Dikkat', 'Bileşke fonksiyonda sıra kritiktir. Ters fonksiyon f⁻¹(f(x))=x verir; bulmak için y=f(x)\'te x ve y yer değiştir.'),
    ],
    keyPoints: ['Her fonksiyon bir kural + bir tanım kümesi içerir', '(f+g)(x) = f(x)+g(x)', 'Ters fonksiyon yalnızca birebir ve örten fonksiyonların vardır'],
    commonMistakes: ['Bileşke fonksiyonda sıralamayı karıştırmak', 'Ters fonksiyonda tanım-değer kümelerini kontrol etmemek'],
  },
  {
    keywords: ['trigonometri', 'sinus', 'kosinus', 'tanjant'],
    subject: 'Matematik',
    title: 'Trigonometri',
    sections: [
      sec('Ne Nedir?', 'Dik üçgende karşı/hipotenüs = sin, komşu/hipotenüs = cos, karşı/komşu = tan. Birim çemberde tüm açılar için geçerlidir. Temel açıların (30°,45°,60°) değerlerini tablo olarak ezberle.'),
      sec('Nasıl Öğrenilir?', 'Önce birim çemberde işaretleri öğren (hangi bölgede sin/cos/tan pozitif), sonra açı toplam/yarım açı formüllerine geç.'),
      sec('Sınavda Dikkat', 'sin²x + cos²x = 1 her soruda işine yarayabilir. tan90° tanımsızdır — şık elemesi için kullan.'),
    ],
    keyPoints: ['sin²+cos²=1', 'tan = sin/cos', 'sin(90-x)=cos(x)', 'Bir tam tur = 360° = 2π radyan'],
    commonMistakes: ['Derece/radyan karıştırmak', 'Bölge işaretlerini unutmak (1. bölge +/+, 2. +/-, 3. -/-, 4. -/+)'],
  },
  {
    keywords: ['logaritma', 'logaritmik'],
    subject: 'Matematik',
    title: 'Logaritma',
    sections: [
      sec('Ne Nedir?', 'logₐb = x ⟺ aˣ = b. Logaritma, üstel fonksiyonun tersidir. Temel kurallar: log(a·b)=log a+log b, log(a/b)=log a−log b, log(aⁿ)=n·log a.'),
      sec('Nasıl Öğrenilir?', 'Her kuralı üstel karşılığıyla birlikte ezberle. log₂8=3 gibi temel değerleri hesaplamayı pratik yap.'),
      sec('Sınavda Dikkat', 'log tanımsızlık koşulları: a>0, a≠1, b>0. log1=0, loga a=1 (a tabanında).'),
    ],
    keyPoints: ['logₐ1 = 0', 'logₐa = 1', 'log(a·b) = log a + log b', 'Değişme kuralı: logₐb = 1/log_b a'],
    commonMistakes: ['log(a+b) = log a + log b sanmak — çarpımda toplanır', 'Taban ve argüman koşullarını kontrol etmemek'],
  },
  {
    keywords: ['limit', 'sureklilik'],
    subject: 'Matematik',
    title: 'Limit ve Süreklilik',
    sections: [
      sec('Ne Nedir?', 'lim(x→a) f(x), x a\'ya yaklaşırken f(x)\'in yaklaştığı değerdir. Sağdan ve soldan limitler eşitse limit vardır. Süreklilik: limit = fonksiyon değeri.'),
      sec('Nasıl Öğrenilir?', '0/0 belirsizliğinde çarpanlara ayır veya eşdeğer sonsuz küçük kullan. ∞/∞ için L\'Hospital (AYT).'),
      sec('Sınavda Dikkat', 'lim x→0 sinx/x = 1 ve lim x→0 (1+x)^(1/x) = e temel limitlerdir.'),
    ],
    keyPoints: ['lim(f+g) = lim f + lim g', '0/0 belirsizliği → sadeleştir', 'Süreklilik için sol limit = sağ limit = f(a)'],
    commonMistakes: ['Mutlak değerli fonksiyonlarda sol/sağ limitleri eşitlememek', 'lim x→a f(x) ile f(lim x→a) karıştırmak'],
  },
  {
    keywords: ['turev', 'ekstremum', 'artan azalan'],
    subject: 'Matematik',
    title: 'Türev',
    sections: [
      sec('Ne Nedir?', 'Türev, fonksiyonun bir noktada değişim hızıdır: f\'(x) = lim(h→0) [f(x+h)−f(x)]/h. Geometrik anlamı teğetin eğimidir. Temel kurallar: (xⁿ)\'=nxⁿ⁻¹, (sinx)\'=cosx, (eˣ)\'=eˣ, (lnx)\'=1/x.'),
      sec('Nasıl Öğrenilir?', 'Türev kurallarını tablo halinde ezberle, sonra zincir kuralı ve çarpım/bölüm kurallarını pratikle.'),
      sec('Sınavda Dikkat', 'Extremum için f\'(x)=0 şartı gerekir ama yeterli değil; işaret değişimini kontrol et. f\'(x)>0 → artan, <0 → azalan.'),
    ],
    keyPoints: ['(uv)\' = u\'v + uv\'', '(u/v)\' = (u\'v − uv\')/v²', 'f\'(x)=0 → extremum adayı', 'Türevin geometrik anlamı teğet eğimi'],
    commonMistakes: ['Zincir kuralını atlamak', 'f\'(x)=0 noktasını doğrudan extremum saymak'],
  },
  {
    keywords: ['integral', 'alan', 'belirli integral'],
    subject: 'Matematik',
    title: 'İntegral',
    sections: [
      sec('Ne Nedir?', 'İntegral, türevin tersi ve alan hesabıdır. Belirsiz integral ∫f(x)dx = F(x)+C; belirli integral ∫ₐᵇf(x)dx eğri altı alanı verir (işaretli).'),
      sec('Nasıl Öğrenilir?', 'Temel integral tablosunu ezberle, sonra kısmi integral ve değişken değiştirme (AYT) pratik yap.'),
      sec('Sınavda Dikkat', '∫ₐᵇ f(x)dx = F(b)−F(a). Mutlak alan için sıfır noktalarını bul ve parçala.'),
    ],
    keyPoints: ['∫xⁿdx = xⁿ⁺¹/(n+1)+C (n≠−1)', '∫(1/x)dx = ln|x|+C', '∫ₐᵇ f = F(b)−F(a)', 'Alan ≥ 0; işaretli alan negatif olabilir'],
    commonMistakes: ['Belirsiz integrale sınırları yazmak', 'Mutlak değerli fonksiyonun sıfır noktalarını bulmadan alan hesaplamak'],
  },
  {
    keywords: ['olasilik', 'ihtimal', 'kumesi'],
    subject: 'Matematik',
    title: 'Olasılık',
    sections: [
      sec('Ne Nedir?', 'Olasılık = uygun sonuç sayısı / tüm sonuç sayısı. P(A) ∈ [0,1]. Tümleyen olasılık: P(A\') = 1−P(A). Koşullu olasılık P(A|B) = P(A∩B)/P(B).'),
      sec('Nasıl Öğrenilir?', 'Örnek uzayı (E) listeleyerek başla, sonra "en az/bir", "veya" gibi ifadeleri doğru sembole çevir.'),
      sec('Sınavda Dikkat', '"En az bir" = 1 − hiçbirinin olmaması. "Ve" = çarpma (bağımsızsa), "veya" = toplama.'),
    ],
    keyPoints: ['0 ≤ P(A) ≤ 1', 'P(A∪B) = P(A)+P(B)−P(A∩B)', 'Bağımsız olaylar: P(A∩B)=P(A)·P(B)', 'P(A|B) = P(A∩B)/P(B)'],
    commonMistakes: ['"En az bir" sorularında tümleyen kullanmamak', 'Bağımsız ve bağımlı olayları karıştırmak'],
  },
  {
    keywords: ['istatistik', 'ortalama', 'medyan', 'varyans'],
    subject: 'Matematik',
    title: 'İstatistik',
    sections: [
      sec('Ne Nedir?', 'Merkezi eğilim ölçüleri: ortalama (toplam/adet), medyan (ortadaki değer), mod (en sık). Değişkenlik: varyans ve standart sapma verilerin yayılımını ölçer.'),
      sec('Nasıl Öğrenilir?', 'Veriyi önce sırala; medyan ve mod için sıralama şart. Ortalama her zaman gerçek değeri temsil etmeyebilir (aykırı değerler).'),
      sec('Sınavda Dikkat', 'Tek sayıda veride medyan ortadaki; çift sayıda ortadaki iki değerin ortalaması. Çeyrekler aralığı (Q3−Q1) değişkenliği gösterir.'),
    ],
    keyPoints: ['Medyan veriyi ikiye böler', 'Mod en çok tekrar edendir', 'Varyans = Σ(x−x̄)²/n', 'Standart sapma = √varyans'],
    commonMistakes: ['Medyanı bulmadan veriyi sıralamamak', 'Aykırı değerin ortalamayı çarpıtmasını görmezden gelmek'],
  },
  {
    keywords: ['mantik', 'oncul', 'sonuc', 'tümdengelim'],
    subject: 'Matematik',
    title: 'Mantık',
    sections: [
      sec('Ne Nedir?', 'Önerme: doğru/yanlış değeri taşıyan cümle. Bağlaçlar: ve (∧), veya (∨), ise (→), ancak ve ancak (↔), değil (¬). Doğruluk tablosu tüm kombinasyonları listeler.'),
      sec('Nasıl Öğrenilir?', 'Her bağlacı tek başına öğren: "ve" ancak ikisi de doğruysa doğru, "veya" biri doğruysa doğru, "ise" yanlış→doğru her zaman doğru (ex falso).'),
      sec('Sınavda Dikkat', 'p→q ile q→p farklıdır (tersi değil çevirisi). "Ancak ve ancak" iki yönlü koşuldur.'),
    ],
    keyPoints: ['p→q: p yanlışsa sonuç doğru', '¬(p→q) = p∧¬q', 'p↔q: p ve q aynı doğruluk değerindeyse doğru', 'Tautoloji her durumda doğru önermedir'],
    commonMistakes: ['"İse" ile "ancak ve ancak" karıştırmak', 'De Morgan kurallarını yanlış uygulamak'],
  },
  // ==================== GEOMETRİ ====================
  {
    keywords: ['ucgen', 'aci', 'pisagor'],
    subject: 'Geometri',
    title: 'Üçgenler ve Açılar',
    sections: [
      sec('Ne Nedir?', 'Üçgenin iç açıları toplamı 180°. Dış açı, komşu iç açının bütünleridir. Eşkenar (3 eşit kenar+açı), İkizkenar (2 eşit), Çeşitkenar. Pisagor yalnızca dik üçgende geçerlidir: a²+b²=c².'),
      sec('Nasıl Öğrenilir?', 'Açı kovalama (angle chasing) pratiği yap: bir açıyı bulmak için zincirleme eşitlik kur. Paralel doğrularla iç ters/dış ters açılar eşittir.'),
      sec('Sınavda Dikkat', 'Pisagor\'u her üçgende değil yalnızca dik üçgende uygula. Özel üçgenler: 3-4-5, 5-12-13, 8-15-17.'),
    ],
    keyPoints: ['İç açılar toplamı 180°', 'Dış açı = iki uzak iç açının toplamı', 'Pisagor: dik kenarlar² = hipotenüs²', 'Paralel doğrularda iç ters açılar eşittir'],
    commonMistakes: ['Pisagor\'u dik olmayan üçgende kullanmak', 'Dış açı ile iç açıyı karıştırmak'],
  },
  {
    keywords: ['eslik', 'benzerlik', 'oranti'],
    subject: 'Geometri',
    title: 'Üçgen Eşliği ve Benzerliği',
    sections: [
      sec('Ne Nedir?', 'Eşlik: şekiller üst üste çakışacak kadar aynıdır (Kenar-Açı-Kenar, Açı-Kenar-Açı, Kenar-Kenar-Kenar). Benzerlik: şekiller aynı ama ölçek farklıdır; karşılık gelen kenarlar orantılı, açılar eşittir.'),
      sec('Nasıl Öğrenilir?', 'Benzerlikte oranı bul: k = a₁/a₂. Alan oranı k², çevre oranı k. İspatlarda "işaretler" (açılar) eşit, kenarlar orantılı olmalı.'),
      sec('Sınavda Dikkat', 'AA benzerliği yeterlidir (iki açı eşitse üçüncü de eşittir). Benzer üçgenlerde karşılık gelen kenar sırasını karıştırma.'),
    ],
    keyPoints: ['AA, SAS, SSS benzerlik koşulları', 'Alan oranı = k²', 'Çevre oranı = k', 'Karşılık gelen açılar eşit, kenarlar orantılı'],
    commonMistakes: ['Eşlik ile benzerliği karıştırmak', 'Alan oranını k ile k² arasında karıştırmak'],
  },
  {
    keywords: ['cember', 'yari cap', 'cevre'],
    subject: 'Geometri',
    title: 'Çember ve Daire',
    sections: [
      sec('Ne Nedir?', 'Çemberin çevresi 2πr, alanı πr². Çevre açı = merkez açının yarısı. Aynı yayı gören çevre açılar eşittir. Teğet yarıçapa diktir (90°).'),
      sec('Nasıl Öğrenilir?', 'Merkez açı-çevre açı ilişkisini ezberle: merkez açı yay ölçüsüne eşit, çevre açı yarısı. Teğet-çap üçgenlerinde Pisagor kullan.'),
      sec('Sınavda Dikkat', 'Çevre = 2πr, alan = πr² — formülleri karıştırma. π=3,14 veya 3 al.'),
    ],
    keyPoints: ['Çevre = 2πr', 'Alan = πr²', 'Çevre açı = merkez açının yarısı', 'Teğet yarıçapa diktir'],
    commonMistakes: ['Alan formülünü çevre sanmak', 'Çevre açı ile merkez açıyı eşitlemek'],
  },
  {
    keywords: ['alan', 'cevre', 'dikdortgen', 'kare'],
    subject: 'Geometri',
    title: 'Alan ve Çevre Hesapları',
    sections: [
      sec('Ne Nedir?', 'Üçgen alanı = (taban×yükseklik)/2. Dikdörtgen = a·b. Kare = a². Paralelkenar = taban×yükseklik. Daire = πr². Yamuk = (a+b)·h/2. Çember çevresi = 2πr.'),
      sec('Nasıl Öğrenilir?', 'Her şeklin formülünü bir kenar uzunluğuyla örnekle. Birimler² ve birimler karıştırma — alan cm², çevre cm.'),
      sec('Sınavda Dikkat', 'Yükseklik tabana dik olmalı; eğik yükseklik kullanma. Birim dönüşümleri (1 m² = 10.000 cm²) sorulabilir.'),
    ],
    keyPoints: ['Üçgen alanı = taban·yükseklik/2', 'Yamuk alanı = (a+b)·h/2', 'Daire alanı = πr²', 'Çevre ile alan birimlerini karıştırma'],
    commonMistakes: ['Yüksekliği tabana dik olmayan kenardan almak', 'cm² ile cm\'yi karıştırmak'],
  },
  {
    keywords: ['koordinat', 'uzay', 'analitik'],
    subject: 'Geometri',
    title: 'Analitik Geometri',
    sections: [
      sec('Ne Nedir?', 'Koordinat düzleminde nokta (x,y). İki nokta arası uzaklık: √((x₂−x₁)²+(y₂−y₁)²). Doğru denklemi: ax+by+c=0. Orta nokta: ((x₁+x₂)/2, (y₁+y₂)/2).'),
      sec('Nasıl Öğrenilir?', 'Uzaklık formülünü "x farkı kare + y farkı kare, kök" diye ezberle. Eksen simetrileri: x-ekseni → y işaret değişir, y-ekseni → x işaret değişir.'),
      sec('Sınavda Dikkat', 'Negatif koordinatlarda işaretlere dikkat. Orta nokta formülünde iki koordinatı da ortala.'),
    ],
    keyPoints: ['Uzaklık = √((Δx)²+(Δy)²)', 'Orta nokta = ((x₁+x₂)/2, (y₁+y₂)/2)', 'x-ekseni simetriği: (x,−y)', 'y-ekseni simetriği: (−x,y)'],
    commonMistakes: ['Uzaklık formülünde karekökü unutmak', 'Simetri eksenini karıştırmak'],
  },
  {
    keywords: ['hacim', 'küp', 'silindir', 'prizma'],
    subject: 'Geometri',
    title: 'Katı Cisimler',
    sections: [
      sec('Ne Nedir?', 'Küp hacmi = a³, yüzey alanı = 6a². Dikdörtgenler prizması V=abc, S=2(ab+ac+bc). Silindir V=πr²h, S=2πr(r+h). Koni V=πr²h/3. Küre V=4πr³/3, S=4πr².'),
      sec('Nasıl Öğrenilir?', 'Formülleri şekil üzerinde yaz; hacim birimleri³, alan birimleri². Küpün köşegenleri a√2 ve a√3 ilişkisini unutma.'),
      sec('Sınavda Dikkat', 'Koni hacmi = (1/3)·silindir hacmi (aynı taban+yükseklik). Birim dönüşümleri kritik.'),
    ],
    keyPoints: ['Küp V=a³, S=6a²', 'Silindir V=πr²h', 'Koni V=πr²h/3', 'Küre V=4πr³/3'],
    commonMistakes: ['Koni formülünde 1/3\'ü unutmak', 'Hacim ve yüzey alanı formüllerini karıştırmak'],
  },
  // ==================== FİZİK ====================
  {
    keywords: ['hareket', 'ivme', 'hiz', 'birim'],
    subject: 'Fizik',
    title: 'Hareket ve Birimler',
    sections: [
      sec('Ne Nedir?', 'Hız = yol/zaman (m/s), ivme = hız değişimi/zaman (m/s²). Düzgün doğrusal hareket: v sabit, x=vt. Düzgün değişen hareket: v=v₀+at, x=v₀t+at²/2.'),
      sec('Nasıl Öğrenilir?', 'Önce birimleri ve sembolleri öğren (s, v, a, t). Sonra formülleri "hangi değişkeni bulacağım?" sorusuyla seç.'),
      sec('Sınavda Dikkat', 'İvmeli harekette hız ve zaman aynı yönde artar/azalır. Birimleri SI\'ye çevir (km/h → m/s: ÷3,6).'),
    ],
    keyPoints: ['v = Δx/Δt', 'a = Δv/Δt', 'x = v₀t + at²/2', '1 m/s = 3,6 km/h'],
    commonMistakes: ['km/h ile m/s\'yi karıştırmak', 'İvme formülünde zamanın karesini almak'],
  },
  {
    keywords: ['kuvvet', 'newton', 'eylemsizlik'],
    subject: 'Fizik',
    title: 'Newton Yasaları',
    sections: [
      sec('Ne Nedir?', 'I. Yasama (eylemsizlik): net kuvvet yoksa cisim durur/hareketine devam eder. II. Yasama: F=ma — kuvvet kütle×ivme. III. Yasama: etki-tepki — her kuvvetin eşit zıt tepkiyi vardır.'),
      sec('Nasıl Öğrenilir?', 'Serbest cisim diyagramı çiz: cisme etki eden tüm kuvvetleri göster. Net kuvvet = ma\'yı bul.'),
      sec('Sınavda Dikkat', 'Etki-tepki kuvvetleri farklı cisimlere etkir — aynı cisme değil. Sürtünme kuvveti harekete ters yönde etki eder.'),
    ],
    keyPoints: ['F = m·a', 'Eylemsizlik: net F=0 → ivme=0', 'Etki-tepki kuvvetleri eşit büyüklükte zıt yönlü', 'Sürtünme = μ·N'],
    commonMistakes: ['Etki-tepki kuvvetlerini aynı cisme uygulamak', 'Sürtünme kuvvetini harekete aynı yönde almak'],
  },
  {
    keywords: ['enerji', 'is', 'guc'],
    subject: 'Fizik',
    title: 'İş ve Enerji',
    sections: [
      sec('Ne Nedir?', 'İş W = F·d·cosθ (kuvvetle aynı yönde). Kinetik enerji Ek = mv²/2. Potansiyel enerji Ep = mgh. Enerji korunumu: Ep+Ek = sabit (sürtünmesiz).'),
      sec('Nasıl Öğrenilir?', 'Cismin başlangıç ve bitiş noktalarını belirle, hangi enerji türlerinin değiştiğini gör. Sürtünme varsa enerji ısıya dönüşür.'),
      sec('Sınavda Dikkat', 'İş pozitif/negatif/0 olabilir: kuvvet harekete zıtsa pozitif, ters yönde negatif, dik ise 0. Güç = iş/zaman = F·v.'),
    ],
    keyPoints: ['W = F·d·cosθ', 'Ek = mv²/2', 'Ep = mgh', 'Güç P = W/t = F·v'],
    commonMistakes: ['Açı faktörünü (cosθ) unutmak', 'Kinetik enerji formülünde 1/2\'yi atlamak'],
  },
  {
    keywords: ['momentum', 'carpisma', 'impuls'],
    subject: 'Fizik',
    title: 'Momentum ve Çarpışma',
    sections: [
      sec('Ne Nedir?', 'Momentum p = m·v. İmpuls = F·Δt = Δp. Momentum korunumu: çarpışmada toplam momentum sabittir (dış kuvvet yoksa). Esnek çarpışmada kinetik enerji de korunur.'),
      sec('Nasıl Öğrenilir?', 'Çarpışma tipini belirle: esnek (kinetik enerji korunur), tam inelastik (birlikte hareket), yarı esnek. Her durumda momentum korunur.'),
      sec('Sınavda Dikkat', 'Tam inelastik çarpışmada cisimler birleşir: v = (m₁v₁+m₂v₂)/(m₁+m₂).'),
    ],
    keyPoints: ['p = m·v', 'İmpuls = F·Δt = Δp', 'Momentum korunumu her çarpışmada geçerli', 'Esnek çarpışmada KE de korunur'],
    commonMistakes: ['Momentum ile kinetik enerjiyi karıştırmak', 'Çarpışma tipini belirlemeden formül uygulamak'],
  },
  {
    keywords: ['dalga', 'frekans', 'periyot', 'dalga boyu'],
    subject: 'Fizik',
    title: 'Dalgalar',
    sections: [
      sec('Ne Nedir?', 'Dalga hızı v = λf (dalga boyu × frekans). Periyot T = 1/f. Boyuna dalga (ses, yay): titreşim yayılma yönüne paralel. Enine dalga (ışık): dik. Girişim ve kırınım dalga doğası kanıtlar.'),
      sec('Nasıl Öğrenilir?', 'v = λf formülünü "hız = dalga boyu × frekans" diye ezberle. Birimleri kontrol et: λ metre, f hertz → v m/s.'),
      sec('Sınavda Dikkat', 'Derin ortamda dalga hızı değişir, frekans değişmez (kaynak sabit). Kırınım açıklığında dalga boyu ile açıklık büyüklüğünü karşılaştır.'),
    ],
    keyPoints: ['v = λf', 'f = 1/T', 'Boyuna dalga: ses, yay', 'Enine dalga: ışık, ip'],
    commonMistakes: ['Frekans ve periyodu karıştırmak', 'Dalga hızının ortama bağlı olduğunu unutmak'],
  },
  {
    keywords: ['elektrik', 'ohm', 'direnc', 'akim', 'gerilim'],
    subject: 'Fizik',
    title: 'Elektrik ve Devreler',
    sections: [
      sec('Ne Nedir?', 'Ohm kanunu: V = I·R (gerilim = akım × direnç). Seri devrede akım aynı, gerilimler toplanır. Paralel devrede gerilim aynı, akımlar toplanır. Güç P = V·I = I²R = V²/R.'),
      sec('Nasıl Öğrenilir?', 'Devre tipini belirle (seri/paralel), eşdeğer direnci hesapla, Ohm kanununu uygula. Kısa devre ve açık devre durumlarını ayrı düşün.'),
      sec('Sınavda Dikkat', 'Seri: R_eq = R₁+R₂+... Paralel: 1/R_eq = 1/R₁+1/R₂+... Güç birimi watt, enerji birimi joule.'),
    ],
    keyPoints: ['V = I·R', 'Seri: akım aynı', 'Paralel: gerilim aynı', 'P = V·I = I²R = V²/R'],
    commonMistakes: ['Seri/paralel devre özelliklerini karıştırmak', 'Birimleri (volt, amper, ohm, watt) karıştırmak'],
  },
  {
    keywords: ['basinc', 'sivi', 'gaz'],
    subject: 'Fizik',
    title: 'Basınç',
    sections: [
      sec('Ne Nedir?', 'Katı basıncı P = F/S (kuvvet/alan). Sıvı basıncı P = h·d·g (derinlik×yoğunluk×yerçekimi). Açık hava basıncı ~10⁵ Pa. Pascal prensibi: kapalı sıvıda basınç her yöne eşit iletilir.'),
      sec('Nasıl Öğrenilir?', 'Basınç formüllerini "ne ile doğru orantılı" diye ezberle: sıvıda derinlikle ve yoğunlukla artar.'),
      sec('Sınavda Dikkat', 'Sıvı basıncı kap şekline değil derinliğe bağlıdır. Aynı derinlikte yoğunluk arttıkça basınç artar.'),
    ],
    keyPoints: ['P = F/S (katı)', 'P = h·d·g (sıvı)', 'Pascal: basınç her yöne eşit iletilir', 'Açık hava ~10⁵ Pa'],
    commonMistakes: ['Sıvı basıncını kabın şekline bağlamak', 'Yoğunluk ve derinlik ilişkisini ters çevirmek'],
  },
  {
    keywords: ['isi', 'sicaklik', 'oz isi', 'genlesme'],
    subject: 'Fizik',
    title: 'Isı ve Sıcaklık',
    sections: [
      sec('Ne Nedir?', 'Isı Q = m·c·ΔT (kütle × öz ısı × sıcaklık değişimi). Özgül ısı c: 1 kg maddenin 1°C ısınması için gereken ısı. Isı her zaman sıcaktan soğuğa akar. Hal değişimi: erime, buharlaşma, yoğuşma, donma.'),
      sec('Nasıl Öğrenilir?', 'Isı-sıcaklık ayrımını netleştir: ısı enerji transferidir (joul), sıcaklık ortalama kinetik enerjinin ölçüsüdür (°C/K).'),
      sec('Sınavda Dikkat', 'Buharlaşma ısıyı ortamdan alır (soğutur), yoğuşma ısı verir (ısınır). Öz ısı büyükse madde geç ısınır/geç soğur.'),
    ],
    keyPoints: ['Q = m·c·ΔT', 'Isı sıcaktan soğuğa akar', 'Buharlaşma soğutur', 'Hal değişiminde sıcaklık sabit kalır'],
    commonMistakes: ['Isı ile sıcaklığı karıştırmak', 'Hal değişiminde sıcaklığın değiştiğini sanmak'],
  },
  {
    keywords: ['optik', 'mercek', 'yansima', 'kirilim'],
    subject: 'Fizik',
    title: 'Optik',
    sections: [
      sec('Ne Nedir?', 'Yansıma: gelme açısı = yansıma açısı. Kırılma: ışık ortam değiştirince yön değiştirir (Snell yasası n₁sinθ₁ = n₂sinθ₂). İnce kenarlı mercek yakınsak, kalın kenarlı ıraksak.'),
      sec('Nasıl Öğrenilir?', 'Ayna ve mercek türlerini öğren: düzlem ayna (görüntü düz, eşit, ters), çukur ayna (yakınsak), tümsek ayna (ıraksak).'),
      sec('Sınavda Dikkat', 'Kırılma açısı ortamın yoğunluğuna bağlı: yoğun ortamda ışık normale yaklaşır. Tam yansıma kritik açı üstünde gerçekleşir.'),
    ],
    keyPoints: ['Yansıma: gelme = yansıma açısı', 'Kırılma: n₁sinθ₁ = n₂sinθ₂', 'İnce kenarlı mercek yakınsak', 'Yoğun ortamda ışık normale yaklaşır'],
    commonMistakes: ['Kırılma ve yansımayı karıştırmak', 'Mercek türlerini (yakınsak/ıraksak) unutmak'],
  },
  {
    keywords: ['modern fizik', 'atom', 'foton', 'fotoelektrik'],
    subject: 'Fizik',
    title: 'Modern Fizik',
    sections: [
      sec('Ne Nedir?', 'Atom: çekirdek (proton+nötron) + elektronlar. Fotoelektrik etki: ışık metalden elektron koparır (E=hf). Özel görelilik: E=mc², zaman/hız uzayı etkiler. Kuantum: enerji kesikli paketler (kuanta) halinde.'),
      sec('Nasıl Öğrenilir?', 'Klasik fiziğin açıklayamadığı olayları (kara cisim ışınımı, fotoelektrik etki) modern fizik çözdü — bu tarihi bağlamı öğren.'),
      sec('Sınavda Dikkat', 'Foton enerjisi E=hf; frekans artarsa enerji artar. Fotoelektrik eşik frekansı: bu altındaki ışık elektron koparamaz.'),
    ],
    keyPoints: ['E = hf (foton enerjisi)', 'Fotoelektrik eşik frekansı var', 'E = mc² (kütle-enerji)', 'Kuantum = enerji paketi'],
    commonMistakes: ['Foton enerjisini frekansla ters orantılı sanmak', 'Klasik fizik ile modern fiziğin sınırlarını karıştırmak'],
  },
  // ==================== KİMYA ====================
  {
    keywords: ['atom', 'elektron', 'proton', 'notron'],
    subject: 'Kimya',
    title: 'Atom Yapısı',
    sections: [
      sec('Ne Nedir?', 'Atom = çekirdek (proton + nötron) + elektronlar. Proton pozitif, elektron negatif, nötron nötr. Atom numarası = proton sayısı = elektron sayısı (nötr atomda). Kütle numarası = proton + nötron.'),
      sec('Nasıl Öğrenilir?', 'Periyodik tablodaki her elementin sembolü, atom numarası ve kütle numarasını öğren. İyonlarda elektron sayısı değişir ama proton sayısı sabit kalır.'),
      sec('Sınavda Dikkat', 'İzotoplar: aynı proton, farklı nötron sayısı. İyon: elektron kaybı/ kazanması. Kütle neredeyse tamamen çekirdektedir.'),
    ],
    keyPoints: ['Atom numarası = proton = elektron (nötr)', 'Kütle numarası = p + n', 'İzotop: aynı Z, farklı A', 'İyon: elektron değişimi'],
    commonMistakes: ['İyonda proton sayısının değiştiğini sanmak', 'Kütle numarası ile atom numarasını karıştırmak'],
  },
  {
    keywords: ['periyodik', 'periyot', 'grup', 'element'],
    subject: 'Kimya',
    title: 'Periyodik Tablo',
    sections: [
      sec('Ne Nedir?', 'Periyodik tablo elementleri atom numarasına göre sıralar. Periyot (satır): aynı elektron kabuğu sayısı. Grup (sütun): benzer kimyasal özellikler. Soldan sağa metal→ametal→soygaz geçişi.'),
      sec('Nasıl Öğrenilir?', 'Metal-ametal-soygaz ayrımını öğren: çoğu element metal, sağ üst köşe ametal, en sağ sütun soygaz. Geçiş metalleri ortada.'),
      sec('Sınavda Dikkat', 'Aynı grupta yukarıdan aşağıya atom yarıçapı artar, aynı periyotta soldan sağa azalır. İyonlaşma enerjisi genelde tersi.'),
    ],
    keyPoints: ['Periyot = satır, grup = sütun', 'Aynı grupta aşağı inildikçe yarıçap artar', 'Aynı periyotta sağa gidildikçe yarıçap azalır', 'Soygazlar kararlı (dolu kabuk)'],
    commonMistakes: ['Grup ve periyot yönlerini karıştırmak', 'Yarıçap değişim trendlerini unutmak'],
  },
  {
    keywords: ['bag', 'iyonik', 'kovalent', 'metal bag'],
    subject: 'Kimya',
    title: 'Kimyasal Bağlar',
    sections: [
      sec('Ne Nedir?', 'İyonik bağ: metal+ametal elektron transferi (NaCl). Kovalent bağ: ametal+ametal elektron paylaşımı (H₂O, CO₂). Metalik bağ: metal atomları arası serbest elektron denizi. Hidrojen bağı: H ile F/O/N arası güçlü moleküller arası çekim.'),
      sec('Nasıl Öğrenilir?', 'Bağ türünü elementlerin konumundan tahmin et: metal mi ametal mi? Metal-ametal → iyonik, ametal-ametal → kovalent, metal-metal → metalik.'),
      sec('Sınavda Dikkat', 'İyonik bileşikler katı, yüksek erime noktalı, suda çözünür. Kovalent moleküller düşük erime noktalı, çoğu suda çözünmez.'),
    ],
    keyPoints: ['İyonik: e⁻ transferi', 'Kovalent: e⁻ paylaşımı', 'Metal: serbest e⁻ denizi', 'H-b bağı: H-F/O/N'],
    commonMistakes: ['Bağ türünü element sayısından tahmin etmeye çalışmak', 'Moleküller arası kuvvetleri kimyasal bağ sanmak'],
  },
  {
    keywords: ['mol', 'avogadro', 'mol kavrami'],
    subject: 'Kimya',
    title: 'Mol Kavramı',
    sections: [
      sec('Ne Nedir?', 'Mol: 6,02×10²³ tanecik (atom, molekül, iyon) içeren madde miktarı. 1 mol gaz = 22,4 L (STP). Molar kütle = molekül ağırlığı g/mol. n = m/M (mol = kütle/molar kütle).'),
      sec('Nasıl Öğrenilir?', 'Mol-gram-litre ilişkilerini ezberle: 1 mol ideal gaz STP\'de 22,4 L. Avogadro sayısı tüm sayım problemlerinin anahtarıdır.'),
      sec('Sınavda Dikkat', 'STP koşullarını kontrol et (0°C, 1 atm). Kütle-mol dönüşümünde molar kütleyi bul: atom kütleleri toplamı.'),
    ],
    keyPoints: ['1 mol = 6,02×10²³ tanecik', 'STP\'de 1 mol gaz = 22,4 L', 'n = m/M', 'Avogadro sayısı = 6,02×10²³'],
    commonMistakes: ['22,4 L kuralını STP dışında kullanmak', 'Molar kütleyi yanlış hesaplamak'],
  },
  {
    keywords: ['cozelti', 'cozunurluk', 'doygun', 'molarite'],
    subject: 'Kimya',
    title: 'Çözeltiler',
    sections: [
      sec('Ne Nedir?', 'Çözünürlük: belirli sıcaklıkta 100 g suda çözünen maksimum gram. Doygun çözelti: çözünen miktarı çözünürlüğe eşit. Molalite (mol/kg çözücü), Molarite (mol/L çözelti), Yüzde = (çözünen/çözelti)×100.'),
      sec('Nasıl Öğrenilir?', 'Çözünürlük problemlerini orantı ile çöz: 100 g su → X g tuz, o zaman Y g su → ? Tuz kütlesini su miktarıyla orantıla.'),
      sec('Sınavda Dikkat', 'Sıcaklık arttıkça çoğu katının çözünürlüğü artar (gazların azalır). Doygun çözeltide fazla çözünen çökelir.'),
    ],
    keyPoints: ['Çözünürlük birimi: g/100g su', 'Doygun = maksimum çözünme', 'M = mol/L', 'Sıcaklık katı çözünürlüğünü artırır'],
    commonMistakes: ['Çözünürlüğü 100 g su yerine toplam çözeltiyle hesaplamak', 'Gazların sıcaklıkla çözünürlüğünün arttığını sanmak'],
  },
  {
    keywords: ['asit', 'baz', 'ph', 'ph skalasi'],
    subject: 'Kimya',
    title: 'Asit-Baz ve pH',
    sections: [
      sec('Ne Nedir?', 'pH = −log[H⁺]. pH<7 asit, pH=7 nötr, pH>7 baz. Her 1 pH birimi 10 kat [H⁺] farkıdır. Asit: H⁺ verir, metale etki eder, limon tadı. Baz: OH⁻ verir, kaygan his, sabun tadı. Nötrleşme: asit+baz → tuz+su.'),
      sec('Nasıl Öğrenilir?', 'pH skalasını ezberle: 0-7 asit (güçlü→zayıf), 7 nötr, 7-14 baz (zayıf→güçlü). pH farkı = derişim oranı (10^fark).'),
      sec('Sınavda Dikkat', 'pH 3 ile pH 5 arası [H⁺] 100 kat farktır (10²). Tersine pH 7\'den uzaklaştıkça asitlik/baziklik artar.'),
    ],
    keyPoints: ['pH = −log[H⁺]', 'pH<7 asit, >7 baz', 'Her birim = 10 kat', 'Nötrleşme → tuz + su'],
    commonMistakes: ['pH\'yi derişim sanmak (logaritmik!)', 'Asit ve bazın H⁺/OH⁻ yönünü karıştırmak'],
  },
  {
    keywords: ['redoks', 'oksidasyon', 'indirgeme', 'yukseltgenme'],
    subject: 'Kimya',
    title: 'Redoks Tepkimeleri',
    sections: [
      sec('Ne Nedir?', 'Oksidasyon = elektron kaybetme (Yükseltgenme). İndirgeme = elektron alma (Redüksiyon). "OIL RIG": Oxidation Is Loss, Reduction Is Gain. Oksidasyon sayısı artarsa oksidasyon, azalırsa indirgeme olur.'),
      sec('Nasıl Öğrenilir?', 'Yükseltgenme sayısını her atom için hesapla; artan okside olur, azalan redükte. Elektron sayısını dengeleyerek yarı tepkimeleri yaz.'),
      sec('Sınavda Dikkat', 'Serbest elementin yükseltgenme sayısı 0. H genelde +1 (metal hidrürlerinde −1), O genelde −2 (peroksitlerde −1).'),
    ],
    keyPoints: ['OIL RIG: oksidasyon = e⁻ kaybı', 'Yükseltgenme sayısı artar → oksidasyon', 'Yükseltgenme sayısı azalır → indirgeme', 'Serbest element = 0'],
    commonMistakes: ['Oksidasyon ve indirgemeyi karıştırmak', 'Yükseltgenme sayısı kurallarını unutmak'],
  },
  {
    keywords: ['gaz', 'ideal gaz', 'basinc', 'boyle'],
    subject: 'Kimya',
    title: 'Gazlar ve Gaz Yasaları',
    sections: [
      sec('Ne Nedir?', 'Ideal gaz: PV = nRT. Boyle: P∝1/V (T sabit). Charles: V∝T (P sabit). Avogadro: V∝n (T,P sabit). STP\'de 1 mol = 22,4 L. Kısmi basınç: P_toplam = P₁+P₂+...'),
      sec('Nasıl Öğrenilir?', 'Hangi değişken sabit? Soruyu oku, sonra ilgili yasayı uygula. PV=nRT her durumda geçerlidir (ideal gaz için).'),
      sec('Sınavda Dikkat', 'Sıcaklık her zaman Kelvin cinsinden (K = °C + 273). Basınç birimi atm veya Pa — birimleri kontrol et.'),
    ],
    keyPoints: ['PV = nRT', 'Boyle: PV=sabit (T sabit)', 'Charles: V/T=sabit (P sabit)', 'STP: 22,4 L/mol'],
    commonMistakes: ['Sıcaklığı Celsius kullanmak', 'Hangi değişkenin sabit olduğunu belirlememek'],
  },
  {
    keywords: ['denge', 'le chatelier', 'tepkime'],
    subject: 'Kimya',
    title: 'Kimyasal Denge',
    sections: [
      sec('Ne Nedir?', 'Denge: ileri ve geri tepkime hızları eşit, derişimler sabit. Denge sabiti K = [ürünler]/[tepkenler] (derişim kuvvetleri). Le Chatelier: dengeyi bozan etkiye sistem karşı tepki verir.'),
      sec('Nasıl Öğrenilir?', 'Le Chatelier prensibini "sistem rahatsızlığı giderir" diye düşün: basınç artarsa gaz molü az olan tarafa, sıcaklık artarsa ısı yutan tarafa kayar.'),
      sec('Sınavda Dikkat', 'Katalizör dengeyi değiştirmez (hızı artırır ama denge sabitini değiştirmez). Saf katı/sıvı denge ifadesinde yer almaz.'),
    ],
    keyPoints: ['Denge: ileri hız = geri hız', 'K = [ürün]/[tepken]', 'Le Chatelier: karşı tepki', 'Katalizör dengeyi değiştirmez'],
    commonMistakes: ['Katalizörün denge sabitini değiştirdiğini sanmak', 'Saf katı/sıvının denge ifadesine girdiğini düşünmek'],
  },
  {
    keywords: ['organik', 'hidrokarbon', 'alkol', 'asit'],
    subject: 'Kimya',
    title: 'Organik Kimya',
    sections: [
      sec('Ne Nedir?', 'Organik bileşikler karbon temellidir. Hidrokarbonlar: alkan (tek bağ), alken (çift), alkin (üçlü). Fonksiyonel gruplar: -OH (alkol), -CHO (aldehit), -COOH (karboksilik asit), -NH₂ (amin).'),
      sec('Nasıl Öğrenilir?', 'Önce hidrokarbon sınıflarını öğren (alkan/alken/alkin), sonra fonksiyonel grupları tanı: -OH varsa alkol, -COOH varsa asit.'),
      sec('Sınavda Dikkat', 'Genel formüller: alkan CₙH₂ₙ₊₂, alken CₙH₂ₙ, alkin CₙH₂ₙ₋₂. İzomeri: aynı formül farklı yapı.'),
    ],
    keyPoints: ['Alkan CₙH₂ₙ₊₂, alken CₙH₂ₙ, alkin CₙH₂ₙ₋₂', '-OH → alkol', '-COOH → karboksilik asit', 'İzomeri = aynı formül farklı yapı'],
    commonMistakes: ['Hidrokarbon sınıflarını karıştırmak', 'Fonksiyonel grubu yanlış tanımak'],
  },
  // ==================== BİYOLOJİ ====================
  {
    keywords: ['hucre', 'organeller', 'cekirdek'],
    subject: 'Biyoloji',
    title: 'Hücre ve Organeller',
    sections: [
      sec('Ne Nedir?', 'Hücre yaşamın temel birimidir. Prokaryot (çekirdeksiz: bakteri) vs Ökaryot (çekirdekli: bitki/hayvan). Organeller: çekirdek (DNA), mitokondri (enerji/ATP), ribozom (protein), kloroplast (fotosentez, yalnız bitki), lizozom (sindirim), golgi (paketleme).'),
      sec('Nasıl Öğrenilir?', 'Her organelin "görevi"ni bir işle eşleştir: enerji → mitokondri, protein → ribozom, fotosentez → kloroplast. Bitki-hayvan hücre farklarını listele.'),
      sec('Sınavda Dikkat', 'Kloroplast yalnızca bitki hücrelerinde. Hücre zarı tüm hücrelerde, hücre duvarı yalnızca bitki/bakteride/mantarda.'),
    ],
    keyPoints: ['Prokaryot: çekirdek yok', 'Ökaryot: çekirdek var', 'Mitokondri = enerji', 'Kloroplast = fotosentez (bitki)'],
    commonMistakes: ['Bitki ve hayvan hücre organellerini karıştırmak', 'Organellerin işlevlerini unutmak'],
  },
  {
    keywords: ['mitokondri', 'atp', 'enerji'],
    subject: 'Biyoloji',
    title: 'Hücresel Solunum',
    sections: [
      sec('Ne Nedir?', 'Hücresel solunum: besinlerin oksijenle parçalanıp ATP üretmesi. Glikoliz (sitozol, oksijensiz), Krebs döngüsü (mitokondri matriksi), elektron taşıma zinciri (iç zar, oksijenli). Toplam: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP.'),
      sec('Nasıl Öğrenilir?', 'Oksijenli ve oksijensiz solunumu karşılaştır: oksijensiz (fermantasyon) az ATP üretir, laktik asit/etanol oluşur.'),
      sec('Sınavda Dikkat', 'ATP\'nin %95\'i elektron taşıma zincirinde üretilir. Mitokondri sayısı enerji ihtiyacına bağlıdır (kas hücrelerinde çok).'),
    ],
    keyPoints: ['C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP', 'Glikoliz oksijensiz', 'Krebs + ETC oksijenli', 'Mitokondri = enerji santrali'],
    commonMistakes: ['Oksijenli ve oksijensiz solunumu karıştırmak', 'Fotosentez ile solunumu birbirine karıştırmak'],
  },
  {
    keywords: ['kloroplast', 'fotosentez', 'isik'],
    subject: 'Biyoloji',
    title: 'Fotosentez',
    sections: [
      sec('Ne Nedir?', 'Fotosentez: CO₂ + H₂O + ışık → C₆H₁₂O₆ + O₂. Işık reaksiyonları (tilakoid zarda) ATP+NADPH üretir, karanlık reaksiyonlar (stroma) CO₂\'yi şekere dönüştürür (Calvin döngüsü).'),
      sec('Nasıl Öğrenilir?', 'Fotosentez ve solunumu "ters süreçler" olarak düşün: fotosentez CO₂ tüketir/O₂ üretir, solunum tersi. Işık enerjisini kimyasal enerjiye çevirir.'),
      sec('Sınavda Dikkat', 'Işık şiddeti, CO₂ ve sıcaklık fotosentez hızını etkiler (optimum noktalar var). Klorofil ışığın kırmızı/mavi dalga boylarını emer, yeşili yansıtır (bitkiler yeşil görünür).'),
    ],
    keyPoints: ['6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', 'Işık reaksiyonları → ATP+NADPH', 'Calvin döngüsü → glikoz', 'Klorofil yeşil ışığı yansıtır'],
    commonMistakes: ['Fotosentez ve solunumu karıştırmak', 'Işık reaksiyonları ile Calvin döngüsünü ayırmamak'],
  },
  {
    keywords: ['genetik', 'dna', 'rna', 'gen'],
    subject: 'Biyoloji',
    title: 'Genetik ve DNA',
    sections: [
      sec('Ne Nedir?', 'DNA: çift sarmal, A-T ve G-C eşleşmesi. Gen: DNA\'nın protein sentezini kodlayan bölümü. Transkripsiyon (DNA→mRNA, çekirdekte), translasyon (mRNA→protein, ribozomda). Genotip (alel kombinasyonu) vs Fenotip (gözlenen özellik).'),
      sec('Nasıl Öğrenilir?', 'DNA→RNA→Protein akışını ezberle. Genetik çaprazlamada Punnett karesi kullan: Aa×Aa → %25 AA, %50 Aa, %25 aa.'),
      sec('Sınavda Dikkat', 'Baskın özellik heterozigotta görünür, çekinik yalnızca homozigot çekinikte. Eşbaskın: iki alel de etkili (AB kan grubu).'),
    ],
    keyPoints: ['A-T, G-C eşleşmesi', 'Transkripsiyon → mRNA', 'Translasyon → protein', 'Punnett karesi ile çaprazlama'],
    commonMistakes: ['DNA ile RNA\'yı karıştırmak (T yerine U)', 'Baskın-çekinik alel ilişkisini unutmak'],
  },
  {
    keywords: ['ekoloji', 'besin zinciri', 'enerji piramidi'],
    subject: 'Biyoloji',
    title: 'Ekoloji ve Ekosistem',
    sections: [
      sec('Ne Nedir?', 'Ekosistem: canlılar + abiyotik faktörler. Besin zinciri: üretici → birincil tüketici → ikincil tüketici → ayrıştırıcı. Enerji piramidi: her basamakta ~%10 enerji transferi, %90 ısı kaybı. Biyom: iklime göre bitki/ hayvan topluluğu.'),
      sec('Nasıl Öğrenilir?', 'Besin zincirini "kim kimi yer" diye oku. Enerji akışı tek yönlüdür (güneş→üretici→tüketici), madde döngüsü (karbon, azot, su) döngüseldir.'),
      sec('Sınavda Dikkat', 'Enerji piramidi her zaman piramit şeklindedir; biyokütle piramidi ters olabilir (deniz ekosistemlerinde fitoplankton kısa ömürlü).'),
    ],
    keyPoints: ['Enerji %10 transfer', 'Üretici → tüketici → ayrıştırıcı', 'Enerji akışı tek yönlü', 'Biyom = iklim kuşağı'],
    commonMistakes: ['Enerji ve madde döngüsünü karıştırmak', 'Biyokütle piramidinin her zaman piramit olduğunu sanmak'],
  },
  {
    keywords: ['dolasim', 'kalp', 'kan', 'nabiz'],
    subject: 'Biyoloji',
    title: 'Dolaşım Sistemi',
    sections: [
      sec('Ne Nedir?', 'Kalp 4 odacıklı: sağ atriyum/ventrikül (kirli kan), sol atriyum/ventrikül (temiz kan). Büyük ve küçük kan dolaşımı. Atardamar kalpten çıkar, toplardamar kalbe gelir (akciğer atardamarı istisna: oksijensiz kan taşır ama atardamardır).'),
      sec('Nasıl Öğrenilir?', 'Kan akışını sırayla izle: vena kava → sağ atriyum → sağ ventrikül → akciğer atardamarı → akciğer → akciğer toplardamarı → sol atriyum → sol ventrikül → aort → vücut → vena kava.'),
      sec('Sınavda Dikkat', 'Atardamar/toplardamar isimleri oksijen içeriğine değil kanın kalbe/kalpten yönüne göre verilir. Nabız = sol ventrikül kasılması.'),
    ],
    keyPoints: ['Kalp 4 odacıklı', 'Büyük + küçük dolaşım', 'Vena kava kirli kan getirir', 'Akciğer atardamarı istisnadır'],
    commonMistakes: ['Atardamarı "temiz kan" sanmak', 'Kan akış sırasını karıştırmak'],
  },
  {
    keywords: ['sinir', 'noron', 'sinaps', 'beyin'],
    subject: 'Biyoloji',
    title: 'Sinir Sistemi',
    sections: [
      sec('Ne Nedir?', 'Nöron: dendrit (alıcı), akson (iletici), sinaps (iletim boşluğu). İmpuls: Na⁺/K⁺ pompası ile elektriksel sinyal. Merkezi sinir sistemi (beyin+omurilik) vs Çevresel sinir sistemi. Otonom: sempatik (savaş) vs parasempatik (dinlenme).'),
      sec('Nasıl Öğrenilir?', 'Nöronun bölümlerini öğren: sinyal dendritten aksona, sinapstan nörotransmitterle bir sonraki nörona geçer.'),
      sec('Sınavda Dikkat', 'Sinaps = nöronlar arası boşluk. Nörotransmitterler (asetilkolin, dopamin) sinyali taşır.'),
    ],
    keyPoints: ['Nöron = dendrit + akson + sinaps', 'Sempatik = savaş/kaç', 'Parasempatik = dinlenme/sindirim', 'Sinaps = nörotransmitter'],
    commonMistakes: ['Sinaps ile aksonu karıştırmak', 'Sempatik ve parasempatik sistemi karıştırmak'],
  },
  {
    keywords: ['bagisiklik', 'antikor', 'lenfosit'],
    subject: 'Biyoloji',
    title: 'Bağışıklık Sistemi',
    sections: [
      sec('Ne Nedir?', 'Doğal bağışıklık (fagositler, NK hücreler, interferon) vs edinilmiş bağışıklık (B ve T lenfositleri). Antikor: B hücrelerinin ürettiği Y biçimli protein. Aşı: zayıflatılmış antijenle bağışıklık belleği oluşturur.'),
      sec('Nasıl Öğrenilir?', 'Edinilmiş bağışıklığın "belleği" vardır (ikinci temas daha hızlı/ güçlü). Aktif bağışıklık = vücudun kendisi üretir, pasif = hazır antikor alır.'),
      sec('Sınavda Dikkat', 'Antijen = yabancı madde, antikor = savunma proteini. Alerji = aşırı bağışıklık tepkisi (IgE).'),
    ],
    keyPoints: ['B hücresi → antikor', 'T hücresi → hücre içi patojen', 'Aşı = aktif bağışıklık', 'Antijen = yabancı, antikor = savunma'],
    commonMistakes: ['Antijen ile antikoru karıştırmak', 'Aktif ve pasif bağışıklığı karıştırmak'],
  },
  {
    keywords: ['evrim', 'dogal secilim', 'darwin'],
    subject: 'Biyoloji',
    title: 'Evrim',
    sections: [
      sec('Ne Nedir?', 'Doğal seçilim: çevreye uyumlu varyasyonlar hayatta kalır ve üreme avantajı sağlar. Varyasyon (mutasyon+eşeysel üreme), kalıtım, seçilim. Adaptasyon: nesiller boyu gelişen özellik. Türleşme: gen akışı kesilince yeni tür.'),
      sec('Nasıl Öğrenilir?', 'Darwin\'i Lamarck\'tan ayır: Lamarck "kullanılan organ gelişir" der (kazanılmış özellik kalıtımı — yanlış), Darwin "doğal seçilim" der (doğru).'),
      sec('Sınavda Dikkat', 'Evrim "amaçlı" değildir — rastgele mutasyon + seçilim. İnsan evrimi: Homo habilis → erectus → neanderthalensis → sapiens.'),
    ],
    keyPoints: ['Doğal seçilim = Darwin', 'Varyasyon + kalıtım + seçilim', 'Adaptasyon nesiller boyu', 'Türleşme = gen akışı kesilmesi'],
    commonMistakes: ['Lamarck\'ı Darwin sanmak', 'Evrimi "amaçlı ilerleme" sanmak'],
  },
  {
    keywords: ['sindirim', 'enzim', 'mide', 'bagirsak'],
    subject: 'Biyoloji',
    title: 'Sindirim Sistemi',
    sections: [
      sec('Ne Nedir?', 'Sindirim: mekanik (çiğneme, peristaltik) + kimyasal (enzimler). Ağız: ptyalin (amilaz) nişastayı parçalar. Mide: pepsin protein, HCl asit. İnce bağırsak: tripsin, lipaz, tripsin protein/yağ. Kalın bağırsak: su emilimi, dışkı.'),
      sec('Nasıl Öğrenilir?', 'Her sindirim sıvısının "neyi parçaladığını" öğren: ağız→karbonhidrat, mide→protein, ince bağırsak→yağ+protein+karbonhidrat.'),
      sec('Sınavda Dikkat', 'Enzimler pH\'a duyarlıdır: pepsin asidik (mide), tripsin bazik (ince bağırsak). Karaciğer safra üretir (yağ emülsiyonu), pankreas tripsin+lipaz+amilaz üretir.'),
    ],
    keyPoints: ['Ptyalin → nişasta', 'Pepsin → protein (asitli)', 'Tripsin → protein (bazik)', 'Safra → yağ emülsiyonu'],
    commonMistakes: ['Enzimlerin çalıştığı pH\'yı karıştırmak', 'Sindirim organlarının sırasını unutmak'],
  },
  // ==================== EDEBİYAT ====================
  {
    keywords: ['divan', 'halk edebiyat', 'nazim'],
    subject: 'Edebiyat',
    title: 'Divan ve Halk Edebiyatı',
    sections: [
      sec('Ne Nedir?', 'Divan edebiyatı: saray çevresi, aruz ölçüsü, Arapça/Farsça ağırlıklı dil, din/tasavvuf konuları. Halk edebiyatı: halk arasındaki sözlü gelenek, hece ölçüsü, sade Türkçe, doğa/asker/aşk konuları.'),
      sec('Nasıl Öğrenilir?', 'İki geleneği karşılaştır: ölçü (aruz vs hece), dil (ağır vs sade), konu (din vs halk), ortam (saray vs halk).'),
      sec('Sınavda Dikkat', 'Divan\'da nazım birimi beyittir (gazel, kaside, mesnevi). Halk edebiyatında nazım birimi dörtlüktür (mani, koşma, varsağı).'),
    ],
    keyPoints: ['Divan: aruz + ağır dil + din', 'Halk: hece + sade dil + doğa', 'Divan birimi: beyit', 'Halk birimi: dörtlük'],
    commonMistakes: ['Ölçüleri karıştırmak (aruz/hece)', 'Konu ve dil farklarını unutmak'],
  },
  {
    keywords: ['tanzimat', 'servetifünun', 'milli edebiyat'],
    subject: 'Edebiyat',
    title: 'Tanzimat\'tan Cumhuriyet\'e Edebiyat',
    sections: [
      sec('Ne Nedir?', 'Tanzimat (1860-1895): "toplum için sanat", roman türünün doğuşu (Şemsettin Sami\'nin Taaşşuk-ı Talat ve Fitnat). Servet-i Fünun (1895-1901): "sanat için sanat", estetik kaygı, Tevfik Fikret. Milli Edebiyat (1911-1923): hece ölçüsü, sade dil, milli konular (Ömer Seyfettin, Ziya Gökalp).'),
      sec('Nasıl Öğrenilir?', 'Dönemleri kronolojik sırala ve her birinin "amaç"ını öğren: toplum→estetik→milli kimlik. Her dönemin temsilci yazarını bil.'),
      sec('Sınavda Dikkat', 'Tanzimat\'ta roman, Servet-i Fünun\'da hikaye/şiir, Milli Edebiyat\'ta roman+hikaye gelişti. Garip (1941): ölçü kırıldı, gündelik dil.'),
    ],
    keyPoints: ['Tanzimat: toplum için sanat', 'Servet-i Fünun: sanat için sanat', 'Milli Edebiyat: hece + sade dil', 'Garip: ölçü kırıldı'],
    commonMistakes: ['Dönemleri ve yazarlarını karıştırmak', '"Sanat için sanat" anlayışını yanlış döneme atfetmek'],
  },
  {
    keywords: ['roman', 'hikaye', 'tur'],
    subject: 'Edebiyat',
    title: 'Roman ve Hikaye',
    sections: [
      sec('Ne Nedir?', 'Roman: uzun kurgusal anlatı, kahramanlar, olay örgüsü, mekan-zaman. Hikaye (öykü): kısa kurgusal anlatı, tek olay örgüsü. Türk romanı: Taaşşuk-ı Talat ve Fitnat (1872, ilk roman) → Mai ve Siyah → Yaban → İnce Memed.'),
      sec('Nasıl Öğrenilir?', 'Roman-hikaye farkını "uzunluk ve karmaşıklık" ile öğren. Türk romanının kilometre taşlarını kronolojik sırala.'),
      sec('Sınavda Dikkat', '"İlk roman" tartışmalı: Araba Sevdası (deneme), Taaşşuk-ı Talat ve Fitnat (kabul gören ilk). Edebiyat tarihi sorularında bu ayrımı bil.'),
    ],
    keyPoints: ['Roman: uzun, karmaşık', 'Hikaye: kısa, tek olay', 'İlk roman: Taaşşuk-ı Talat ve Fitnat (1872)', 'Türk romanı: Mai ve Siyah, Yaban, İnce Memed'],
    commonMistakes: ['Roman ile hikayeyi karıştırmak', 'İlk roman tartışmasını bilmemek'],
  },
  {
    keywords: ['siir', 'uyak', 'kafiye', 'olcu'],
    subject: 'Edebiyat',
    title: 'Şiir ve Ölçü',
    sections: [
      sec('Ne Nedir?', 'Şiir: ölçülü ve uyaklı söz sanatları. Ölçüler: hece (hece sayısı), aruz (uzun-kısa hece kalıbı), serbest (ölçüsüz). Uyak: düz (son ses benzer), zengin (ses+harf benzer), yarım (ses benzer), tam (ses+harf+sesli benzer).'),
      sec('Nasıl Öğrenilir?', 'Önce ölçüleri öğren: hece = hece sayısı, aruz = kalıp, serbest = ölçüsüz. Sonra uyak türlerini ses benzerliğine göre ayır.'),
      sec('Sınavda Dikkat', 'Aruz ölçüsü Arapça kökenli, hece ölçüsü Türkçe. İkisi de "ölçülü"dür, serbest ölçü ise serbesttir.'),
    ],
    keyPoints: ['Hece: hece sayısı', 'Aruz: uzun-kısa kalıp', 'Serbest: ölçüsüz', 'Uyak türleri: düz, zengin, yarım, tam'],
    commonMistakes: ['Ölçü türlerini karıştırmak', 'Uyak türlerini ses benzerliğine göre ayıramamak'],
  },
  {
    keywords: ['edebi sanat', 'benzetme', 'istiare', 'kisi'],
    subject: 'Edebiyat',
    title: 'Edebi Sanatlar',
    sections: [
      sec('Ne Nedir?', 'Benzetme: "gibi" ile kurulan karşılaştırma. İstiare (eğretileme): benzeyen veya benzetilenin düşmesi. Teşhis (kişileştirme): insana özgü özelliğin doğaya/nesneye verilmesi. Cinas: aynı sesli kelimenin farklı anlamlarda kullanılması. Telmih: bir kişiye/olaya gönderme.'),
      sec('Nasıl Öğrenilir?', 'Her sanatı bir örnekle öğren: "güneş gibi parladı" = benzetme, "gözyaşları sel oldu" = abartı, "ağaç konuştu" = teşhis.'),
      sec('Sınavda Dikkat', 'Benzetmede 4 unsur: benzeyen, benzetilen, benzeyen, benzeyen. İstiarede benzetilen düşer ("aslan" = yiğit demektir, gerçek aslan değil).'),
    ],
    keyPoints: ['Benzetme: "gibi"', 'İstiare: benzetilen düşer', 'Teşhis: doğaya insani özellik', 'Telmih: gönderme'],
    commonMistakes: ['Benzetme ile istiareyi karıştırmak', 'Sanat türlerini örneksiz ezberlemeye çalışmak'],
  },
  {
    keywords: ['cumhuriyet', 'edebiyat', 'garip', 'ikinci yeni'],
    subject: 'Edebiyat',
    title: 'Cumhuriyet Dönemi Edebiyat',
    sections: [
      sec('Ne Nedir?', 'Cumhuriyet dönemi (1923-): Milli Edebiyat\'ın devamı, Garip (Orhan Veli, Oktay Rifat, Melih Cevdet: ölçü kırıldı, gündelik dil), İkinci Yeni (1950\'ler: soyut, imgeci), Toplumcu Gerçekçi (Nazım Hikmet, Rıfat Ilgaz: toplumsal eleştiri).'),
      sec('Nasıl Öğrenilir?', 'Dönemleri kronolojik sırala: Milli Edebiyat → Garip → İkinci Yeni → Toplumcu. Her birinin "dil ve ölçü" tercihini öğren.'),
      sec('Sınavda Dikkat', 'Garip "sıradan insan"ı şiire taşıdı; İkinci Yeni soyut ve kapalı; Toplumcu Gerçekçi sosyal adalet temalı.'),
    ],
    keyPoints: ['Garip: gündelik dil, ölçüsüz', 'İkinci Yeni: soyut, imgeci', 'Toplumcu Gerçekçi: sosyal eleştiri', 'Orhan Veli = Garip\'in öncüsü'],
    commonMistakes: ['Garip ile İkinci Yeni\'yi karıştırmak', 'Toplumcu Gerçekçi\'nin yazarlarını bilmemek'],
  },
  // ==================== TARİH ====================
  {
    keywords: ['kurulus', 'osmanli', '1299'],
    subject: 'Tarih',
    title: 'Osmanlı Kuruluşu',
    sections: [
      sec('Ne Nedir?', 'Osmanlı Devleti 1299\'da Söğüt\'te Osman Gazi tarafından kuruldu. Ertuğrul Gazi\'nin oğlu Osman, Söğüt ve çevresinde beylik kurdu. İlk başkent Söğüt, sonra Bursa (1326). Orhan Gazi ilk düzenli orduyu (yeniçeri) kurdu.'),
      sec('Nasıl Öğrenilir?', 'Kuruluş dönemini kronolojik sırala: Ertuğrul → Osman → Orhan → I. Murad → Yıldırım Bayezid. Her padişahın "ne yaptığı"nı bir cümleyle öğren.'),
      sec('Sınavda Dikkat', '1299 = kuruluş, 1453 = İstanbul fetih, 1923 = Cumhuriyet. Bu üç tarihi karıştırma.'),
    ],
    keyPoints: ['Kuruluş: 1299, Osman Gazi', 'İlk başkent: Söğüt → Bursa', 'Yeniçeri: Orhan Gazi', 'Bursa\'nın fethi: 1326'],
    commonMistakes: ['Kuruluş yılını fetih yılıyla karıştırmak', 'İlk başkenti unutmak'],
  },
  {
    keywords: ['istanbul', 'fatih', '1453', 'fetih'],
    subject: 'Tarih',
    title: 'İstanbul\'un Fethi',
    sections: [
      sec('Ne Nedir?', 'Fatih Sultan Mehmed İstanbul\'u 29 Mayıs 1453\'te fethetti. 53 gün süren kuşatma: Rumeli Hisarı, büyük toplar, gemileri karadan Halic\'e indirme. Fethin sonuçları: Orta Çağ bitti, Rönesans başladı, İstanbul başkent oldu.'),
      sec('Nasıl Öğrenilir?', 'Fetih öncesi hazırlıkları ve fetih sonrası değişimleri listele. "İstanbul\'un fethi" sorularında hem askeri hem kültürel sonuçları bil.'),
      sec('Sınavda Dikkat', '1453 = fetih, 1299 = kuruluş, 1923 = Cumhuriyet. Bu üç tarihi kesinlikle karıştırma.'),
    ],
    keyPoints: ['Fetih: 29 Mayıs 1453', 'Fatih Sultan Mehmed', 'Orta Çağ → Rönesans', 'İstanbul başkent oldu'],
    commonMistakes: ['Fetih yılını kuruluş yılıyla karıştırmak', 'Fethin sonuçlarını bilmemek'],
  },
  {
    keywords: ['tanzimat', 'islahat', '1839', '1856'],
    subject: 'Tarih',
    title: 'Tanzimat ve Islahat',
    sections: [
      sec('Ne Nedir?', 'Tanzimat Fermanı (1839, Abdülmecid): eşitlik, can/mal güvenliği, askerlik reformu. Islahat Fermanı (1856, Abdülmecid): gayrimüslimlere eşit haklar. Amaç: Batılılaşma, imparatorluğu kurtarma. Sonuç: sınırlı başarı, halk tepkisi.'),
      sec('Nasıl Öğrenilir?', 'İki fermanı karşılaştır: Tanzimat (1839) genel reform, Islahat (1856) gayrimüslim hakları. Her iki fermanın "amacı" aynı: imparatorluğu modernleştirmek.'),
      sec('Sınavda Dikkat', '1839 = Tanzimat, 1856 = Islahat, 1876 = I. Meşrutiyet, 1908 = II. Meşrutiyet. Bu dört tarihi karıştırma.'),
    ],
    keyPoints: ['Tanzimat: 1839', 'Islahat: 1856', 'Amaç: Batılılaşma', 'Sonuç: sınırlı başarı'],
    commonMistakes: ['İki fermanın yılını ve içeriğini karıştırmak', 'Meşrutiyet yıllarını unutmak'],
  },
  {
    keywords: ['kurtulus', 'istiklal', '1920', 'tbmm'],
    subject: 'Tarih',
    title: 'Kurtuluş Savaşı',
    sections: [
      sec('Ne Nedir?', 'Kurtuluş Savaşı 1919\'da Samsun\'a çıkışla başladı, 1922\'de zaferle sonuçlandı. TBMM 23 Nisan 1920\'de Ankara\'da açıldı. Cepheler: Doğu, Güney, Batı, İnönü, Sakarya, Büyük Taarruz. Zafer: 30 Ağustos 1922 (Dumlupınar).'),
      sec('Nasıl Öğrenilir?', 'Savaşı "cepheler" olarak düşün: Doğu (Kafkas), Güney (Çukurova), Batı (Yunanistan). Her cephenin liderini ve sonucunu öğren.'),
      sec('Sınavda Dikkat', '19 Mayıs 1919 = Samsun\'a çıkış, 23 Nisan 1920 = TBMM, 30 Ağustos 1922 = zafer, 24 Temmuz 1923 = Lozan, 29 Ekim 1923 = Cumhuriyet. Bu beş tarihi sırasıyla ezberle.'),
    ],
    keyPoints: ['1919: Samsun\'a çıkış', '1920: TBMM açılışı', '1922: zafer (Dumlupınar)', '1923: Lozan + Cumhuriyet'],
    commonMistakes: ['Kurtuluş Savaşı tarihlerini karıştırmak', 'Cepheleri ve liderlerini unutmak'],
  },
  {
    keywords: ['lozan', '1923', 'antlasma'],
    subject: 'Tarih',
    title: 'Lozan Antlaşması',
    sections: [
      sec('Ne Nedir?', 'Lozan Antlaşması 24 Temmuz 1923\'te imzalandı. Misak-ı Millî sınırları kabul edildi. Kapitülasyonlar kaldırıldı, Türkiye bağımsız devlet olarak tanındı. Boğazlar uluslararası komisyona verildi (sonradan Montreux ile değişti).'),
      sec('Nasıl Öğrenilir?', 'Lozan\'ı "bağımsızlığın tescili" olarak düşün: Sevr (1920) ağır şartlardaydı, Lozan (1923) Misak-ı Millî\'yi tanıdı.'),
      sec('Sınavda Dikkat', '1923 = Lozan, 1920 = Sevr, 1922 = zafer. Sevr ağır, Lozan adil — bu farkı bil.'),
    ],
    keyPoints: ['Lozan: 24 Temmuz 1923', 'Misak-ı Millî tanındı', 'Kapitülasyonlar kaldırıldı', 'Bağımsızlık tescil edildi'],
    commonMistakes: ['Sevr ile Lozan\'ı karıştırmak', 'Boğazların durumunu unutmak'],
  },
  {
    keywords: ['inkilap', 'atatürk', 'harf devrimi', 'kultur'],
    subject: 'Tarih',
    title: 'Atatürk İnkılapları',
    sections: [
      sec('Ne Nedir?', 'Atatürk inkılapları: Harf Devrimi (1928, Latin alfabesi), Kıyafet Devrimi (1925), Soyadı Kanunu (1934), Medeni Kanun (1926), Ekonomi (Birinci Beş Yıllık Kalkınma Planı 1934). Amaç: Batılılaşma, laiklik, milli kimlik.'),
      sec('Nasıl Öğrenilir?', 'İnkılapları "alan" olarak grupla: eğitim (harf), hukuk (medeni kanun), sosyal (kıyafet, soyadı), ekonomi (beş yıllık plan).'),
      sec('Sınavda Dikkat', '1928 = harf devrimi, 1926 = medeni kanun, 1934 = soyadı kanunu + beş yıllık plan. Bu üç tarihi karıştırma.'),
    ],
    keyPoints: ['Harf Devrimi: 1928', 'Medeni Kanun: 1926', 'Soyadı Kanunu: 1934', 'Beş Yıllık Plan: 1934'],
    commonMistakes: ['İnkılap yıllarını karıştırmak', 'İnkılapların amacını bilmemek'],
  },
  {
    keywords: ['selcuklu', 'malazgirt', 'alparslan'],
    subject: 'Tarih',
    title: 'Selçuklu ve Malazgirt',
    sections: [
      sec('Ne Nedir?', 'Büyük Selçuklu Devleti 11. yüzyılda kuruldu. Malazgirt Meydan Muharebesi 1071\'de Alparslan ile Bizans imparatoru Romanos Diogenes arasında yapıldı. Sonuç: Anadolu\'nun kapıları açıldı, Türk beylikleri kuruldu.'),
      sec('Nasıl Öğrenilir?', 'Selçuklu dönemini "Anadolu\'nun Türkleşmesi" olarak düşün: Malazgirt\'ten sonra Anadolu\'da Türk beylikleri kuruldu.'),
      sec('Sınavda Dikkat', '1071 = Malazgirt, 1299 = Osmanlı kuruluşu, 1453 = İstanbul fetih. Bu üç tarihi sırasıyla ezberle.'),
    ],
    keyPoints: ['Selçuklu: 11. yüzyıl', 'Malazgirt: 1071', 'Alparslan vs Romanos Diogenes', 'Anadolu\'nun Türkleşmesi'],
    commonMistakes: ['Malazgirt yılını karıştırmak', 'Selçuklu ile Osmanlı\'yı karıştırmak'],
  },
  {
    keywords: ['ilk türk', 'gokturk', 'orhun', 'uygur'],
    subject: 'Tarih',
    title: 'İlk Türk Devletleri',
    sections: [
      sec('Ne Nedir?', 'Hunlar (İlk Türk devleti, Mete Han, MÖ 220), Göktürkler (552, Orhun Yazıtları 8. yüzyıl), Uygurlar (745, ilk Türk devleti resmi din kabul etti, matbaa kullandı). Türk tarihi ilk yazılı belge Orhun Yazıtları\'dır.'),
      sec('Nasıl Öğrenilir?', 'Devletleri kronolojik sırala: Hun → Göktürk → Uygur. Her birinin "ne yaptığı"nı bir cümleyle öğren (Mete Han = ilk Türk devleti, Orhun = ilk yazıt, Uygur = ilk resmi din).'),
      sec('Sınavda Dikkat', 'Orhun Yazıtları Göktürk dönemine ait. Uygurlar ilk kez resmi din (Budizm/Maniheizm) kabul etti. Mete Han Hunların kurucusudur.'),
    ],
    keyPoints: ['Hun: Mete Han, ilk Türk devleti', 'Göktürk: Orhun Yazıtları', 'Uygur: ilk resmi din', 'Orhun = ilk yazılı belge'],
    commonMistakes: ['Devletleri ve özelliklerini karıştırmak', 'Orhun Yazıtları\'nın dönemini unutmak'],
  },
  // ==================== COĞRAFYA ====================
  {
    keywords: ['iklim', 'karadeniz', 'akdeniz', 'karasal'],
    subject: 'Coğrafya',
    title: 'Türkiye İklimleri',
    sections: [
      sec('Ne Nedir?', 'Karadeniz iklimi: her mevsim yağışlı, ılıman (en fazla yağış). Akdeniz iklimi: yaz sıcak-kurak, kış ılık-yağışlı. Karasal iklim: yaz sıcak, kış soğuk-karlı. Yarı kurak: İç Anadolu stepi. Akdeniz iklimi turuncgil yetiştirir.'),
      sec('Nasıl Öğrenilir?', 'Her iklimi "yaz/kış" tablosuyla öğren: Karadeniz (yağışlı/ılıman), Akdeniz (kurak/sıcak yaz, yağışlı kış), Karasal (sıcak yaz, soğuk kış).'),
      sec('Sınavda Dikkat', 'Karadeniz iklimi en fazla yağışlı, Akdeniz en kurak (yazın), Karasal en soğuk kış. Bu üçlüyü karıştırma.'),
    ],
    keyPoints: ['Karadeniz: her mevsim yağışlı', 'Akdeniz: yaz kurak, kış yağışlı', 'Karasal: yaz sıcak, kış soğuk', 'Yarı kurak: İç Anadolu'],
    commonMistakes: ['İklim türlerini karıştırmak', 'Yağış dağılımını unutmak'],
  },
  {
    keywords: ['yuzey sekilleri', 'dag', 'ova', 'plato', 'deniz'],
    subject: 'Coğrafya',
    title: 'Türkiye Yüzey Şekilleri',
    sections: [
      sec('Ne Nedir?', 'Dağlar: kuzeyde Kuzey Anadolu Dağları, güneyde Toroslar, doğuda Doğu Anadolu. Ovalar: Çukurova, Biga, Çarşamba. Platolar: İç Anadolu, Konya, Ergene. Türkiye üç tarafı denizlerle çevrili: Karadeniz (kuzey), Akdeniz (güney), Ege (batı).'),
      sec('Nasıl Öğrenilir?', 'Yüzey şekillerini "harita" gibi düşün: kuzeyde dağlar, ortada platolar, güneyde dağlar ve ovalar. En yüksek dağ Ağrı (5137m), en uzun nehir Kızılırmak.'),
      sec('Sınavda Dikkat', 'En yüksek dağ Ağrı, en uzun nehir Kızılırmak, en büyük göl Van Gölü. Bu üçlüyü karıştırma.'),
    ],
    keyPoints: ['En yüksek: Ağrı (5137m)', 'En uzun nehir: Kızılırmak', 'En büyük göl: Van Gölü', 'Toroslar: güney dağları'],
    commonMistakes: ['Coğrafi özellikleri karıştırmak', 'Denizleri ve yönlerini unutmak'],
  },
  {
    keywords: ['nufus', 'kentlesme', 'marmara'],
    subject: 'Coğrafya',
    title: 'Nüfus ve Kentleşme',
    sections: [
      sec('Ne Nedir?', 'Türkiye nüfusu ~85 milyon. En kalabalık bölge Marmara (İstanbul etkisi). Kentleşme: kırsaldan kente göç. Doğu Anadolu en az nüfuslu, Marmara en yoğun. Nüfus artış hızı düşüyor (eğitim, kentleşme, kadın istihdamı).'),
      sec('Nasıl Öğrenilir?', 'Bölge nüfuslarını karşılaştır: Marmara > Ege > Akdeniz > İç Anadolu > Karadeniz > Doğu Anadolu > Güneydoğu Anadolu. İstanbul tek başına ~15 milyon.'),
      sec('Sınavda Dikkat', 'Nüfus yoğunluğu ile toplam nüfusu karıştırma. Marmara hem toplam hem yoğunlukta ilk sırada.'),
    ],
    keyPoints: ['Nüfus ~85 milyon', 'En kalabalık: Marmara', 'İstanbul ~15 milyon', 'Doğu Anadolu en az nüfuslu'],
    commonMistakes: ['Nüfus ile yoğunluğu karıştırmak', 'Bölge sıralamalarını unutmak'],
  },
  {
    keywords: ['tarim', 'bugday', 'ic anadolu'],
    subject: 'Coğrafya',
    title: 'Tarım',
    sections: [
      sec('Ne Nedir?', 'Tahıl tarımı (buğday, arpa): İç Anadolu step iklimi. Sanayi bitkileri (pamuk, tütün, şeker pancarı): Ege ve Akdeniz. Sebze-meyve: Akdeniz (turunçgiller), Ege (tütün, incir). Hayvancılık: Doğu Anadolu (büyükbaş), Marmara (küçükbaş).'),
      sec('Nasıl Öğrenilir?', 'Her tarım ürününü "nerede yetişir" diye öğren: buğday→İç Anadolu, pamuk→Ege/Akdeniz, turunçgil→Akdeniz, tütün→Ege.'),
      sec('Sınavda Dikkat', 'İç Anadolu "ekmek ambarı", Akdeniz "turunçgil cenneti", Karadeniz "çay+fındık+karadeniz" bölgesi.'),
    ],
    keyPoints: ['Buğday: İç Anadolu', 'Pamuk: Ege/Akdeniz', 'Turunçgil: Akdeniz', 'Çay: Karadeniz'],
    commonMistakes: ['Tarım ürünlerini yanlış bölgeye atfetmek', 'İklim-tarım ilişkisini unutmak'],
  },
  {
    keywords: ['sanayi', 'marmara', 'gebze', 'ticaret'],
    subject: 'Coğrafya',
    title: 'Sanayi ve Ticaret',
    sections: [
      sec('Ne Nedir?', 'Sanayi en gelişmiş bölge Marmara (liman, ulaşım, sermaye). İstanbul ve Kocaeli (Gebze) sanayi merkezleri. Tekstil, otomotiv, gıda, kimya önde. Dış ticaret: ihracat Avrupa\'ya, ithalat Uzak Doğu\'ya.'),
      sec('Nasıl Öğrenilir?', 'Sanayi dağılımını "liman+ulaşım+sermaye" üçlüsüyle düşün: Marmara hepsine sahip, diğer bölgeler kısmen.'),
      sec('Sınavda Dikkat', 'Marmara sanayi+ticaret merkezi, Doğu Anadolu tarım+hayvancılık, Karadeniz tarım+ormancılık. Bu üçlüyü karıştırma.'),
    ],
    keyPoints: ['Sanayi: Marmara', 'İstanbul+Gebze = sanayi merkezleri', 'İhracat: Avrupa', 'İthalat: Uzak Doğu'],
    commonMistakes: ['Sanayi dağılımını yanlış bölgeye atfetmek', 'Dış ticaret yönlerini karıştırmak'],
  },
  {
    keywords: ['maden', 'bor', 'altin', 'demir'],
    subject: 'Coğrafya',
    title: 'Madenler',
    sections: [
      sec('Ne Nedir?', 'Bor: Türkiye dünya rezervlerinin ~%70\'i (en önemli ihracat). Altın: Doğu Anadolu (Artvin, Erzincan). Demir: Sivas, Kayseri. Kömür: Zonguldak, Ankara. Petrol: Batman, Siirt (sınırlı). Doğalgaz: Mersin, Adana (sınırlı).'),
      sec('Nasıl Öğrenilir?', 'Her madeni "nerede çıkar" diye öğren: bor→Ege/iç Anadolu, altın→Doğu, demir→iç Anadolu, kömür→Karadeniz/Zonguldak.'),
      sec('Sınavda Dikkat', 'Bor Türkiye\'nin en stratejik madeni (deterjan, cam, seramik). Petrol ve doğalgaz Türkiye\'de sınırlı, ithal edilir.'),
    ],
    keyPoints: ['Bor: %70 dünya rezervi', 'Altın: Doğu Anadolu', 'Kömür: Zonguldak', 'Petrol: ithal'],
    commonMistakes: ['Madenleri yanlış bölgeye atfetmek', 'Bor\'un önemini bilmemek'],
  },
  {
    keywords: ['orman', 'karadeniz', 'bitki ortusu', 'makine'],
    subject: 'Coğrafya',
    title: 'Bitki Örtüsü ve Orman',
    sections: [
      sec('Ne Nedir?', 'Karadeniz: nemli orman (en yoğun). Akdeniz: maki (zeytin, incir, kermes meşesi). İç Anadolu: step (bozkır). Doğu Anadolu: yüksek dağ, iğne yapraklı. Türkiye\'nin ~%29\'u ormanlık.'),
      sec('Nasıl Öğrenilir?', 'Her bölgenin "bitki örtüsü"nü iklimle ilişkilendir: Karadeniz→orman, Akdeniz→maki, İç Anadolu→step, Doğu→dağ bitkileri.'),
      sec('Sınavda Dikkat', 'Karadeniz orman bakımından en zengin, İç Anadolu en fakir (step). Orman yangınları Akdeniz\'de yaygın (yaz kuraklığı).'),
    ],
    keyPoints: ['Karadeniz: nemli orman', 'Akdeniz: maki', 'İç Anadolu: step', 'Doğu: iğne yapraklı'],
    commonMistakes: ['Bitki örtülerini yanlış bölgeye atfetmek', 'İklim-bitki örtüsü ilişkisini unutmak'],
  },
  // ==================== FELSEFE ====================
  {
    keywords: ['bilgi', 'epistemeoloji', 'dogruluk', 'bilim'],
    subject: 'Felsefe',
    title: 'Bilgi Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Epistemeoloji bilginin kaynağını, sınırlarını ve doğruluğunu inceler. Bilgi kaynakları: akıl (rasyonalist: Descartes), deney (empirist: Locke, Hume), akıl+deney (Kant). Doğruluk ölçütü: uygunluk (doğru düşünce gerçeğe uyar).'),
      sec('Nasıl Öğrenilir?', 'Bilgi felsefecilerini "akıl mı deney mi" ekseninde sırala: Platon/Descartes (akıl), Locke/Hume (deney), Kant (ikisi de).'),
      sec('Sınavda Dikkat', 'Skeptisizm: kesin bilgi mümkün mü? Agnostisizm: Tanrı\'nın varlığı bilinemez. Rölativizm: doğruluk görelidir.'),
    ],
    keyPoints: ['Epistemeoloji = bilgi felsefesi', 'Rasyonalist: akıl', 'Empirist: deney', 'Kant: ikisi de'],
    commonMistakes: ['Bilgi felsefecilerini yanlış sınıfa atfetmek', 'Skeptisizm ile agnostisizmi karıştırmak'],
  },
  {
    keywords: ['varlik', 'ontoloji', 'varolus', 'madde'],
    subject: 'Felsefe',
    title: 'Varlık Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Ontoloji varlığın doğasını, türlerini ve ilkelerini araştırır. Temel sorular: Varlık nedir? Tek mi çok mu? Değişen mi değişmeyen mi? İdealizm (Platon: gerçeklik idealar), Materyalizm (varlık=maddeler), Düalizm (ikisi de var).'),
      sec('Nasıl Öğrenilir?', 'Varlık görüşlerini "tek mi çok mu" ekseninde sırala: Monizm (tek kök), Düalizm (iki kök), Plüralizm (çok kök).'),
      sec('Sınavda Dikkat', 'Platon ideacı, Aristoteles hem ideacı hem ampirik. Materyalizm varlığı maddeye indirger, idealizm ruha/fikre.'),
    ],
    keyPoints: ['Ontoloji = varlık felsefesi', 'İdealizm: gerçeklik idealar', 'Materyalizm: varlık = madde', 'Düalizm: iki kök'],
    commonMistakes: ['Varlık görüşlerini yanlış sınıfa atfetmek', 'İdealizm ile materyalizmi karıştırmak'],
  },
  {
    keywords: ['etik', 'ahlak', 'iyi', 'kotu', 'erdem'],
    subject: 'Felsefe',
    title: 'Ahlak Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Etik iyi-kötü, doğru-yanlış davranışları inceler. Ahlak değerlerinin kaynağı: Tanrı (heteronom), toplumsal sözleşme (Hobbes, Rousseau), akıl (Kant), duygu (Hume), erdem (Aristoteles).'),
      sec('Nasıl Öğrenilir?', 'Ahlak anlayışlarını "neyin kaynağı" ekseninde sırala: Tanrı (heteronom), akıl (Kant), duygu (Hume), erdem (Aristoteles), toplumsal sözleşme (Rousseau).'),
      sec('Sınavda Dikkat', 'Kant\'ın "kategorik imperatif"i: eylem evrensel yasa olabilecek ilkeye uymalı. Utilitarizm: en çok mutluluk (Bentham, Mill).'),
    ],
    keyPoints: ['Etik = ahlak felsefesi', 'Kant: kategorik imperatif', 'Utilitarizm: en çok mutluluk', 'Aristoteles: erdem = altın orta'],
    commonMistakes: ['Ahlak anlayışlarını yanlış kişiye atfetmek', 'Kant\'ın ahlakını utilitarizm sanmak'],
  },
  {
    keywords: ['mantik', 'akil yurutme', 'tümdengelim', 'tümevarim'],
    subject: 'Felsefe',
    title: 'Mantık',
    sections: [
      sec('Ne Nedir?', 'Mantık doğru akıl yürütme kurallarını inceler. Tümdengelim: genelden özele ("Bütün insanlar ölümlü, Sokrates insan → Sokrates ölümlü"). Tümevarım: özelden genele ("Gördüğüm tüm kuzgunlar siyah → tüm kuzgunlar siyah").'),
      sec('Nasıl Öğrenilir?', 'Akıl yürütme türlerini "yön" ile öğren: tümdengelim (genel→özel), tümevarım (özel→genel). Analoji: benzeyen→benzeyen.'),
      sec('Sınavda Dikkat', 'Tümdengelim kesin (dedüktif), tümevarım olasılıksal (indüktif). Syllogism: iki öncülden sonuç.'),
    ],
    keyPoints: ['Tümdengelim: genel→özel', 'Tümevarım: özel→genel', 'Analoji: benzeyen→benzeyen', 'Dedüktif = kesin, indüktif = olası'],
    commonMistakes: ['Tümdengelim ile tümevarımı karıştırmak', 'Akıl yürütme türlerini yanlış örneklemeye çalışmak'],
  },
  {
    keywords: ['descartes', 'platon', 'kant', 'filozof'],
    subject: 'Felsefe',
    title: 'Filozoflar ve Görüşleri',
    sections: [
      sec('Ne Nedir?', 'Descartes: "Düşünüyorum, öyleyse varım" (Cogito), metodik şüphe. Platon: idealar dünyası, ruhun ölümsüzlüğü. Aristoteles: erdem = altın orta, ampirik gözlem. Kant: kategorik imperatif, akıl+deney. Nietzsche: güç istenci, değerlerin yeniden değerlendirilmesi.'),
      sec('Nasıl Öğrenilir?', 'Her filozofu "ne savundu" ekseninde öğren: Descartes (şüphe→kesin bilgi), Platon (idealar), Kant (ahlak+bilgi), Nietzsche (güç).'),
      sec('Sınavda Dikkat', 'Descartes "Cogito"yu "her şeyden şüphelen" bağlamında savunur. Kant\'ın ahlakı "niyet"e dayanır, utilitarizm "sonuç"a.'),
    ],
    keyPoints: ['Descartes: Cogito', 'Platon: idealar', 'Aristoteles: altın orta', 'Kant: kategorik imperatif'],
    commonMistakes: ['Filozofları yanlış görüşe atfetmek', 'Descartes\'in şüphe yöntemini unutmak'],
  },
  // ==================== DİN ====================
  {
    keywords: ['islam', 'sehadet', 'iman', 'allah'],
    subject: 'Din',
    title: 'İslam\'ın Temelleri',
    sections: [
      sec('Ne Nedir?', 'İslam\'ın beş şartı: şehadet (iman), namaz, oruç, zekât, hac. İman\'ın altı esası: Allah\'a, meleklere, kitaplara, peygamberlere, ahirete, kadere iman. Kelime-i şehadet: "Allah\'tan başka ilah yoktur, Muhammed O\'nun elçisidir."'),
      sec('Nasıl Öğrenilir?', 'Beş şartı ve altı esası ayrı ayrı ezberle. Şehadet = inanç, diğer dördü = ibadet.'),
      sec('Sınavda Dikkat', 'Beş şart sırasıyla: şehadet, namaz, oruç, zekât, hac. İman\'ın altı esası ayrı bir listedir — karıştırma.'),
    ],
    keyPoints: ['Beş şart: şehadet→namaz→oruç→zekât→hac', 'İman\'ın altı esası', 'Kelime-i şehadet', 'İbadet ≠ inanç'],
    commonMistakes: ['Beş şart ile iman\'ın altı esasını karıştırmak', 'Namaz/ibadet sayısını unutmak'],
  },
  {
    keywords: ['namaz', 'ibadet', 'bes vakit'],
    subject: 'Din',
    title: 'Namaz ve İbadet',
    sections: [
      sec('Ne Nedir?', 'Namaz günde beş vakit farzdır: sabah, öğle, ikindi, akşam, yatsı. Namazın farzları: kıbleye yönelmek, tekbir, rükû, secde, oturuş, selam. Cuma namazı cuma günü öğle yerine kılınır (farz).'),
      sec('Nasıl Öğrenilir?', 'Beş vakit namazı sırasıyla ezberle: sabah (güneş doğunca), öğle (güneş tam tepedeyken), ikindi (güneş batarken), akşam (gün batımında), yatsı (gece).'),
      sec('Sınavda Dikkat', 'Namaz farz, cemaatle kılmak mendup (sevap). Namaz kılmak için abdest şarttır. Cuma namazı yalnızca erkekler için farzdır.'),
    ],
    keyPoints: ['Beş vakit: sabah, öğle, ikindi, akşam, yatsı', 'Farzlar: kıble, tekbir, rükû, secde, selam', 'Abdest şart', 'Cuma namazı öğle yerine'],
    commonMistakes: ['Beş vakit sırasını unutmak', 'Farz ve mendup ayrımını bilmemek'],
  },
  {
    keywords: ['oruç', 'ramazan', 'hac', 'zekat'],
    subject: 'Din',
    title: 'Oruç, Zekât ve Hac',
    sections: [
      sec('Ne Nedir?', 'Oruç: Ramazan ayında imsakten iftara kadar yemeyi/içmeyi bırakmak (farz). Zekât: belirli nisap üzerindeki malların bir kısmını fakirlere vermek (farz). Hac: Mekke\'deki Kâbe\'yi ziyaret etme, yılın belirli günlerinde (Zilhicce) (farz, gücü yeten için).'),
      sec('Nasıl Öğrenilir?', 'Üç ibadeti "ne zaman/nasıl" diye öğren: oruç→Ramazan, zekât→yılda bir (mali yıl), hac→Zilhicce ayı.'),
      sec('Sınavda Dikkat', 'Oruç farz, hac farz (gücü yeten için), zekât farz. Üçü de İslam\'ın beş şartından üçüdür.'),
    ],
    keyPoints: ['Oruç: Ramazan', 'Zekât: mali yıl', 'Hac: Zilhicce', 'Üçü de farz'],
    commonMistakes: ['İbadet zamanlarını karıştırmak', 'Farz/mendup ayrımını bilmemek'],
  },
  {
    keywords: ['peygamber', 'hz muhammed', 'siyer', 'vahiy'],
    subject: 'Din',
    title: 'Hz. Muhammed ve Siyer',
    sections: [
      sec('Ne Nedir?', 'Hz. Muhammed 570\'te Mekke\'de doğdu, 610\'da ilk vahiy geldi (Hira Mağarası), 622\'de Medine\'ye hicret etti, 632\'de vefat etti. İlk vahiy: "İkra" (Oku). Siyer: peygamberin hayatı ve örnekliği.'),
      sec('Nasıl Öğrenilir?', 'Hayatı kronolojik sırala: doğum (570 Mekke) → ilk vahiy (610) → hicret (622 Medine) → vefat (632). Her olayın "neden önemli" olduğunu öğren.'),
      sec('Sınavda Dikkat', '570 = doğum, 610 = ilk vahiy, 622 = hicret, 632 = vefat. Bu dört tarihi karıştırma. Hira Mağarası = ilk vahiy yeri.'),
    ],
    keyPoints: ['570: doğum (Mekke)', '610: ilk vahiy', '622: hicret (Medine)', '632: vefat'],
    commonMistakes: ['Hayat kronolojisini karıştırmak', 'İlk vahiy yerini unutmak'],
  },
  {
    keywords: ['kuran', 'ayet', 'sure'],
    subject: 'Din',
    title: 'Kur\'an-ı Kerim',
    sections: [
      sec('Ne Nedir?', 'Kur\'an-ı Kerim: Allah\'ın Hz. Muhammed\'e gönderdiği son ilahi kitap. 114 sureden oluşur. İlk inen sure: Alak ("İkra"). Son sure: Nas. Kur\'an\'ın ana konuları: inanç, ibadet, ahlak, hukuk, kıssalar.'),
      sec('Nasıl Öğrenilir?', 'Kur\'an\'ı "son kitap" olarak düşün: önceki kitaplar (Tevrat, İncil, Zebur) Hz. Musa, İsa, Davut\'a gelmişti, Kur\'an Hz. Muhammed\'e geldi.'),
      sec('Sınavda Dikkat', 'İlk sure Alak, son sure Nas. Kur\'an\'da 114 sure, ~6000 ayet. Ezberlenen sureler: Fatiha, İhlas, Felak, Nas.'),
    ],
    keyPoints: ['114 sure', 'İlk sure: Alak', 'Son sure: Nas', 'Son ilahi kitap'],
    commonMistakes: ['İlk ve son sureyi karıştırmak', 'Kur\'an\'ı önceki kitaplarla karıştırmak'],
  },

  // ==================== MATEMATİK — GENİŞLETME ====================
  {
    keywords: ['permütasyon', 'dizilim', 'siralama', 'faktoriyel'],
    subject: 'Matematik',
    title: 'Permütasyon ve Kombinasyon',
    sections: [
      sec('Ne Nedir?', 'Permütasyon: sıralama önemli — n farklı elemanın dizilimi n!. Kombinasyon: seçim önemli, sıra önemsiz — C(n,r) = n!/(r!(n−r)!). Tekrarlı permütasyonda n!/(n₁!n₂!...nₖ!) kullanılır.'),
      sec('Nasıl Öğrenilir?', 'Önce "sıra önemli mi?" sorusunu sor: diziliyorsa permütasyon, seçiliyorsa kombinasyon. "En az/bir" ifadelerinde tümleyen kullan.'),
      sec('Sınavda Dikkat', 'C(n,r) = C(n,n−r). Permütasyonda tekrarlı eleman varsa böl; kombinasyonda sıra karıştırma.'),
    ],
    keyPoints: ['n! = permütasyon', 'C(n,r) = kombinasyon', 'C(n,r)=C(n,n−r)', 'Tekrarlı: n!/(n₁!n₂!...)'],
    commonMistakes: ['Permütasyon ile kombinasyonu karıştırmak', 'Tekrarlı elemanları hesaba katmamak'],
  },
  {
    keywords: ['parabol', 'ikinci derece', 'vertex', 'tepe'],
    subject: 'Matematik',
    title: 'Parabol ve İkinci Derece Denklemler',
    sections: [
      sec('Ne Nedir?', 'Parabol y = ax²+bx+c şeklindedir; tepe noktası x = −b/(2a). Diskriminant Δ = b²−4ac: Δ>0 iki kök, Δ=0 tek kök, Δ<0 gerçek kök yok. Parabolun kolları a>0 ise yukarı, a<0 ise aşağı açılır.'),
      sec('Nasıl Öğrenilir?', 'Tepe formülünü ezberle, sonra Δ ile kök sayısını belirle. Parabolun maksimum/minimum değeri tepe noktasındadır.'),
      sec('Sınavda Dikkat', 'Δ = 0 → tepe x-eksenine değiyor. Δ < 0 → parabol x-ekseniyle kesişmiyor. a işareti kolların yönünü belirler.'),
    ],
    keyPoints: ['Tepe x = −b/(2a)', 'Δ = b²−4ac', 'Δ>0: 2 kök, Δ=0: 1 kök, Δ<0: kök yok', 'a>0: yukarı, a<0: aşağı'],
    commonMistakes: ['Tepe formülünde işaret hatası', 'Δ yorumunu yanlış yapmak'],
  },
  {
    keywords: ['karmaşik', 'karmaşık', 'sanal birim'],
    subject: 'Matematik',
    title: 'Karmaşık Sayılar',
    sections: [
      sec('Ne Nedir?', 'Karmaşık sayı z = a + bi (a: reel, b: sanal kısım, i² = −1). Eşlenik: z̄ = a − bi. Modül: |z| = √(a²+b²). Toplama/çarpma normal cebir kurallarıyla; i² = −1 kuralını unutma.'),
      sec('Nasıl Öğrenilir?', 'i² = −1\'i otomatikleştir. Eşlenik çarpımı z·z̄ = |z|²\'yi bölme işlemlerinde kullan.'),
      sec('Sınavda Dikkat', 'z·z̄ = |z|² (modülün karesi). i³ = −i, i⁴ = 1 periyodik döngüsü kullan.'),
    ],
    keyPoints: ['z = a + bi', 'i² = −1', 'z·z̄ = |z|²', 'i⁴ = 1'],
    commonMistakes: ['i² = +1 sanmak', 'Eşlenik kavramını karıştırmak'],
  },
  {
    keywords: ['polinom', 'bolme', 'kalan', 'horner'],
    subject: 'Matematik',
    title: 'Polinomlar',
    sections: [
      sec('Ne Nedir?', 'Polinom: terimlerin toplamı. Derece: en yüksek kuvvet. Kalan teoremi: P(x)\'(x−a) ile bölmenin kalanı P(a). Çarpan teoremi: P(a)=0 ise (x−a) çarpandır. Horner şeması bölmeyi hızlandırır.'),
      sec('Nasıl Öğrenilir?', 'Kalan teoremi her zaman uygulanabilir: böleni sıfır yapan değeri (x−a=0 → x=a) polinoma koy. Horner\'ı ayrı pratik yap.'),
      sec('Sınavda Dikkat', 'P(x) = Q(x)·(x−a) + R ise P(a) = R. Polinom eşitliğinde katsayıları karşılaştır.'),
    ],
    keyPoints: ['Derece = en büyük kuvvet', 'Kalan: P(a)', 'Çarpan: P(a)=0', 'Horner: hızlı bölme'],
    commonMistakes: ['Kalan ile çarpan teoremini karıştırmak', 'Bölenin kökünü yanlış bulmak'],
  },
  {
    keywords: ['dizi', 'geometrik', 'arithmetic', 'seri'],
    subject: 'Matematik',
    title: 'Diziler ve Seriler',
    sections: [
      sec('Ne Nedir?', 'Aritmetik dizi: sabit fark r (aₙ = a₁+(n−1)r). Geometrik dizi: sabit oran q (aₙ = a₁·qⁿ⁻¹). Seri: dizinin terimlerinin toplamı. Sonlu seri Sₙ = n(a₁+aₙ)/2 (aritmetik).'),
      sec('Nasıl Öğrenilir?', 'Dizinin tipini belirle: ardışık terim farkları eşitse aritmetik, oranları eşitse geometrik.'),
      sec('Sınavda Dikkat', 'Sonsuz geometrik seri: |q|<1 ise S = a₁/(1−q). |q|≥1 ise seri yakınsak değildir.'),
    ],
    keyPoints: ['Aritmetik: aₙ = a₁+(n−1)r', 'Geometrik: aₙ = a₁·qⁿ⁻¹', 'Seri toplamı: n(a₁+aₙ)/2', 'Sonsuz seri: |q|<1'],
    commonMistakes: ['Aritmetik ile geometrik diziyi karıştırmak', 'Sonsuz seri yakınsaklık koşulunu unutmak'],
  },

  // ==================== GEOMETRİ — GENİŞLETME ====================
  {
    keywords: ['ucgen cesitleri', 'eskenar', 'ikizkenar', 'cesitkenar'],
    subject: 'Geometri',
    title: 'Üçgen Çeşitleri',
    sections: [
      sec('Ne Nedir?', 'Eşkenar: 3 eşit kenar+açı (her açı 60°). İkizkenar: 2 eşit kenar, taban açıları eşit. Çeşitkenar: tüm kenarlar farklı. Dik: bir açı 90°. Dar: tüm açılar <90°. Geniş: bir açı >90°.'),
      sec('Nasıl Öğrenilir?', 'Üçgeni açılara ve kenarlara göre sınıflandır: eşkenar→ikizkenar→çeşitkenar; dar→dik→geniş.'),
      sec('Sınavda Dikkat', 'Eşkenar üçgende yükseklik = kenar·√3/2, alan = kenar²·√3/4. İkizkenarda tabana ait yükseklik simetri eksenidir.'),
    ],
    keyPoints: ['Eşkenar: 60°-60°-60°', 'İkizkenar: 2 eşit kenar', 'Dik: 90°', 'Geniş: >90°'],
    commonMistakes: ['Üçgen sınıflandırmasını karıştırmak', 'Eşkenar üçgen formüllerini unutmak'],
  },
  {
    keywords: ['kure', 'yuzey alani', 'hacim'],
    subject: 'Geometri',
    title: 'Küre ve Küresel Cisimler',
    sections: [
      sec('Ne Nedir?', 'Küre: tüm noktaları merkeze eşit uzaklıkta olan cisim. Yüzey alanı S = 4πr², hacim V = 4πr³/3. Yarım kürenin toplam yüzeyi: eğri yüzey 2πr² + düz taban πr² = 3πr².'),
      sec('Nasıl Öğrenilir?', 'Küre formüllerini ezberle: S=4πr², V=4πr³/3. Yarım küre için eğri yüzey 2πr², taban πr².'),
      sec('Sınavda Dikkat', 'Küre dilimi ve kuşağı sorularında formülleri dikkatli uygula; birimleri kontrol et.'),
    ],
    keyPoints: ['Küre S = 4πr²', 'Küre V = 4πr³/3', 'Yarım küre eğri yüzey = 2πr²', 'Taban = πr²'],
    commonMistakes: ['Küre ile çember formüllerini karıştırmak', 'Yarım küre yüzey alanını yanlış hesaplamak'],
  },
  {
    keywords: ['silindir', 'konik', 'prizma'],
    subject: 'Geometri',
    title: 'Silindir ve Prizmalar',
    sections: [
      sec('Ne Nedir?', 'Silindir: iki paralel daire taban + eğri yüzey. V = πr²h, S = 2πr(r+h). Dikdörtgenler prizması: 6 dikdörtgen yüz, V = abc, S = 2(ab+ac+bc). Üçgen prizma: 2 üçgen + 3 dikdörtgen yüz.'),
      sec('Nasıl Öğrenilir?', 'Hacim formüllerini ezberle, yüzey alanını "tüm yüzleri hesapla" diye düşün. Silindirde taban çevresi 2πr, yüksekliği h.'),
      sec('Sınavda Dikkat', 'Silindir yüzey alanı = 2 taban + eğri yüzey = 2πr² + 2πrh = 2πr(r+h). Birimleri kontrol et.'),
    ],
    keyPoints: ['Silindir V = πr²h', 'Silindir S = 2πr(r+h)', 'Prizma V = taban alanı × yükseklik', 'Koni V = πr²h/3'],
    commonMistakes: ['Silindir yüzey alanında tabanları unutmak', 'Prizma hacminde taban alanını yanlış almak'],
  },
  {
    keywords: ['cember', 'kirişik', 'uzunluk', 'cevre açısı'],
    subject: 'Geometri',
    title: 'Çemberde Açılar ve Uzunluklar',
    sections: [
      sec('Ne Nedir?', 'Merkez açı = yay ölçüsü. Çevre açı = merkez açının yarısı. Aynı yayı gören çevre açılar eşittir. Teğet yarıçapa diktir (90°). Kiriş-kiriş açı = (yay₁+yay₂)/2. Çemberin çevresi 2πr, alanı πr².'),
      sec('Nasıl Öğrenilir?', 'Her açı tipini bir yay ile ilişkilendir: merkez açı yayına eşit, çevre açı yarısı, teğet dik, kirişik açı yayların ortalaması.'),
      sec('Sınavda Dikkat', 'Teğet-çap üçgeninde Pisagor kullan: teğet noktası T, merkez O, dış nokta P ise OP² = OT² + PT² (dik üçgen).'),
    ],
    keyPoints: ['Merkez açı = yay ölçüsü', 'Çevre açı = merkez/2', 'Teğet ⊥ yarıçap', 'Kiriş-kiriş = (yay₁+yay₂)/2'],
    commonMistakes: ['Çevre açıyı merkez açı sanmak', 'Teğetin yarıçapa dik olduğunu unutmak'],
  },
  {
    keywords: ['analitik geometri', 'dogru denklemi', 'egim'],
    subject: 'Geometri',
    title: 'Doğru Denklemi ve Analitik Geometri',
    sections: [
      sec('Ne Nedir?', 'Doğru denklemi: ax + by + c = 0 (genel) veya y = mx + n (eğim-kesim). Eğim m = (y₂−y₁)/(x₂−x₁). Paralel doğrular: m₁ = m₂. Dik doğrular: m₁·m₂ = −1. Orta nokta: ((x₁+x₂)/2, (y₁+y₂)/2).'),
      sec('Nasıl Öğrenilir?', 'Eğim formülünü ezberle, sonra paralel/dik koşullarını uygula. İki nokta veriliyorsa önce eğimi bul, sonra denklemi kur.'),
      sec('Sınavda Dikkat', 'Dik doğrularda m₁·m₂ = −1 (eğimin çarpımı −1). Paralel doğrularda eğimler eşittir.'),
    ],
    keyPoints: ['y = mx + n', 'Eğim = Δy/Δx', 'Paralel: m₁=m₂', 'Dik: m₁·m₂=−1'],
    commonMistakes: ['Eğim formülünde Δx/Δy\'yi karıştırmak', 'Dik doğrularda çarpımı +1 sanmak'],
  },

  // ==================== FİZİK — GENİŞLETME ====================
  {
    keywords: ['serbest dusme', 'yer cekimi', 'hiz', 'ivme'],
    subject: 'Fizik',
    title: 'Serbest Düşme',
    sections: [
      sec('Ne Nedir?', 'Serbest düşme: yalnızca yerçekimi ivmesi (g≈10 m/s²) etkisiyle düşen cismin hareketi. Başlangıç hızı 0 varsayılırsa: v = gt, h = gt²/2, v² = 2gh. Hava direnci ihmal edilir.'),
      sec('Nasıl Öğrenilir?', 'Serbest düşmeyi "ivmeli hareket" olarak düşün: v₀=0, a=g. İki formül yeter: v=gt ve h=gt²/2.'),
      sec('Sınavda Dikkat', 'Aynı anda bırakılan iki cisim (kuş tüyü hariç, hava direnci yoksa) aynı anda yere düşer — kütle farkı hızlandırmaz.'),
    ],
    keyPoints: ['v = gt', 'h = gt²/2', 'v² = 2gh', 'g ≈ 10 m/s²'],
    commonMistakes: ['Kütleye bağlı sanmak', 'Başlangıç hızını 0 varsaymamak'],
  },
  {
    keywords: ['manyetizma', 'manyetik alan', 'fleming'],
    subject: 'Fizik',
    title: 'Manyetizma',
    sections: [
      sec('Ne Nedir?', 'Manyetik alan B (tesla). Akım taşıyan telin etrafında dairesel manyetik alan oluşur. Manyetik kuvvet F = qvB·sinθ. Manyetik akı Φ = B·A·cosθ. Elektromanyetik indüksiyon: değişen manyetik akı EMK üretir (Faraday).'),
      sec('Nasıl Öğrenilir?', 'Fleming\'in sağ/sol el kurallarını öğren: sağ el = akım→manyetik alan, sol el = manyetik kuvvet yönü.'),
      sec('Sınavda Dikkat', 'Manyetik kuvvet hıza dik olduğunda iş yapmaz (F⊥v). Yüklü parçacık manyetik alana dik girerse dairesel hareket yapar.'),
    ],
    keyPoints: ['F = qvB·sinθ', 'Φ = B·A·cosθ', 'Faraday: değişen akı → EMK', 'Manyetik kuvvet iş yapmaz'],
    commonMistakes: ['Manyetik kuvvetin iş yaptığını sanmak', 'Fleming kurallarını karıştırmak'],
  },
  {
    keywords: ['hal degisimi', 'erime', 'donma', 'buharlasima'],
    subject: 'Fizik',
    title: 'Hal Değişimi',
    sections: [
      sec('Ne Nedir?', 'Hal değişimi: katı↔sıvı (erime/donma), sıvı↔gaz (buharlaşma/yoğuşma), katı↔gaz (kudurma). Erime ve kaynama noktalarında sıcaklık sabittir; ısı faz değişimi için harcanır.'),
      sec('Nasıl Öğrenilir?', 'Her hal değişiminin "ısı alır mı verir mi" olduğunu öğren: erime/buharlaşma/kudurma ısı alır, donma/yoğuşma/kırağılanma ısı verir.'),
      sec('Sınavda Dikkat', 'Buz erirken sıcaklık 0°C\'de sabit kalır; tüm ısı erime ısısına gider. Buharlaşma her sıcaklıkta olur, kaynama belirli sıcaklıkta.'),
    ],
    keyPoints: ['Erime: katı→sıvı, ısı alır', 'Buharlaşma: sıvı→gaz, ısı alır', 'Yoğuşma: gaz→sıvı, ısı verir', 'Sıcaklık faz değişiminde sabit'],
    commonMistakes: ['Buzun erirken ısındığını sanmak', 'Buharlaşma ile kaynamayı karıştırmak'],
  },
  {
    keywords: ['basinc', 'pascal', 'hidrolik', 'akiskan'],
    subject: 'Fizik',
    title: 'Basınç ve Akışkanlar',
    sections: [
      sec('Ne Nedir?', 'Katı basıncı P = F/S. Sıvı basıncı P = h·d·g (derinlik×yoğunluk×g). Pascal: kapalı sıvıda basınç her yöne eşit iletilir. Bernoulli: akışkan hızı artarsa basınç düşer. Kaldırma kuvveti = cismin ağırlığı (yüzerse).'),
      sec('Nasıl Öğrenilir?', 'Basınç formüllerini "neyi bulacağım?" sorusuyla seç. Pascal prensibi hidrolik pres/frenlerde, Bernoulli uçak kanadında kullanılır.'),
      sec('Sınavda Dikkat', 'Sıvı basıncı kap şekline değil derinliğe bağlıdır. Aynı derinlikte yoğunluk arttıkça basınç artar.'),
    ],
    keyPoints: ['P = F/S (katı)', 'P = h·d·g (sıvı)', 'Pascal: her yöne eşit', 'Bernoulli: hız↑ basınç↓'],
    commonMistakes: ['Sıvı basıncını kabın şekline bağlamak', 'Bernoulli prensibini yanlış uygulamak'],
  },
  {
    keywords: ['dalga', 'girisim', 'kirilma', 'doppler'],
    subject: 'Fizik',
    title: 'Dalga Olayları',
    sections: [
      sec('Ne Nedir?', 'Girişim: iki dalganın üst üste binmesi (yıkıcı + yapıcı). Kırınım: dalganın engelden sonra yayılması (açıklık ~ dalga boyu ise belirgin). Doppler etkisi: kaynak/hızlı hareket frekansı değiştirir. Polarizasyon: enine dalgaların titreşim düzlemi.'),
      sec('Nasıl Öğrenilir?', 'Girişim deseninde karanlık çizgiler faz farkı π (ters faz), aydınlık çizgiler faz farkı 2π (eş faz) koşulunu kullan.'),
      sec('Sınavda Dikkat', 'Doppler\'de yaklaşan kaynak frekansı artar (yüksek ton), uzaklaşan azalır (bas ton). Ambulans sireni örneği.'),
    ],
    keyPoints: ['Girişim: faz farkı', 'Kırınım: açıklık ~ λ', 'Doppler: frekans değişimi', 'Polarizasyon: enine dalga'],
    commonMistakes: ['Girişim ve kırınımı karıştırmak', 'Doppler etkisinin yönünü unutmak'],
  },

  // ==================== KİMYA — GENİŞLETME ====================
  {
    keywords: ['iyonik yaricapi', 'iyonlasma', 'periyot', 'trend'],
    subject: 'Kimya',
    title: 'Periyodik Trendler',
    sections: [
      sec('Ne Nedir?', 'Aynı grupta (yukarıdan aşağı): atom yarıçapı artar, iyonlaşma enerjisi azalır, metalik özellik artar. Aynı periyotta (soldan sağa): atom yarıçapı azalır, iyonlaşma enerjisi artar, ametal özellik artar. Elektron affinity sağ üstte en yüksektir.'),
      sec('Nasıl Öğrenilir?', 'Trendleri "çekirdek çekimi vs elektron kabuğu" ekseninde düşün: aynı grupta yeni kabuk eklenir (yarıçap↑), aynı periyotta aynı kabuk + artan çekim (yarıçap↓).'),
      sec('Sınavda Dikkat', 'İstisnalar: B ve N\'de elektron düzeni tam dolu/yarı dolu olmadığı için trendler sapabilir.'),
    ],
    keyPoints: ['Grup↓: yarıçap↑, İE↓', 'Periyot→: yarıçap↓, İE↑', 'Soygazlar: İE en yüksek', 'Metal: sol-alt, ametal: sağ-üst'],
    commonMistakes: ['Trend yönlerini karıştırmak', 'İstisnaları (B, N) bilmemek'],
  },
  {
    keywords: ['tepkime hızı', 'katalizor', 'aktivasyon enerjisi'],
    subject: 'Kimya',
    title: 'Tepkime Hızı',
    sections: [
      sec('Ne Nedir?', 'Tepkime hızı = tepkimeye giren maddenin derişiminin zamanla değişimi. Hızı artıranlar: sıcaklık↑, derişim↑, basınç↑ (gaz), yüzey alanı↑, katalizör. Katalizör aktivasyon enerjisini düşürür, dengeyi değiştirmez.'),
      sec('Nasıl Öğrenilir?', 'Çarpışma teorisiyle düşün: sıcaklık artarsa kinetik enerji↑, çarpışma sıklığı ve enerjisi↑ → hız↑. Katalizör alternatif yol açar.'),
      sec('Sınavda Dikkat', 'Katalizör tepkimenin hızını artırır ama denge sabitini değiştirmez. Geri tepkimeyi de aynı oranda hızlandırır.'),
    ],
    keyPoints: ['Hız↑: sıcaklık, derişim, basınç, yüzey', 'Katalizör: Eₐ düşürür', 'Dengeyi değiştirmez', 'Ters tepkimeyi de hızlandırır'],
    commonMistakes: ['Katalizörün dengeyi değiştirdiğini sanmak', 'Hız faktörlerini karıştırmak'],
  },
  {
    keywords: ['denge sabiti', 'le chatelier', 'tepkime'],
    subject: 'Kimya',
    title: 'Denge Sabiti ve Le Chatelier',
    sections: [
      sec('Ne Nedir?', 'Denge sabiti K = [ürünler]^ Katsayı / [tepkenler]^ katsayı. Le Chatelier: dengeyi bozan etkiye sistem karşı tepki verir. Basınç↑ → gaz molü az olan tarafa, sıcaklık↑ → ısı yutan tarafa (endotermikse ürünlere), derişim↑ → tepkime o yöne.'),
      sec('Nasıl Öğrenilir?', 'Her değişken için "sistem ne yapar" sorusunu sor: basınç artarsa hacim küçülür (az gaz molü), sıcaklık artarsa ısı yutulur (endotermik yön).'),
      sec('Sınavda Dikkat', 'K > 1 → ürünler lehine, K < 1 → tepkenler lehine. Saf katı/sıvı denge ifadesinde yer almaz.'),
    ],
    keyPoints: ['K = ürün/tepken', 'K>1: ürün lehine', 'Saf katı/sıvı: dengeye girmez', 'Katalizör: dengeyi değiştirmez'],
    commonMistakes: ['K yorumunu ters çevirmek', 'Saf fazların dengeye girdiğini sanmak'],
  },
  {
    keywords: ['organik', 'ester', 'aldehit', 'keton', 'amin'],
    subject: 'Kimya',
    title: 'Fonksiyonel Gruplar',
    sections: [
      sec('Ne Nedir?', 'Alkol: −OH. Aldehit: −CHO. Keton: C=O (içte). Karboksilik asit: −COOH. Ester: −COO− (asit+alkol). Amin: −NH₂. Eter: R−O−R. Fonksiyonel grup molekülün kimyasal özelliklerini belirler.'),
      sec('Nasıl Öğrenilir?', 'Her grubu bir "tanıma" ile öğren: −OH varsa alkol, −COOH varsa asit, −COO− varsa ester. Yapıyı gör, grubu adlandır.'),
      sec('Sınavda Dikkat', 'Esterler meyve kokularının kaynağıdır. Karboksilik asitler −COOH grubunu taşır; −COO− esterlerde, −COOH asitlerde.'),
    ],
    keyPoints: ['−OH → alkol', '−CHO → aldehit', '−COOH → asit', '−COO− → ester', '−NH₂ → amin'],
    commonMistakes: ['Ester ile asidi karıştırmak', 'Aldehit ile ketonu ayıramamak'],
  },
  {
    keywords: ['radyoaktif', 'yari omur', 'alfa beta gama'],
    subject: 'Kimya',
    title: 'Radyoaktivite',
    sections: [
      sec('Ne Nedir?', 'Radyoaktif bozunma: alfa (⁴₂He, +2 yüklü, az nüfuz), beta (e⁻, orta nüfuz), gama (foton, en çok nüfuz). Yarı ömür: maddenin yarısının bozunması için geçen süre. Aktivite = bozunma hızı.'),
      sec('Nasıl Öğrenilir?', 'Her ışınımın "nüfuz ve iyonlaştırma" gücünü öğren: alfa kalın kağıtla durdurulur, beta alüminyumla, gama kurşun+betonla. Yarı ömür formülü: kalan = başlangıç·(1/2)^(t/T).'),
      sec('Sınavda Dikkat', 'Yarı ömür hesaplarında t/T\'yi bul, 2\'nin kuvvetini al. Alfa bozunmasında kütle −4, atom numarası −2.'),
    ],
    keyPoints: ['Alfa: +2, az nüfuz', 'Beta: e⁻, orta', 'Gama: foton, çok nüfuz', 'Yarı ömür: t/T kuvveti'],
    commonMistakes: ['Işınımların nüfuz güçlerini karıştırmak', 'Yarı ömür formülünü yanlış uygulamak'],
  },
  {
    keywords: ['aminoasit', 'protein', 'peptit', 'enzim'],
    subject: 'Kimya',
    title: 'Biyokimya: Proteinler ve Enzimler',
    sections: [
      sec('Ne Nedir?', 'Aminoasitler: amino (−NH₂) + karboksil (−COOH) + yan zincir. Peptit bağı: amino-asit karboksil grupları arasında. Proteinler: polipeptit zincirleri. Enzimler: protein yapılı biyolojik katalizörler; aktif bölge + substrat → ürün.'),
      sec('Nasıl Öğrenilir?', 'Aminoasit yapısını öğren: H₂N−CHR−COOH. Peptit bağı oluşumunu "su çıkması" olarak düşün (kondenzasyon).'),
      sec('Sınavda Dikkat', 'Enzimler sıcaklık ve pH\'a duyarlıdır (optimum noktalar). Denatürasyon: yapının bozulması, enzim çalışmaz.'),
    ],
    keyPoints: ['Aminoasit: NH₂ + COOH + R', 'Peptit bağı: kondenzasyon', 'Enzim: protein katalizör', 'Denatürasyon: ısı/pH'],
    commonMistakes: ['Peptit bağı oluşumunu karıştırmak', 'Enzim ile substratı karıştırmak'],
  },

  // ==================== BİYOLOJİ — GENİŞLETME ====================
  {
    keywords: ['mitoz', 'mayoz', 'hücre bölünmesi'],
    subject: 'Biyoloji',
    title: 'Mitoz ve Mayoz',
    sections: [
      sec('Ne Nedir?', 'Mitoz: 1 hücre → 2 diploid (2n) hücre; büyüme, onarım, eşeysiz üreme. Mayoz: 1 diploid → 4 haploid (n) hücre; gamet üretimi, genetik çeşitlilik (crossing-over + bağımsız assortment).'),
      sec('Nasıl Öğrenilir?', 'Karşılaştır tablosu yap: mitoz (2n→2n, 2 hücre) vs mayoz (2n→n, 4 hücre). Mayozda crossing-over prophase I\'de olur.'),
      sec('Sınavda Dikkat', 'Mitozda kromozom sayısı sabit, mayozda yarıya iner. Crossing-over yalnızca mayozda. Bağımsız assortment metafaz I\'de.'),
    ],
    keyPoints: ['Mitoz: 2n→2n, 2 hücre', 'Mayoz: 2n→n, 4 hücre', 'Crossing-over: mayoz', 'Bağımsız assortment: metafaz I'],
    commonMistakes: ['Mitoz ve mayozu karıştırmak', 'Crossing-over\'ın hangi evrede olduğunu unutmak'],
  },
  {
    keywords: ['hormon', 'endokrin', 'insulin', 'glukagon'],
    subject: 'Biyoloji',
    title: 'Endokrin Sistem ve Hormonlar',
    sections: [
      sec('Ne Nedir?', 'Endokrin bezler kanala sahip değil, hormonları kana salar. Hipofiz (büyüme hormonu), tiroid (tiroksin), pankreas (insülin/glukagon), adrenal (adrenalin), gonadlar (öströjen/progesteron/testosteron).'),
      sec('Nasıl Öğrenilir?', 'Her bezin "hangi hormonu" ürettiğini ve "neyi düzenlediğini" eşleştir: insülin→kan şekeri↓, glukagon→kan şekeri↑, tiroksin→metabolizma.'),
      sec('Sınavda Dikkat', 'İnsülin ve glukagon antagonistiktir. Büyüme hormonu hipofizden, tiroksin tiroidden. Negatif geri besleme: hormon↑ → salgılayan bez baskılanır.'),
    ],
    keyPoints: ['İnsülin: şeker↓', 'Glukagon: şeker↑', 'Tiroksin: metabolizma', 'Adrenalin: savaş/kaç'],
    commonMistakes: ['İnsülin ile glukagonu karıştırmak', 'Bez-hormon eşleştirmesini unutmak'],
  },
  {
    keywords: ['bosaltim', 'bobrek', 'nefron', 'idrar'],
    subject: 'Biyoloji',
    title: 'Boşaltım Sistemi',
    sections: [
      sec('Ne Nedir?', 'Nefron: glomerül + Bowman kapsülü + tubüller. Filtrasyon (glomerülde), geri emilim (tubüllerde), salgılama. İdrar: su, üre, fazla iyonlar. Karaciğer: amonyak→üre dönüşümü. Akciğer: CO₂ atılımı.'),
      sec('Nasıl Öğrenilir?', 'Nefronun bölümlerini sırayla öğren: filtrasyon→geri emilim→salgılama→idrar. Glomerül filtresiprotein geçirmez (gözenekler küçük).'),
      sec('Sınavda Dikkat', 'Glomerül filtresinden büyük moleküller (protein, kan hücreleri) geçmez; glomerülonefritte protein idrarda görülür.'),
    ],
    keyPoints: ['Nefron = glomerül+tubül', 'Filtrasyon→geri emilim→salgılama', 'İdrar: su+üre+iyon', 'Akciğer de boşaltım yapar'],
    commonMistakes: ['Nefron bölümlerini karıştırmak', 'Filtrasyonda neyin geçtiğini yanlış bilmek'],
  },
  {
    keywords: ['ureme', 'döllenme', 'gamet', 'menstruasyon'],
    subject: 'Biyoloji',
    title: 'Üreme Sistemi',
    sections: [
      sec('Ne Nedir?', 'Döllenme: sperm+ovum→zigot (2n). Embriyo: rahimde gelişir. Plasenta: anne-bebek besin/oksijen alışverişi. Menstruasyon: yumurtlama sonrası gebelik olmazsa endometrium atılır. Ovulasyon: yumurtalıklardan ovum salınımı.'),
      sec('Nasıl Öğrenilir?', 'Üreme döngüsünü sırala: FSH→folikül→yumurta olgunlaşması, LH→yumurtlama, progesteron→endometrium kalınlaşması, menstruasyon→döngü başı.'),
      sec('Sınavda Dikkat', 'Plasenta hem besler hem hormon üretir (hCG, progesteron). Kordon kanı içerir, göbek kordonu kesilir.'),
    ],
    keyPoints: ['Döllenme: sperm+ovum→zigot', 'Plasenta: besin+oksijen', 'Ovulasyon: yumurta salınımı', 'Menstruasyon: gebelik yoksa'],
    commonMistakes: ['Üreme döngüsü hormonlarını karıştırmak', 'Plasenta işlevini bilmemek'],
  },
  {
    keywords: ['sinir', 'aksiyon potansiyeli', 'neurotransmitter', 'beyin'],
    subject: 'Biyoloji',
    title: 'Sinir İletimi ve Beyin',
    sections: [
      sec('Ne Nedir?', 'Aksiyon potansiyeli: Na⁺ kanalları açılır (depolarizasyon, +40mV), sonra K�^+ kanalları açılır (repolarizasyon). Nörotransmitterler: asetilkolin, dopamin, serotonin. Beyin: frontal (karar), temporal (işitsel), parietal (duyusal), oksipital (görsel).'),
      sec('Nasıl Öğrenilir?', 'İmpuls akışını sırala: dendrit→hücre gövdesi→akson→sinaps→nörotransmitter→sonraki dendrit. Miyelin kılıf impuls hızını artırır.'),
      sec('Sınavda Dikkat', 'Nörotransmitter eksikliği hastalık yapar: dopamin↓ → Parkinson, serotonin↓ → depresyon. Asetilkolin → Alzheimer.'),
    ],
    keyPoints: ['Depolarizasyon: Na⁺', 'Repolarizasyon: K⁺', 'Asetilkolin: kas', 'Dopamin: hareket'],
    commonMistakes: ['Na⁺ ve K⁺ rollerini karıştırmak', 'Nörotransmitter-hastalık eşleştirmesini unutmak'],
  },

  // ==================== EDEBİYAT — GENİŞLETME ====================
  {
    keywords: ['destan', 'epik', 'iliat', 'odyssey'],
    subject: 'Edebiyat',
    title: 'Destan ve Epik',
    sections: [
      sec('Ne Nedir?', 'Destan: kahramanlık ve milli olayları anlatan uzun nazım. İlyada (Troya Savaşı), Odisseia (Odysseus\'un dönüşü), Dede Korkut (Türk destanı), Manas (Kırgız destanı). Epik: destanın yazılı/modern hali.'),
      sec('Nasıl Öğrenilir?', 'Dünya destanlarını ve Türk destanlarını ayrı listele: İlyada/Odisseia (Yunan), Mahabharata/Ramayana (Hint), Manas (Kırgız), Dede Korkut (Türk), Kurtuluş Savaşı Destanı (modern).'),
      sec('Sınavda Dikkat', 'İlyada\'yı Homeros yazdı, Odisseia\'yı da Homeros\'a atfedilir. Dede Korkut destanı 15. yüzyıl Türk destanıdır.'),
    ],
    keyPoints: ['Destan = kahramanlık', 'İlyada: Troya', 'Odisseia: dönüş', 'Dede Korkut: Türk'],
    commonMistakes: ['Destan yazarlarını karıştırmak', 'Türk destanlarını dünya destanlarından ayıramamak'],
  },
  {
    keywords: ['sonnet', 'batı edebiyat', 'shakespeare'],
    subject: 'Edebiyat',
    title: 'Batı Edebiyatı ve Şekiller',
    sections: [
      sec('Ne Nedir?', 'Sonnet: 14 satır, İtalyan (Petrarca) veya İngiliz (Shakespeare) tipi. Rubai: 4 dize, aaxa uyak, Ömer Hayyam ünlü. Gazel: Türk divanında aşk şiiri. Batı edebiyatı: Dante (İlahi Komedya), Shakespeare (Hamlet), Goethe (Faust), Hugo (Sefiller).'),
      sec('Nasıl Öğrenilir?', 'Şekilleri satır sayısına göre öğren: sonnet 14, rubai 4, gazel ~5-15 beyit, mesnevi uzun. Yazar-eser eşleştirmesi yap.'),
      sec('Sınavda Dikkat', 'Shakespeare: Hamlet, Romeo ve Juliet, Othello, Macbeth. Goethe: Faust. Hugo: Sefiller, Notre-Dame\'un Kamburu.'),
    ],
    keyPoints: ['Sonnet: 14 satır', 'Rubai: 4 dize', 'Shakespeare: Hamlet', 'Goethe: Faust'],
    commonMistakes: ['Şekil satır sayılarını karıştırmak', 'Yazar-eser eşleştirmesini unutmak'],
  },
  {
    keywords: ['cumhuriyet', 'ikinci yeni', 'toplumcu'],
    subject: 'Edebiyat',
    title: 'Cumhuriyet Dönemi Akımları',
    sections: [
      sec('Ne Nedir?', 'Garip (1941): ölçü kırıldı, gündelik dil (Orhan Veli, Oktay Rifat, Melih Cevdet). İkinci Yeni (1950\'ler): soyut, imgeci, kapalı (Turgut Uyar, Edip Cansever). Toplumcu Gerçekçi: sosyal adalet temalı (Nazım Hikmet, Rıfat Ilgaz, Orhan Kemal).'),
      sec('Nasıl Öğrenilir?', 'Üç akımı "dil ve tema" ekseninde karşılaştır: Garip (gündelik+dil sade), İkinci Yeni (soyut+kapalı), Toplumcu (sosyal+gerçekçi).'),
      sec('Sınavda Dikkat', 'İkinci Yeni Garip\'e tepki olarak doğdu; daha kapalı ve soyut. Toplumcu Gerçekçi sol görüşlü yazarlar tarafından temsil edildi.'),
    ],
    keyPoints: ['Garip: gündelik dil', 'İkinci Yeni: soyut', 'Toplumcu: sosyal adalet', 'Nazım Hikmet: Toplumcu'],
    commonMistakes: ['Garip ile İkinci Yeni\'yi karıştırmak', 'Toplumcu Gerçekçi\'nin yazarlarını unutmak'],
  },
  {
    keywords: ['edebi terim', 'olcu', 'vezin', 'aruz'],
    subject: 'Edebiyat',
    title: 'Ölçü ve Uyak',
    sections: [
      sec('Ne Nedir?', 'Hece ölçüsü: hece sayısına dayanır (Türk edebiyatının yerli ölçüsü). Aruz ölçüsü: uzun-kısa hece kalıbı (Arapça kökenli, Divan edebiyatında). Serbest ölçü: ölçüsüz (Garip ile yaygınlaştı). Uyak: ses benzerliği (düz, zengin, yarım, tam).'),
      sec('Nasıl Öğrenilir?', 'Ölçüleri "nasıl sayılır" diye öğren: hece = hece sayısı, aruz = uzun/kısa hece kalıbı, serbest = serbest. Uyak türlerini ses benzerliğine göre ayır.'),
      sec('Sınavda Dikkat', 'Aruz ölçüsünde "açık" (kısa) ve "kapalı" (uzun) heceler kalıbı oluşturur. Hece ölçüsünde sadece hece sayısı önemli.'),
    ],
    keyPoints: ['Hece: hece sayısı', 'Aruz: uzun-kısa kalıp', 'Serbest: ölçüsüz', 'Uyak: ses benzerliği'],
    commonMistakes: ['Ölçüleri karıştırmak', 'Uyak türlerini ses benzerliğine göre ayıramamak'],
  },
  {
    keywords: ['edebi sanat', 'benzetme', 'istiare', 'kisi', 'telmih'],
    subject: 'Edebiyat',
    title: 'Edebi Sanatlar Detay',
    sections: [
      sec('Ne Nedir?', 'Benzetme (istiare değil): "gibi" ile kurulan karşılaştırma (4 unsur: benzeyen, benzetilen, benzeyen, benzeyen). İstiare (eğretileme): benzeyen veya benzetilenin düşmesi ("aslan"=yiğit). Teşhis (kişileştirme): doğaya insani özellik ("ağaç konuştu"). Cinas: aynı sesli farklı anlam. Telmih: bir kişiye/olaya gönderme.'),
      sec('Nasıl Öğrenilir?', 'Her sanatı bir örnekle öğren: "güneş gibi parladı"=benzetme, "aslan"=yiğit→istiare, "rüzgar fısıldadı"=teşhis, "Ey Selim"→telmih.'),
      sec('Sınavda Dikkat', 'İstiarede benzetilen düşer: "aslan" dediğinde gerçek aslan değil yiğit kastedilir. Benzetmede "gibi" kelimesi vardır, istiarede yoktur.'),
    ],
    keyPoints: ['Benzetme: "gibi"', 'İstiare: benzetilen düşer', 'Teşhis: doğaya insanilik', 'Telmih: gönderme'],
    commonMistakes: ['Benzetme ile istiareyi karıştırmak', 'Cinas ile telmihi ayıramamak'],
  },

  // ==================== TARİH — GENİŞLETME ====================
  {
    keywords: ['fetret', '1402', 'timur', 'ankara'],
    subject: 'Tarih',
    title: 'Fetret Devri',
    sections: [
      sec('Ne Nedir?', 'Fetret Devri (1402-1413): Ankara Savaşı\'nda Timur\'a yenilen Yıldırım Bayezid esir düştü; 11 yıl boyunca taht mücadelesi yaşandı. Çelebi Mehmet 1413\'te tahta çıktı ve devleti toparladı.'),
      sec('Nasıl Öğrenilir?', 'Fetret\'i "11 yıllık kraliyetsiz dönem" olarak düşün: Ankara Savaşı (1402) → Çelebi Mehmet tahta çıkışı (1413). Bu arada beylikler bağımsızlaştı.'),
      sec('Sınavda Dikkat', '1402 = Ankara Savaşı, 1413 = Çelebi Mehmet tahta çıkışı, 1453 = İstanbul fetih. Bu üç tarihi karıştırma.'),
    ],
    keyPoints: ['Fetret: 1402-1413', 'Ankara Savaşı: Yıldırım vs Timur', 'Çelebi Mehmet: 1413', 'Beylikler bağımsızlaştı'],
    commonMistakes: ['Fetret yıllarını karıştırmak', 'Ankara Savaşı\'nı fetih ile karıştırmak'],
  },
  {
    keywords: ['lale devri', 'avrupa', 'elçilik', '1718'],
    subject: 'Tarih',
    title: 'Lale Devri ve Batılılaşma',
    sections: [
      sec('Ne Nedir?', 'Lale Devri (1718-1730): III. Ahmed döneminde Nevşehirli Damat İbrahim Paşa\'nın vizirliğiyle başladı. Matbaa (İbrahim Müteferrika, 1727), ilk itfaiye, ilk sağlık kuruluşu, ilk kağıt para, çiçek aşısı. Sonunda Patrona Halil İsyanı ile sona erdi.'),
      sec('Nasıl Öğrenilir?', 'Lale Devri\'ni "Batılılaşmanın ilk adımı" olarak düşün: matbaa, itfaiye, sağlık, kağıt para — hepsi Batı\'dan alınan kurumlar.'),
      sec('Sınavda Dikkat', 'Matbaa 1727\'de kuruldu (İbrahim Müteferrika). Çiçek aşısı 1721\'de ilk kez uygulandı. Patrona Halil İsyanı 1730\'da Lale Devri\'ni bitirdi.'),
    ],
    keyPoints: ['Lale Devri: 1718-1730', 'Matbaa: 1727', 'İlk itfaiye, sağlık, kağıt para', 'Patrona Halil İsyanı: 1730'],
    commonMistakes: ['Lale Devri\'nin Batılılaşma yönünü bilmemek', 'Matbaa yılını unutmak'],
  },
  {
    keywords: ['mesrutiyet', 'i. mesrutiyet', 'ii. mesrutiyet', 'kanuni esasi'],
    subject: 'Tarih',
    title: 'Meşrutiyet Dönemleri',
    sections: [
      sec('Ne Nedir?', 'I. Meşrutiyet (1876): Kanun-i Esasi ile ilk anayasa, II. Abdülhamid tahta çıktı, Mebusan Meclisi açıldı (kısa sürdü). II. Meşrutiyet (1908): II. Abdülhamid\'in baskısından sonra yeniden anayasa, çok partili dönem başladı.'),
      sec('Nasıl Öğrenilir?', 'İki meşrutiyeti karşılaştır: I. Meşrutiyet (1876, kısa, II. Abdülhamid), II. Meşrutiyet (1908, uzun, II. Abdülhamid\'in sonu). Her ikisinde de Kanun-i Esasi geçerliydi.'),
      sec('Sınavda Dikkat', '1876 = I. Meşrutiyet, 1908 = II. Meşrutiyet, 1920 = Sevr, 1923 = Lozan. Bu dört tarihi karıştırma.'),
    ],
    keyPoints: ['I. Meşrutiyet: 1876', 'II. Meşrutiyet: 1908', 'Kanun-i Esasi: ilk anayasa', 'Mebusan Meclisi: I. Meşrutiyet'],
    commonMistakes: ['İki meşrutiyet yılını karıştırmak', 'Kanun-i Esasi\'nin önemini bilmemek'],
  },
  {
    keywords: ['beylikler', 'ilk beylik', 'kare si', 'mentese'],
    subject: 'Tarih',
    title: 'Anadolu Beylikleri',
    sections: [
      sec('Ne Nedir?', 'Anadolu\'da Moğol istilasından sonra kurulan beylikler: Karesi (Balıkesir-Çanakkale), Aydın (İzmir-Aydın), Menteşe (Muğla), Saruhan (Manisa), Germiyan (Kütahya), Karamanoğulları (Konya). En güçlüsü Karamanoğullarıydı.'),
      sec('Nasıl Öğrenilir?', 'Her beylik\'i coğrafi konumuyla öğren: Karesi (Çanakkale), Aydın (İzmir), Menteşe (Muğla), Saruhan (Manisa), Germiyan (Kütahya), Karaman (Konya).'),
      sec('Sınavda Dikkat', 'Karamanoğulları "Türkçe resmi dil" anlayışını savundu ve Osmanlı\'ya en çok rakip oldu. Beylikler Moğol istilası sonrasında kuruldu.'),
    ],
    keyPoints: ['Beylikler: Moğol sonrası', 'Karamanoğulları: en güçlüsü', 'Türkçe resmi dil', 'Coğrafi konumları öğren'],
    commonMistakes: ['Beyliklerin coğrafi konumlarını karıştırmak', 'Karamanoğulları\'nın önemini bilmemek'],
  },
  {
    keywords: ['ilk türk', 'hun', 'gokturk', 'uygur', 'orhun'],
    subject: 'Tarih',
    title: 'İlk Türk Devletleri Detay',
    sections: [
      sec('Ne Nedir?', 'Hunlar (MÖ 220, Mete Han, ilk Türk devleti, onlu sistem). Göktürkler (552, Orhun Yazıtları 8. yüzyıl, ilk Türk alfabesi). Uygurlar (745, ilk resmi din Budizm/Maniheizm, matbaa, tarım). Karahanlılar (840, ilk Türk-İslam devleti).'),
      sec('Nasıl Öğrenilir?', 'Devletleri kronolojik sırala: Hun→Göktürk→Uygur→Karahanlı. Her birinin "ilk" unvanını öğren: Hun=ilk Türk devleti, Göktürk=ilk yazıt, Uygur=ilk resmi din, Karahanlı=ilk Türk-İslam.'),
      sec('Sınavda Dikkat', 'Orhun Yazıtları Göktürk dönemine ait (8. yüzyıl). Karahanlılar 840\'ta kuruldu ve İslam\'ı resmi din kabul etti.'),
    ],
    keyPoints: ['Hun: ilk Türk devleti', 'Göktürk: ilk yazıt', 'Uygur: ilk resmi din', 'Karahanlı: ilk Türk-İslam'],
    commonMistakes: ['Devletleri ve "ilk" unvanlarını karıştırmak', 'Orhun Yazıtları\'nın dönemini unutmak'],
  },

  // ==================== COĞRAFYA — GENİŞLETME ====================
  {
    keywords: ['bogazlar', 'deniz', 'marmara', 'ege', 'karadeniz'],
    subject: 'Coğrafya',
    title: 'Boğazlar ve Denikler',
    sections: [
      sec('Ne Nedir?', 'İstanbul Boğazı: Karadeniz-Marmara. Çanakkale Boğazı: Marmara-Ege. Kıyıköy Boğazı: Marmara-Ege (ikincil). Boğazlar Türkiye\'nin stratejik geçitleridir; İstanbul Boğazı en önemlisidir.'),
      sec('Nasıl Öğrenilir?', 'Boğazları "hangi denizleri bağlar" diye öğren: İstanbul (Karadeniz-Marmara), Çanakkale (Marmara-Ege). Harita üzerinde konumlandır.'),
      sec('Sınavda Dikkat', 'İstanbul Boğazı en dar ve en önemli boğazdır; Çanakkale daha geniştir. Boğazlar uluslararası su yollarıdır.'),
    ],
    keyPoints: ['İstanbul: Karadeniz-Marmara', 'Çanakkale: Marmara-Ege', 'Boğazlar stratejik', 'İstanbul en önemlisi'],
    commonMistakes: ['Boğazların bağladığı denizleri karıştırmak', 'Stratejik önemini bilmemek'],
  },
  {
    keywords: ['goller', 'van', 'tuz', 'beysehir', 'sapanca'],
    subject: 'Coğrafya',
    title: 'Göller',
    sections: [
      sec('Ne Nedir?', 'Van Gölü: en büyük, sodalı, volkanik (Doğu Anadolu). Tuz Gölü: tuz üretimi, kapalı havza (İç Anadolu). Beyşehir: tatlı su, Eğirdir ile birlikte (Akdeniz). Sapanca: İstanbul yakınında, turizm (Marmara).'),
      sec('Nasıl Öğrenilir?', 'Her gölü "nerede, ne özelliği" diye öğren: Van (en büyük, sodalı), Tuz (tuz, kapalı), Beyşehir (tatlı, Akdeniz), Sapanca (turizm, Marmara).'),
      sec('Sınavda Dikkat', 'Van Gölü sodalı suyu ve volkanik kökeni ile ünlüdür. Tuz Gölü Türkiye\'nin en büyük tuz kaynağıdır.'),
    ],
    keyPoints: ['Van: en büyük, sodalı', 'Tuz: tuz, kapalı', 'Beyşehir: tatlı, Akdeniz', 'Sapanca: turizm, Marmara'],
    commonMistakes: ['Göllerin özelliklerini karıştırmak', 'Van Gölü\'nün sodalı olduğunu bilmemek'],
  },
  {
    keywords: ['tarim', 'hayvancilik', 'turizm', 'sanayi', 'bolge'],
    subject: 'Coğrafya',
    title: 'Bölge Ekonomileri',
    sections: [
      sec('Ne Nedir?', 'Marmara: sanayi+ticaret+liman (en gelişmiş). Ege: tarım+sanayi+turizm (zeytin, tütün, incir). Akdeniz: tarım+turizm+sanayi (turunçgil, pamuk). İç Anadolu: tahıl+hayvancılık (ekmek ambarı). Karadeniz: tarım+ormancılık+balıkçılık (çay, fındık). Doğu Anadolu: hayvancılık+madencilik (sınırlı). Güneydoğu: tarım+sanayi (pamuk, GAP).'),
      sec('Nasıl Öğrenilir?', 'Her bölgenin "ekonomik kimliği"ni öğren: Marmara=sanayi, Ege=tarım+turizm, Akdeniz=tarım+turizm, İç Anadolu=tahıl, Karadeniz=tarım+orman, Doğu=hayvancılık, Güneydoğu=tarım+sanayi.'),
      sec('Sınavda Dikkat', 'Marmara hem sanayi hem ticaret merkezi. Karadeniz orman bakımından en zengin, Doğu Anadolu en fakir bölgedir.'),
    ],
    keyPoints: ['Marmara: sanayi', 'Ege: tarım+turizm', 'Akdeniz: tarım+turizm', 'İç Anadolu: tahıl', 'Karadeniz: tarım+orman'],
    commonMistakes: ['Bölge ekonomilerini karıştırmak', 'En gelişmiş/fakir bölgeyi bilmemek'],
  },
  {
    keywords: ['ulasim', 'demiryolu', 'karayolu', 'denizyolu'],
    subject: 'Coğrafya',
    title: 'Ulaşım',
    sections: [
      sec('Ne Nedir?', 'Karayolu: en yaygın (~%90 yük). Demiryolu: Ankara-İstanbul, Ankara-Konya hatları. Deniz yolu: İstanbul, İzmir, Mersin, Trabzon limanları; yük taşımacılığında önemli. Havayolu: yolcu taşımacılığında lider (İstanbul Havalimanı).'),
      sec('Nasıl Öğrenilir?', 'Her ulaşım türünü "ne taşır" diye öğren: karayolu (her şey, esnek), demiryolu (yük, uzun mesafe), deniz (yük, ucuz), hava (yolcu, hızlı).'),
      sec('Sınavda Dikkat', 'Karayolu yük taşımacılığının ~%90\'ını yapar. İstanbul Havalimanı Avrupa\'nın en büyük havalimanıdır.'),
    ],
    keyPoints: ['Karayolu: ~%90 yük', 'Deniz: yük, ucuz', 'Hava: yolcu, hızlı', 'Demiryolu: uzun mesafe'],
    commonMistakes: ['Ulaşım türlerinin payını bilmemek', 'Limansız bölgeleri karıştırmak'],
  },

  // ==================== FELSEFE — GENİŞLETME ====================
  {
    keywords: ['doğu felsefesi', 'konfüçyüs', 'laozi', 'budizm'],
    subject: 'Felsefe',
    title: 'Doğu Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Konfüçyüs: ahlak, aile, devlet düzeni, "altın kural". Laozi: Taoizm, "Yol" (Tao), wu wei (eylemsizlik). Budizm: dukkha (acı), anatta (benliksiz), nirvana (kurtuluş). Hint felsefesi: Upanişadlar, Bhagavad Gita, yoga.'),
      sec('Nasıl Öğrenilir?', 'Her akımı "merkez kavram" ile öğren: Konfüçyüs (ahlak+düzen), Taoizm (Tao+eylemsizlik), Budizm (acı+nirvana), Hint (yoga+Upanişadlar).'),
      sec('Sınavda Dikkat', 'Konfüçyüs Çin\'de, Laozi Çin\'de, Budizm Hindistan\'da doğdu. Taoizm Laozi\'ye, Konfüçyüsçülük Konfüçyüs\'e aittir.'),
    ],
    keyPoints: ['Konfüçyüs: ahlak', 'Laozi: Tao', 'Budizm: nirvana', 'Hint: yoga'],
    commonMistakes: ['Doğu felsefecilerini yanlış akıma atfetmek', 'Taoizm ile Konfüçyüsçülüğü karıştırmak'],
  },
  {
    keywords: ['varolusculuk', 'sartre', 'kierkegaard', 'nietzsche'],
    subject: 'Felsefe',
    title: 'Varoluşçuluk ve Modern Felsefe',
    sections: [
      sec('Ne Nedir?', 'Varoluşçuluk: "varoluş özden önce gelir" (Sartre). İnsan özgürdür, sorumludur, anlamı kendisi yaratır. Kierkegaard: bireysel varoluş, inanç sıçraması. Nietzsche: güç istenci, değerlerin yeniden değerlendirilmesi, "Tanrı öldü". Sartre: özbelirleme.'),
      sec('Nasıl Öğrenilir?', 'Her filozofu "merkez kavram" ile öğren: Sartre (özgürlük+özbelirleme), Kierkegaard (bireysellik+inanç), Nietzsche (güç+değerler).'),
      sec('Sınavda Dikkat', 'Sartre "varoluş özden önce" dedi; bu determinizme karşıdır. Nietzsche "Tanrı öldü" diyerek değerlerin çöktüğünü savunur.'),
    ],
    keyPoints: ['Sartre: varoluş özden önce', 'Kierkegaard: inanç sıçraması', 'Nietzsche: güç istenci', 'Varoluşçuluk: özgürlük'],
    commonMistakes: ['Varoluşçuları yanlış kavrama atfetmek', 'Sartre ile deterministleri karıştırmak'],
  },
  {
    keywords: ['pragmatizm', 'pirdsir', 'james', 'dewey'],
    subject: 'Felsefe',
    title: 'Pragmatizm',
    sections: [
      sec('Ne Nedir?', 'Pragmatizm: doğruluğun ölçütü "faydası" veya "işe yaraması"dır. William James, Charles Sanders Peirce, John Dewey öncüleridir. Doğru düşünce, pratikte işe yarayan düşüncedir. Deneyim ve eylem merkezlidir.'),
      sec('Nasıl Öğrenilir?', 'Pragmatizmi "sonuç odaklı" olarak düşün: bir fikir doğruysa pratikte işe yarar. Felsefe deneyimle sınanır.'),
      sec('Sınavda Dikkat', 'Pragmatizm empirizm ile karıştırılmamalı: empirizm bilgi kaynağı olarak deneyimi, pragmatizm doğruluk ölçütü olarak sonucu vurgular.'),
    ],
    keyPoints: ['Pragmatizm: işe yarayan doğru', 'James, Peirce, Dewey', 'Sonuç odaklı', 'Deneyim merkezi'],
    commonMistakes: ['Pragmatizmi empirizm sanmak', 'Öncülerini yanlış bilmek'],
  },
  {
    keywords: ['feminizm', 'adalet', 'esitlik', 'siyasal felsefe'],
    subject: 'Felsefe',
    title: 'Siyaset Felsefesi ve Adalet',
    sections: [
      sec('Ne Nedir?', 'Adalet: hak edene hakkını verme. Plato: ruhun üç parçası (akıl, ruh, istek) ve devletin üç sınıfı. Aristoteles: dağıtıcı adalet (eşitlik) ve düzeltici adalet (orantı). Rawls: "cehalet peçesi" — adil toplum eşitlikçi olmalı. Mill: özgürlük ilkesi.'),
      sec('Nasıl Öğrenilir?', 'Adalet anlayışlarını "kim için eşitlik" ekseninde sırala: Plato (ruhsal denge), Aristoteles (orantı), Rawls (eşitlikçi), Mill (bireysel özgürlük).'),
      sec('Sınavda Dikkat', 'Rawls\'ın "cehalet peçesi"nde insanlar kendi konumlarını bilmeden karar verir — bu adil kuralları doğurur.'),
    ],
    keyPoints: ['Adalet: hak edene hakkını', 'Plato: ruh+dengesi', 'Aristoteles: orantı', 'Rawls: cehalet peçesi'],
    commonMistakes: ['Adalet türlerini karıştırmak', 'Rawls\'ın cehalet peçesini bilmemek'],
  },

  // ==================== DİN — GENİŞLETME ====================
  {
    keywords: ['kuran', 'ayet', 'sure', 'fatiha'],
    subject: 'Din',
    title: 'Kur\'an-ı Kerim Detay',
    sections: [
      sec('Ne Nedir?', 'Kur\'an-ı Kerim: 114 sure, ~6000 ayet. İlk sure Fatiha (Um\'mü\'l-Kitap), son sure Nas. İlk inen sure Alak ("İkra"). Kur\'an\'ın ana konuları: inanç, ibadet, ahlak, hukuk, kıssalar. Ezberlenen sureler: Fatiha, İhlas, Felak, Nas.'),
      sec('Nasıl Öğrenilir?', 'Kur\'an\'ı "son kitap" olarak düşün: Tevrat (Hz. Musa), İncil (Hz. İsa), Zebur (Hz. Davut), Kur\'an (Hz. Muhammed). Her peygamber kendi kitabını getirdi.'),
      sec('Sınavda Dikkat', 'İlk sure Alak, son sure Nas. Fatiha ilk sure ama ilk inen sure Alak\'tır — karıştırma.'),
    ],
    keyPoints: ['114 sure, ~6000 ayet', 'İlk inen: Alak', 'Fatiha: ilk sure', 'Nas: son sure'],
    commonMistakes: ['İlk inen ile ilk sureyi karıştırmak', 'Önceki kitapları yanlış eşleştirmek'],
  },
  {
    keywords: ['peygamberler', 'hz ibrahim', 'hz musa', 'hz isa', 'hz muhammed'],
    subject: 'Din',
    title: 'Peygamberler ve Ülüler',
    sections: [
      sec('Ne Nedir?', 'Hz. İbrahim: putları kırdı, "halilullah" unvanı, oğlunu kurban etmeye hazırlandı. Hz. Musa: İsrailoğulları\'nı Mısır\'dan çıkardı, Tevrat\'ı getirdi. Hz. İsa: mucizeler yaptı, İncil\'i getirdi, "oğlu" değil "peygamber". Hz. Muhammed: son peygamber, Kur\'an\'ı getirdi.'),
      sec('Nasıl Öğrenilir?', 'Her peygamberi "ne yaptı" diye öğren: İbrahim (put kırma), Musa (kurtuluş), İsa (mucize), Muhammed (son peygamber). Ülüler: Hz. Eyyub (sabır), Hz. Yusuf (güzel ahlak), Hz. Yunus (tevbe).'),
      sec('Sınavda Dikkat', 'Hz. İsa "oğlu" değil "peygamber"dir — İslam\'da teslis yoktur. Hz. Muhammed "son peygamber"dir (hatemü\'n-nebiyin).'),
    ],
    keyPoints: ['İbrahim: halilullah', 'Musa: Tevrat', 'İsa: İncil+mucize', 'Muhammed: son peygamber'],
    commonMistakes: ['Peygamberleri yanlış eşleştirmek', 'Hz. İsa\'yı "oğlu" sanmak'],
  },
  {
    keywords: ['ahlak', 'helal', 'haram', 'farz', 'sünnet'],
    subject: 'Din',
    title: 'İslam Ahlakı ve Hükümler',
    sections: [
      sec('Ne Nedir?', 'Farz: yapılması zorunlu (namaz, oruç, zekât, hac, şehadet). Sünnet: yapılması sevap (peygamberin örnekliği). Mendup: yapılması iyi (sadaka, selam). Haram: yapılması yasak (içki, kumar, domuz, yalan). Helal: yapılması serbest (yiyecek, giyim).'),
      sec('Nasıl Öğrenilir?', 'Hükümleri "zorunluluk" ekseninde sırala: farz (zorunlu) > sünnet (sevap) > mendup (iyi) > helal (serbest) > haram (yasak).'),
      sec('Sınavda Dikkat', 'Farz ve vacip ayrımı: farz kesin, vacip önemli ama farz değil (bayram namazı, vitir namazı). Haram kesinlikle yasak.'),
    ],
    keyPoints: ['Farz: zorunlu', 'Sünnet: sevap', 'Mendup: iyi', 'Haram: yasak'],
    commonMistakes: ['Farz ile vacip ayrımını bilmemek', 'Haramları karıştırmak'],
  },
  {
    keywords: ['umre', 'hac', 'sart', 'farz'],
    subject: 'Din',
    title: 'Hac ve Umre',
    sections: [
      sec('Ne Nedir?', 'Hac: farz, yılın belirli günlerinde (Zilhicce ayı, 8-13 arası), Kâbe\'yi tavaf + sa\'y + Arafat + Müzdelife + şeytan taşlama + kurban. Umre: mendup, istenildiği zaman, sadece tavaf+sa\'y. İhram: hac/umre esnasında giyilen özel kıyafet.'),
      sec('Nasıl Öğrenilir?', 'Hac ve umre\'yi "ne yapılır" diye öğren: hac (tavaf+sa\'y+Arafat+Müzdelife+şeytan+kurban), umre (tavaf+sa\'y). İhram\'ın şartlarını öğren.'),
      sec('Sınavda Dikkat', 'Hac farz, umre mendup. Hac belirli günlerde, umre istenildiği zaman. İhram esnasında avlanmak, saç kesmek, cinsel ilişki haramdır.'),
    ],
    keyPoints: ['Hac: farz, Zilhicce', 'Umre: mendup, istenildiği zaman', 'İhram: özel kıyafet', 'Arafat: hacın zirvesi'],
    commonMistakes: ['Hac ile umreyi karıştırmak', 'İhram şartlarını bilmemek'],
  },
  {
    keywords: ['din', 'islam', 'musluman', 'kultur'],
    subject: 'Din',
    title: 'İslam Kültürü ve Medeniyet',
    sections: [
      sec('Ne Nedir?', 'İslam medeniyeti: bilim (İbn-i Sina, El-Biruni, Harezmî), sanat (hat sanatı, mimari: Selimiye, Süleymaniye), edebiyat (Mevlana, Yunus Emre, Hacı Bayram Veli), hukuk (Şer\'i hukuk), eğitim (medrese). Altın Çağ: 8-13. yüzyıl.'),
      sec('Nasıl Öğrenilir?', 'İslam medeniyetini "bilim+sanat+hukuk" üçlüsüyle düşün: İbn-i Sina (tıp), Harezmî (matematik), Selimiye (mimari), Mevlana (tasavvuf).'),
      sec('Sınavda Dikkat', 'İbn-i Sina\'nın "Kanun"u tıp kitabı, Harezmî\'nin "Cebir"i cebir kitabı. Altın Çağ 8-13. yüzyıl arasındadır.'),
    ],
    keyPoints: ['Altın Çağ: 8-13. yy', 'İbn-i Sina: tıp', 'Harezmî: matematik', 'Selimiye: mimari'],
    commonMistakes: ['Bilginleri yanlış alana atfetmek', 'Altın Çağ yıllarını bilmemek'],
  },

  // ==================== MATEMATİK — EK ====================
  {
    keywords: ['kartekstian', 'koordinat', 'duzlem', 'eksen'],
    subject: 'Matematik',
    title: 'Kartezyen Koordinat Sistemi',
    sections: [
      sec('Ne Nedir?', 'Noktanın yerini (x,y) çiftiyle gösteren sistemdir. x yatay (apsis), y düşey (ordinat) eksendir. Eksenler O noktasında kesişir ve düzlemi 4 bölgeye ayırır: I. bölge (+,+), II. bölge (−,+), III. bölge (−,−), IV. bölge (+,−).'),
      sec('Nasıl Öğrenilir?', 'Önce noktayı bulmayı öğren: (3,−2) → x=3 sağa, y=−2 aşağı. Sonra iki nokta arası mesafe ve orta nokta formüllerini çalış.'),
      sec('Sınavda Dikkat', 'Bölge işaretlerini karıştırma. Noktanın eksene uzaklığı |x| veya |y| değeridir.'),
    ],
    keyPoints: ['I. (+,+), II. (−,+), III. (−,−), IV. (+,−)', 'Orta nokta: ((x₁+x₂)/2, (y₁+y₂)/2)', 'Eksenlere uzaklık |x| ve |y|'],
    commonMistakes: ['Bölgeleri yanlış işaretlemek', 'Koordinat sırasını (y,x) olarak karıştırmak'],
  },
  {
    keywords: ['denklemin cozulmesi', 'birinci derece', 'dogrusal denklem'],
    subject: 'Matematik',
    title: 'Denklem Çözme',
    sections: [
      sec('Ne Nedir?', 'Bilinmeyeni bulan işlemdir. Birinci dereceden denklem ax+b=0 formundadır; çözüm x=−b/a. İşlem sırası: parantez → çarpma/bölme → toplama/çıkarma → bilinmeyeni bir tarafa toplama.'),
      sec('Nasıl Öğrenilir?', 'Her adımda "işlemin tersi" yap: toplama varsa çıkar, çarpma varsa böl. Çözümü denkleme geri koyarak doğrula.'),
      sec('Sınavda Dikkat', 'Kesirli katsayılarda paydayı temizlemek için her iki tarafı paydayla çarp. Mutlak değerli denklemlerde iki durum düşün.'),
    ],
    keyPoints: ['ax+b=0 → x=−b/a', 'Çözümü yerine koyarak kontrol et', 'Kesirli denklemde paydayla çarp'],
    commonMistakes: ['İşlem sırasını bozmak', 'İşareti değiştirirken hata yapmak'],
  },
  {
    keywords: ['mutlak deger', 'mutlak'],
    subject: 'Matematik',
    title: 'Mutlak Değer',
    sections: [
      sec('Ne Nedir?', '|x| = x eğer x≥0, −x eğer x<0. Mutlak değer her zaman sıfırdan büyük veya sıfırdır. Mutlak değerli eşitsizlik |x−a|<b → a−b<x<a+b; |x−a|>b → x<a−b veya x>a+b.'),
      sec('Nasıl Öğrenilir?', 'Mutlak değeri "sayı doğrusunda orijine uzaklık" olarak düşün. Eşitsizlikte iki taraflı/tek taraflı durumu ayır.'),
      sec('Sınavda Dikkat', '|x|=−5 gibi negatif sonuçlu denklemler çözüm kümesi boş kümedir. |x|=|y| durumunda x=y veya x=−y olabilir.'),
    ],
    keyPoints: ['|x|≥0 her zaman', '|x−a|<b → (a−b, a+b)', '|x|=|y| → x=±y', 'Mutlak değerli eşitsizlikte yön değiştirme'],
    commonMistakes: ['|−5|=−5 yazmak', 'Eşitsizlik yönünü yanlış çevirmek'],
  },
  {
    keywords: ['ortalama', 'medyan', 'mod', 'istatistik'],
    subject: 'Matematik',
    title: 'İstatistik Temelleri',
    sections: [
      sec('Ne Nedir?', 'Ortalama (mean): toplam/veri sayısı. Medyan (ortanca): sıralı veride ortadaki değer. Mod: en çok tekrar eden değer. Açıklık (range): max−min. Varyans: değerlerin ortalamadan sapmalarının karelerinin ortalaması.'),
      sec('Nasıl Öğrenilir?', 'Küçük veri setleriyle elle hesapla; sıralama adımını atlama. Tek/çift sayıda veri olduğunda medyan farklılaşır.'),
      sec('Sınavda Dikkat', 'Medyan ve mod ortalamadan farklı olabilir. Varyans büyükse veri daha dağınıktır.'),
    ],
    keyPoints: ['Ortalama = Σx/n', 'Medyan: tek sayıda orta, çift sayıda iki orta değerin ortalaması', 'Mod: tekrar sayısı en fazla olan', 'Varyans = Σ(x−x̄)²/n'],
    commonMistakes: ['Veriyi sıralamadan medyan bulmak', 'Ortalama ve medyanı karıştırmak'],
  },
  {
    keywords: ['dizi', 'aralik', 'aritmetik dizi'],
    subject: 'Matematik',
    title: 'Diziler',
    sections: [
      sec('Ne Nedir?', 'Sayıların belirli bir kurala göre sıralanmış halidir. Aritmetik dizi: her terim öncekine sabit farkla (ortak fark d) eklenir: aₙ = a₁ + (n−1)d. Geometrik dizi: her terim öncekine sabit oranla (ortak çarpan r) çarpılır: aₙ = a₁·rⁿ⁻¹.'),
      sec('Nasıl Öğrenilir?', 'Dizinin ilk birkaç terimini yazarak kuralı bul. Aritmetikte fark, geometrikte oran sabit mi kontrol et.'),
      sec('Sınavda Dikkat', 'İlk n terim toplamı: aritmetik Sₙ=n/2·(a₁+aₙ); geometrik Sₙ=a₁(1−rⁿ)/(1−r).'),
    ],
    keyPoints: ['Aritmetik: aₙ=a₁+(n−1)d', 'Geometrik: aₙ=a₁·rⁿ⁻¹', 'Aritmetik toplam: n/2·(ilk+son)', 'Geometrik toplam: a₁(1−rⁿ)/(1−r)'],
    commonMistakes: ['İndeks kayması: aₙ formülünde n−1 kullanmak', 'Geometrik dizide r=0 durumunu düşünmemek'],
  },
  {
    keywords: ['limit', 'sureksizlik', 'yakinsak'],
    subject: 'Matematik',
    title: 'Limit ve Süreklilik',
    sections: [
      sec('Ne Nedir?', 'Limit, x→a iken f(x)\'in yaklaştığı değerdir. Sağdan ve soldan limitler eşitse limit vardır. Süreklilik: lim(x→a) f(x) = f(a).'),
      sec('Nasıl Öğrenilir?', 'Önce tablonun iki yanından değerleri hesapla; limit genelde ara değerdir. Sıfıra bölme durumunda çarpanlara ayır veya eşlenik kullan.'),
      sec('Sınavda Dikkat', '0/0 belirsizliği limit problemlerinin klasikidir — sadeleştir veya L\'Hospital kuralı uygula.'),
    ],
    keyPoints: ['lim(x→a) f(x) sağ ve sol limit eşitse vardır', 'Süreklilik: limit = fonksiyon değeri', '0/0 belirsizliği → sadeleştir', '∞/∞ belirsizliği → L\'Hospital'],
    commonMistakes: ['Sağ ve sol limitin farklı olduğunu fark etmemek', 'Belirsizliği normal sayı sanmak'],
  },
  {
    keywords: ['integral', 'turev', 'calculus'],
    subject: 'Matematik',
    title: 'Türev ve İntegral',
    sections: [
      sec('Ne Nedir?', 'Türev: fonksiyonun bir noktadaki değişim hızı; f\'(x) = lim(h→0) [f(x+h)−f(x)]/h. İntegral: türevin ters işlemi; alan ve birikimli değişim hesaplar. Temel kural: ∫xⁿdx = xⁿ⁺¹/(n+1) + C (n≠−1).'),
      sec('Nasıl Öğrenilir?', 'Türev kurallarını (çarpım, bölüm, zincir) ezberle; integralde "ters türev" düşün — türevi alınca hangi fonksiyon çıkar?'),
      sec('Sınavda Dikkat', 'Zincir kuralında iç fonksiyonun türeviyle çarpmayı unutma. Belirli integralde F(b)−F(a) hesapla.'),
    ],
    keyPoints: ['(xⁿ)\' = n·xⁿ⁻¹', '(uv)\' = u\'v + uv\'', '(f(g(x)))\' = f\'(g(x))·g\'(x)', '∫xⁿdx = xⁿ⁺¹/(n+1)+C'],
    commonMistakes: ['Zincir kuralında iç türevi unutmak', 'Bölme kuralında paydayı türevde tutmak'],
  },
  {
    keywords: ['determinant', 'matris', 'lineer'],
    subject: 'Matematik',
    title: 'Matris ve Determinant',
    sections: [
      sec('Ne Nedir?', 'Matris: sayıları satır-sütun düzeninde tablo. 2×2 determinant: ad−bc. 3×3 determinant Sarrus kuralıyla bulunur. Matris çarpımında satır×sütun çarpılır, boyutlar uyuşmalıdır.'),
      sec('Nasıl Öğrenilir?', '2×2 determinant formülünü ezberle; 3×3 için Sarrus (köşegenler) tekniğini kullan.'),
      sec('Sınavda Dikkat', 'Matris çarpımı değişme özelliği göstermez (AB≠BA genelde). Determinant sıfırsa matrisin tersi yoktur.'),
    ],
    keyPoints: ['2×2 det = ad−bc', 'det(A)=0 → A terslenemez', 'Matris çarpımı boyutları: (m×n)·(n×p)=(m×p)', 'Birim matris I: köşegen 1, diğerleri 0'],
    commonMistakes: ['Matris çarpımında değişme özelliği varsaymak', 'Sarrus kuralında işaretleri karıştırmak'],
  },
  {
    keywords: ['olasilik', 'olay', 'bagimsiz'],
    subject: 'Matematik',
    title: 'Olasılık',
    sections: [
      sec('Ne Nedir?', 'Olasılık = istenen/olası sonuç sayısı. 0≤P≤1 aralığındadır. Bağımsız olaylar: P(A∩B)=P(A)·P(B). Koşullu olasılık: P(A|B)=P(A∩B)/P(B). Tümleyeni: P(A\')=1−P(A).'),
      sec('Nasıl Öğrenilir?', 'Sonuç uzayını listele veya say; "en az bir" sorularında tümleyenden git (1−P(hiçbiri)).'),
      sec('Sınavda Dikkat', 'Bağımsız ve koşullu olasılığı karıştırma. Zar/zarlı atış sorularında her sonuç eşit olasılıklıdır.'),
    ],
    keyPoints: ['P(A)=istenen/toplam', 'Bağımsız: P(A∩B)=P(A)·P(B)', 'Koşullu: P(A|B)=P(A∩B)/P(B)', 'Tümleyen: P(A\')=1−P(A)'],
    commonMistakes: ['"En az bir" sorusunda tümleyeni kullanmamak', 'Bağımsız olayları bağımlı sanmak'],
  },
  {
    keywords: ['permütasyon', 'permutasyon', 'duzenleme'],
    subject: 'Matematik',
    title: 'Permütasyon ve Kombinasyon',
    sections: [
      sec('Ne Nedir?', 'Permütasyon: sıralı seçim — n farklı elemandan r tanesini sıralamak: P(n,r)=n!/(n−r)!. Kombinasyon: sırasız seçim — C(n,r)=n!/(r!(n−r)!). "Kaç farklı şekilde dizilir?" → permütasyon; "kaç farklı grup seçilir?" → kombinasyon.'),
      sec('Nasıl Öğrenilir?', 'Sıralama önemli mi sorusuna evet/hayır diye cevap ver. Tekrarlı elemanlarda n!/(tekrar sayıları çarpımı) kullan.'),
      sec('Sınavda Dikkat', '"Yan yana/beraber" koşullarında elemanları tek bir blok olarak düşün. Yuvarlak masa dairesel permütasyondur: (n−1)!.'),
    ],
    keyPoints: ['P(n,r)=n!/(n−r)!', 'C(n,r)=n!/(r!(n−r)!)', 'C(n,r)=C(n,n−r)', 'Tekrar: n!/∏(tekrar!)'],
    commonMistakes: ['Permütasyon/kombinasyonu karıştırmak', '"Beraber" koşulunda blok yöntemi kullanmamak'],
  },
  {
    keywords: ['parabol', 'ikinci dereceden', 'vertex'],
    subject: 'Matematik',
    title: 'Parabol ve İkinci Dereceden Denklemler',
    sections: [
      sec('Ne Nedir?', 'y=ax²+bx+c parabolü. Tepe noktası: x=−b/(2a). Kollar a\'nın işaretine göre yukarı/aşağı açılır. Discriminant Δ=b²−4ac: Δ>0 iki kök, Δ=0 tek kök, Δ<0 gerçek kök yok. Tepe değeri: c−b²/(4a).'),
      sec('Nasıl Öğrenilir?', 'Önce a\'nın işaretini belirle (yukarı/aşağı), sonra kökleri bul, tepe noktasını hesapla. Grafiği kabaca çiz.'),
      sec('Sınavda Dikkat', 'a<0 ise maksimum, a>0 ise minimum değeri sorulur. Parabol x-eksenini Δ işaretine göre keser.'),
    ],
    keyPoints: ['Tepe: x=−b/(2a)', 'Tepe değeri: c−b²/(4a)', 'Δ>0 iki kök, Δ=0 tek, Δ<0 kök yok', 'a>0 yukarı, a<0 aşağı'],
    commonMistakes: ['Tepe formülünde işaret hatası', 'Discriminant yorumunu yanlış yapmak'],
  },
  {
    keywords: ['karmasik sayi', 'imaginer', 'i2'],
    subject: 'Matematik',
    title: 'Karmaşık Sayılar',
    sections: [
      sec('Ne Nedir?', 'a+bi formundadır; i²=−1. Gerçek kısım Re(z)=a, sanal kısım Im(z)=b. Eşlenik: z̄=a−bi. Modül: |z|=√(a²+b²). İşlemlerde i²=−1 kuralını uygula.'),
      sec('Nasıl Öğrenilir?', 'Önce temel işlemleri (toplama, çıkarma, çarpma) elle yap; sonra i\'nin kuvvetlerini (i,i²,i³,i⁴=1) öğren.'),
      sec('Sınavda Dikkat', 'iⁿ döngüsü: n mod 4\'e göre i⁰=1, i¹=i, i²=−1, i³=−i. Karmaşık sayıda "gerçek mi sanal mı" sorularına dikkat.'),
    ],
    keyPoints: ['i²=−1', '|z|=√(a²+b²)', 'Eşlenik z̄=a−bi', 'i⁴=1 → periyot 4'],
    commonMistakes: ['i²=1 yazmak', 'Modülü hesaplarken kök almamak'],
  },
  {
    keywords: ['polinom', 'bolme', 'kalan teoremi'],
    subject: 'Matematik',
    title: 'Polinomlar',
    sections: [
      sec('Ne Nedir?', 'P(x)=aₙxⁿ+...+a₁x+a₀ formundadır. Kalan teoremi: P(x)\'i (x−a) ile bölünce kalan P(a)\'dır. Çarpan teoremi: P(a)=0 ise (x−a) çarpandır. Derece: en büyük üs.'),
      sec('Nasıl Öğrenilir?', 'Kalan teoremiyle bölmeden kalanı bulmayı öğren; sentetik bölme ile hızlı bölme yap.'),
      sec('Sınavda Dikkat', 'P(x) polinomsa P(0) sabit terimdir. İki polinomun eşitliği katsayı karşılaştırmasıyla yapılır.'),
    ],
    keyPoints: ['Kalan teoremi: P(x)÷(x−a) kalanı P(a)', 'P(a)=0 → (x−a) çarpandır', 'Derece = en büyük üs', 'P(0) = sabit terim'],
    commonMistakes: ['Kalan teoreminde işaret hatası (x−a için a\'yı kullan)', 'Sabit terimi x katsayıyla karıştırmak'],
  },
  {
    keywords: ['geometrik ortalama', 'harmonik', 'standart sapma'],
    subject: 'Matematik',
    title: 'Geometrik ve Harmonik Ortalama',
    sections: [
      sec('Ne Nedir?', 'Geometrik ortalama: G=√(a·b). Harmonik ortalama: H=2ab/(a+b). Aritmetik-geometrik-harmonik ortalama ilişkisi: A≥G≥H. Pozitif sayılar için geçerlidir.'),
      sec('Nasıl Öğrenilir?', 'Üç ortalama formülünü ezberle; eşitsizlik zincirini (A≥G≥H) not et.'),
      sec('Sınavda Dikkat', 'Geometrik ortalama negatif sayılarda tanımsızdır. Eşitlik ancak a=b ise sağlanır.'),
    ],
    keyPoints: ['G=√(ab)', 'H=2ab/(a+b)', 'A≥G≥H', 'Eşitlik: a=b'],
    commonMistakes: ['Geometrik ortalamayı negatifte kullanmak', 'Harmonik ortalama formülünü karıştırmak'],
  },
  {
    keywords: ['islem', 'kume islemi', 'alti kume'],
    subject: 'Matematik',
    title: 'Küme İşlemleri',
    sections: [
      sec('Ne Nedir?', 'Küme işlemleri: birleşim (∪), kesişim (∩), fark (−), tümleyen (\'). De Morgan kuralları: (A∪B)\'=A\'∩B\' ve (A∩B)\'=A\'∪B\'. Birleşim ve kesişim işlemleri değişme, birleşme, dağılma özellikleri gösterir.'),
      sec('Nasıl Öğrenilir?', 'Venn şeması çizerek işlemleri görselleştir. Eleman sayısı: n(A∪B)=n(A)+n(B)−n(A∩B).'),
      sec('Sınavda Dikkat', 'De Morgan kanunlarını karıştırma. Tümleyen her zaman evrensel kümeye göredir.'),
    ],
    keyPoints: ['(A∪B)\'=A\'∩B\'', '(A∩B)\'=A\'∪B\'', 'n(A∪B)=n(A)+n(B)−n(A∩B)', '∅\'=E'],
    commonMistakes: ['De Morgan\'ı ters yazmak', 'Tümleyeni evrensel kümeye bağlamamak'],
  },
  {
    keywords: ['rasyonel ifade', 'kesirli denklem', 'sade'],
    subject: 'Matematik',
    title: 'Rasyonel İfadeler',
    sections: [
      sec('Ne Nedir?', 'Pay ve paydası polinom olan kesirli ifadelerdir. Sadeleştirmede ortak çarpanları sadeleştir. Tanımsızlık: payda sıfır olan x değerleri kesirli ifadeyi tanımsız kılar.'),
      sec('Nasıl Öğrenilir?', 'Önce pay ve paydayı çarpanlarına ayır; sonra sadeleştir. Sonunda paydayı sıfır yapan değerleri kontrol et.'),
      sec('Sınavda Dikkat', 'Sadeleştirme sonrası paydayı sıfırlayan değerler tanım kümesinden çıkarılır.'),
    ],
    keyPoints: ['Payda=0 → tanımsız', 'Çarpanlara ayır → sadeleştir', 'Sadeleştirme sonrası tanım kümesini kontrol et'],
    commonMistakes: ['Sadeleştirirken paydayı unutmamak', 'Tanımsız değerleri bulmamak'],
  },

  // ==================== GEOMETRİ — EK ====================
  {
    keywords: ['aci', 'tumer', 'ters aci', 'butunler'],
    subject: 'Geometri',
    title: 'Açı Çeşitleri ve İlişkileri',
    sections: [
      sec('Ne Nedir?', 'Tümler açılar: toplamı 90°. Bütünler açılar: toplamı 180°. Ters açılar: köşeleri ortak, kenarları zıt ışın olan açılar (eşittir). Doğru açı: 180°, tam açı: 360°.'),
      sec('Nasıl Öğrenilir?', 'Açıları saat gibi düşün: 90° çeyrek, 180° yarım, 360° tam tur. İlişkileri şekil üzerinde işaretle.'),
      sec('Sınavda Dikkat', 'Ters açılar her zaman eşittir. Bütünler açılar toplamı 180°\'dir; komşu açılar bu gruba girer.'),
    ],
    keyPoints: ['Tümler: 90°', 'Bütünler: 180°', 'Ters açılar eşittir', 'Doğru açı=180°, tam açı=360°'],
    commonMistakes: ['Ters açı ile bütünler açıyı karıştırmak', 'Tam açıyı 180° sanmak'],
  },
  {
    keywords: ['ucgen', 'esitsizlik', 'kenar aci'],
    subject: 'Geometri',
    title: 'Üçgen Eşitsizliği',
    sections: [
      sec('Ne Nedir?', 'Bir üçgende herhangi iki kenar uzunluğunun toplamı üçüncü kenardan büyüktür. |a−b| < c < a+b. Bu eşitsizlik üçgenin var olabilmesi için şarttır.'),
      sec('Nasıl Öğrenilir?', 'Kenarları topla-çıkar; üçgen eşitsizliğini sağlayan kombinasyonları bul. En büyük kenar karşısındaki açı en büyüktür.'),
      sec('Sınavda Dikkat', 'Üçgen eşitsizliği sağlanmıyorsa üçgen çizilemez. Mutlak değerli eşitsizlik formunu kullan.'),
    ],
    keyPoints: ['|a−b| < c < a+b', 'Üç kenar toplamı pozitif olmalı', 'En büyük kenar karşısında en büyük açı'],
    commonMistakes: ['Eşitsizliği tek yönlü yazmak', 'Mutlak değeri unutmak'],
  },
  {
    keywords: ['dikdortgen', 'alan', 'cevre'],
    subject: 'Geometri',
    title: 'Dikdörtgen ve Alan',
    sections: [
      sec('Ne Nedir?', 'Dikdörtgen: 4 dik açı, karşı kenarlar eşit. Alan=a·b, çevre=2(a+b). Köşegen uzunluğu √(a²+b²). Kare özel bir dikdörtgendir (a=b).'),
      sec('Nasıl Öğrenilir?', 'Alan ve çevre formüllerini ezberle; köşegen için Pythagoras kullan.'),
      sec('Sınavda Dikkat', 'Alan ile çevreyi karıştırma — aynı şekildeki şekillerin alanı kenar², çevresi 4×kenar.'),
    ],
    keyPoints: ['Alan=a·b', 'Çevre=2(a+b)', 'Köşegen=√(a²+b²)', 'Kare: alan=a², çevre=4a'],
    commonMistakes: ['Köşegeni a+b sanmak', 'Alanı çevre formülüyle karıştırmak'],
  },
  {
    keywords: ['yamuk', 'deltoid', 'paralelkenar'],
    subject: 'Geometri',
    title: 'Özel Dörtgenler',
    sections: [
      sec('Ne Nedir?', 'Paralelkenar: karşı kenarlar paralel ve eşit. Eşkenar dörtgen: tüm kenarlar eşit. Dikdörtgen: tüm açılar 90°. Yamuk: yalnızca bir çift paralel kenar. Deltoid: iki çift komşu kenar eşit.'),
      sec('Nasıl Öğrenilir?', 'Her dörtgenin özelliklerini tablo halinde öğren; köşegen özelliklerini (eşitlik, diklik, ortalama) ayır.'),
      sec('Sınavda Dikkat', 'Yamukta yükseklik tabana dik olmalı. Deltoid köşegenleri birbirini dik keser.'),
    ],
    keyPoints: ['Paralelkenar alanı: taban×yükseklik', 'Eşkenar dörtgen: köşegenler dik', 'Yamuk: tek paralel çift', 'Deltoid: köşegenler dik'],
    commonMistakes: ['Yamukta iki paralel kenar olduğunu sanmak', 'Deltoid köşegenlerini karıştırmak'],
  },
  {
    keywords: ['prizma', 'piramid', 'koni', 'kure'],
    subject: 'Geometri',
    title: 'Hacim ve Geometrik Cisimler',
    sections: [
      sec('Ne Nedir?', 'Prizma hacmi: taban alanı×yükseklik. Koni: (1/3)·taban alanı·yükseklik. Küre: (4/3)πr³. Yarım küre: (2/3)πr³. Piramit: (1/3)·taban·yükseklik.'),
      sec('Nasıl Öğrenilir?', 'Hacim formüllerini gruplar halinde ezberle: prizma tam, koni/piramit 1/3 katsayılı, küre 4/3 katsayılı.'),
      sec('Sınavda Dikkat', 'Koni/piramit hacminde 1/3 katsayısını unutmak en yaygın hatadır. Kürede çap değil yarıçap kullanılır.'),
    ],
    keyPoints: ['Prizma: V=taban×yükseklik', 'Koni/Piramit: V=(1/3)·taban·yükseklik', 'Küre: V=(4/3)πr³', 'Yarım küre: (2/3)πr³'],
    commonMistakes: ['1/3 katsayısını unutmak', 'Yarıçap yerine çap kullanmak'],
  },
  {
    keywords: ['cevre aci', 'merkez aci', 'teget'],
    subject: 'Geometri',
    title: 'Çember ve Açılar',
    sections: [
      sec('Ne Nedir?', 'Merkez açı: tepe noktası merkez, ölçüsü yayının iki katı. Çevre açı: tepe noktası çember üzerinde, ölçüsü yarım yay. Teğet: çembere bir noktadan değen doğru; teğet yarıçapa diktir.'),
      sec('Nasıl Öğrenilir?', 'Çevre açı merkez açının yarısıdır kuralını öğren; teğet-teğet veya teğet-kiriş açılarında yarım farkı kullan.'),
      sec('Sınavda Dikkat', 'Teğet doğrusu yarıçapa dik açıdır — bunu görselde işaretle. Çevre açı aynı yayı görüyorsa eşittir.'),
    ],
    keyPoints: ['Merkez açı = yay ölçüsü', 'Çevre açı = yay ölçüsü/2', 'Teğet ⊥ yarıçap', 'Aynı yayı gören çevre açıları eşittir'],
    commonMistakes: ['Çevre açı ile merkez açıyı karıştırmak', 'Teğet dikliğini kullanmamak'],
  },
  {
    keywords: ['dogru denklemi', 'egim', 'dogrusal'],
    subject: 'Geometri',
    title: 'Doğru Denklemı ve Eğim',
    sections: [
      sec('Ne Nedir?', 'Doğru denklemi: y=mx+n; m eğim, n y-kesen. Eğim = Δy/Δx = (y₂−y₁)/(x₂−x₁). m>0 artan, m<0 azalan, m=0 yatay, m tanımsız dikey. Paralel doğruların eğimi eşittir; dik doğruların eğimi çarpımı −1\'dir.'),
      sec('Nasıl Öğrenilir?', 'İki noktadan geçen doğrunun eğimini hesapla, sonra bir noktayı yerine koyarak n\'i bul.'),
      sec('Sınavda Dikkat', 'Paralel/doğrusal ilişki sorularında önce eğimi bul. Dikey doğru denklemi x=a formundadır.'),
    ],
    keyPoints: ['y=mx+n', 'm=Δy/Δx', 'm>0 artan, m<0 azalan', 'Dik: m₁·m₂=−1'],
    commonMistakes: ['Eğim hesabında Δx/Δy yazmak', 'Paralel ve dik doğru koşullarını karıştırmak'],
  },
  {
    keywords: ['aciortay', 'aciortay teoremi'],
    subject: 'Geometri',
    title: 'Açıortay Teoremi',
    sections: [
      sec('Ne Nedir?', 'Bir üçgende bir açının açıortayı karşı kenarı, komşu kenarlarla orantılı böler: BD/DC = AB/AC. İç açıortaylar üçgenin içteğet çemberinin merkezinde kesişir.'),
      sec('Nasıl Öğrenilir?', 'Açıortayın tabanı iki parçaya ayırdığını görselde işaretle; orantıyı kenar uzunluklarıyla yaz.'),
      sec('Sınavda Dikkat', 'Açıortay teoremi yalnızca iç açıortaylarda geçerlidir; dış açıortay için farklı oran kullanılır.'),
    ],
    keyPoints: ['BD/DC = AB/AC', 'İç açıortaylar içteğet merkezinde kesişir', 'Açıortay karşı kenarı orantılı böler'],
    commonMistakes: ['İç/dış açıortayı karıştırmak', 'Oranı ters yazmak'],
  },
  {
    keywords: ['silindir', 'kure', 'koni', 'katı cisim'],
    subject: 'Geometri',
    title: 'Katı Cisimler: Silindir, Koni, Küre',
    sections: [
      sec('Ne Nedir?', 'Silindir: iki paralel daire taban + yanal yüzey. Hacim=πr²h, yüzey=2πrh+2πr². Koni: dairesel taban + konik yanal. Küre: tüm noktaları merkeze eşit uzaklıkta olan cisim.'),
      sec('Nasıl Öğrenilir?', 'Her cismin açılımını hayal et: silindir açılımı dikdörtgen+yüzey, koni açılımı daire dilimi+taban.'),
      sec('Sınavda Dikkat', 'Kürede en büyük kesit merkezden geçer; yarıçapı bulmak için çap/2 kullan.'),
    ],
    keyPoints: ['Silindir V=πr²h', 'Koni V=(1/3)πr²h', 'Küre V=(4/3)πr³', 'Küre yüzeyi=4πr²'],
    commonMistakes: ['Koni/piramitte 1/3 katsayısını unutmak', 'Yüzey alanını hacimle karıştırmak'],
  },

  // ==================== FİZİK — EK ====================
  {
    keywords: ['kinematik', 'hareket denklemleri', 'ivmeli hareket'],
    subject: 'Fizik',
    title: 'Kinematik ve Hareket Denklemleri',
    sections: [
      sec('Ne Nedir?', 'Düzgün ivmeli harekette üç temel denklem: v=v₀+at (hız), x=x₀+v₀t+½at² (konum), v²=v₀²+2a(x−x₀) (hız-konum ilişkisi). Serbest düşme: a=g=9,8≈10 m/s².'),
      sec('Nasıl Öğrenilir?', 'Hangi değişken biliniyor/hangisi soruluyor tespit et; uygun denklemi seç. Birimlere dikkat (s, m, m/s).'),
      sec('Sınavda Dikkat', 'Serbest düşmede başlangıç hızı sıfırdır. Hava direnci ihmal edilir varsayımı standarttır.'),
    ],
    keyPoints: ['v=v₀+at', 'x=x₀+v₀t+½at²', 'v²=v₀²+2aΔx', 'Serbest düşme: a=g'],
    commonMistakes: ['Zaman birimini saat yerine saniye kullanmak', 'İşaret hatası: ivme ve hız aynı yönde mi?'],
  },
  {
    keywords: ['enerji', 'kinetik', 'potansiyel', 'korunum'],
    subject: 'Fizik',
    title: 'Enerji ve Korunum',
    sections: [
      sec('Ne Nedir?', 'Kinetik enerji: Ek=½mv². Potansiyel enerji: Ep=mgh (yerçekimi). Mekanik enerji: E=Ek+Ep korunur (sürtünmesiz ortamda). İş: W=F·d·cosθ. Güç: P=W/t.'),
      sec('Nasıl Öğrenilir?', 'Sürtünmesiz sistemde Ep→Ek dönüşümünü izle; en yüksek noktada Ep max, Ek min olur.'),
      sec('Sınavda Dikkat', 'Sürtünme varsa mekanik enerji korunmaz; ısıya dönüşür. Birim: Joule=Newton·metre.'),
    ],
    keyPoints: ['Ek=½mv²', 'Ep=mgh', 'W=F·d·cosθ', 'P=W/t'],
    commonMistakes: ['½ katsayısını unutmak', 'Ep\'yi kütle yerine ağırlıkla hesaplamak'],
  },
  {
    keywords: ['momentum', 'itme', 'carpismalar'],
    subject: 'Fizik',
    title: 'Momentum ve İtme',
    sections: [
      sec('Ne Nedir?', 'Momentum p=mv. İtme I=F·Δt=p₂−p₁. Momentum korunumu: dış kuvvet yoksa toplam momentum sabittir. Esnek çarpışmada kinetik enerji de korunur; esnek olmayanında korunmaz.'),
      sec('Nasıl Öğrenilir?', 'Çarpışma öncesi/sonrası momentumları ayrı ayrı hesapla; farkı itmeye eşitle.'),
      sec('Sınavda Dikkat', 'Momentum vektöreldir — yönü de yaz. Esnek olmayan çarpışmada enerji kaybı ısı/ses olarak gider.'),
    ],
    keyPoints: ['p=mv', 'I=F·Δt', 'Momentum korunumu: Σp sabit', 'Esnek: Ek korunur; esnek olmayan: korunmaz'],
    commonMistakes: ['Yönü (işareti) hesaba katmamak', 'Esnek/esnek olmayanı karıştırmak'],
  },
  {
    keywords: ['basit makine', 'kaldıraç', 'palanga', 'verim'],
    subject: 'Fizik',
    title: 'Basit Makineler',
    sections: [
      sec('Ne Nedir?', 'Kaldıraç: F·d=F\'·d\' (kuvvet kolu×yük kolu). Palanga: kuvveti n kat azaltır ama yol n kat artar. Eğik düzlem: F=mgh/L. Verim=yararlı iş/toplam iş×100%.'),
      sec('Nasıl Öğrenilir?', 'Her makinede "kuvvet kazancı×yol kaybı=sabit iş" ilkesini uygula; mekanik avantajı hesapla.'),
      sec('Sınavda Dikkat', 'Basit makineler işi azaltmaz; kuvveti azaltıp mesafeyi artırır (iş korunumu).'),
    ],
    keyPoints: ['Kaldıraç: F₁d₁=F₂d₂', 'Palanga: n kat kuvvet azaltma', 'Verim=yararlı/toplam iş', 'İş korunur, kuvvet değişir'],
    commonMistakes: ['Basit makinenin işi azalttığını sanmak', 'Kuvvet kolu ve yük kolunu ters yazmak'],
  },
  {
    keywords: ['basinc', 'pascal', 'sivi basinci', 'akiskan'],
    subject: 'Fizik',
    title: 'Basınç ve Akışkanlar',
    sections: [
      sec('Ne Nedir?', 'Katı basıncı: P=F/S. Sıvı basıncı: P=h·d·g (derinlikle artar). Açık hava basıncı ~1 atm=10¹³ Pa. Pascal prensibi: basınç sıvıda her yöne eşit iletilir (hidrolik pres).'),
      sec('Nasıl Öğrenilir?', 'Sıvı basıncını derinlikle doğru orantılı, yoğunlukla doğru orantılı düşün; kapalı kap formülünü P=h·d·g olarak ezberle.'),
      sec('Sınavda Dikkat', 'Sıvı basıncı kabın şekline değil derinliğe bağlıdır. Hidrolik pres kuvvet çarpanı F₂/F₁=S₂/S₁.'),
    ],
    keyPoints: ['P=F/S', 'Sıvı: P=h·d·g', 'Pascal: basınç eşit iletilir', '1 atm ≈ 10⁵ Pa'],
    commonMistakes: ['Sıvı basıncını kabın şekline bağlamak', 'Yüzey alanını ters yazmak'],
  },
  {
    keywords: ['elektrik devresi', 'seri', 'paralel', 'ohm'],
    subject: 'Fizik',
    title: 'Elektrik Devreleri',
    sections: [
      sec('Ne Nedir?', 'Seri devre: tek yol, akım her yerde aynı, toplam direnç R=R₁+R₂+..., gerilim bölünür. Paralel devre: akım bölünür, gerilim aynı, 1/R=1/R₁+1/R₂+...'),
      sec('Nasıl Öğrenilir?', 'Seri/paralel ayırt et; eşdeğer direnci hesapla; Ohm kanunu V=IR ile gerilim/akım dağılımını bul.'),
      sec('Sınavda Dikkat', 'Paralel devrede eşdeğer direnç en küçük dirençten küçüktür. Seri devrede bir eleman koparsa tüm devre kesilir.'),
    ],
    keyPoints: ['Seri: R=R₁+R₂+...', 'Paralel: 1/R=Σ1/Rᵢ', 'V=IR', 'Paralelde gerilim aynı'],
    commonMistakes: ['Seri/paralel direnç formüllerini karıştırmak', 'Akımın nerede aynı kaldığını unutmak'],
  },
  {
    keywords: ['manyetizma', 'lorentz', 'manyetik alan'],
    subject: 'Fizik',
    title: 'Manyetizma ve Elektromanyetizma',
    sections: [
      sec('Ne Nedir?', 'Manyetik alan B, hareketli yüke F=qv×B kuvveti uygular (Lorentz kuvveti). Manyetik akı Φ=B·A·cosθ. Faraday yasası: indüksiyon EMK\'sı değişen akıya bağlıdır (jeneratör prensibi).'),
      sec('Nasıl Öğrenilir?', 'Sağ el kuralı ile yönü bul; Lorentz kuvvetini F=qvB·sinθ olarak uygula.'),
      sec('Sınavda Dikkat', 'Manyetik kuvvet hıza ve yüke bağlıdır; durgun yüke manyetik kuvvet etki etmez.'),
    ],
    keyPoints: ['F=qvB sinθ', 'Φ=B·A·cosθ', 'Faraday: EMK=−dΦ/dt', 'Sağ el kuralı yön için'],
    commonMistakes: ['Durgun yüke manyetik kuvvet uygulamaya çalışmak', 'Yön kuralını karıştırmak'],
  },
  {
    keywords: ['yarim omur', 'radyoaktivite', 'nukleer'],
    subject: 'Fizik',
    title: 'Radyoaktivite ve Yarı Ömür',
    sections: [
      sec('Ne Nedir?', 'Radyoaktif çekirdek kendiliğinden parçacık/ışınım yayar: α (helyum), β (elektron), γ (enerji). Yarı ömür: bir maddenin yarısının bozunması için geçen süre. N=N₀·(1/2)^(t/T½).'),
      sec('Nasıl Öğrenilir?', 'Yarı ömür formülünü ezberle; kaç yarı ömür geçtiğini t/T½ ile bul.'),
      sec('Sınavda Dikkat', 'Her yarı ömür başına miktar yarıya iner. α parçacığı +2 yüklü helyum çekirdeğidir.'),
    ],
    keyPoints: ['N=N₀·(1/2)^(t/T½)', 'α=⁴₂He, β=elektron, γ=foton', 'Yarı ömür sabittir', 'Bozunma üstel azalır'],
    commonMistakes: ['Yarı ömür sayısını yanlış hesaplamak', 'α/β/γ parçacıklarını karıştırmak'],
  },
  {
    keywords: ['optik', 'ayna', 'mercek', 'yansima'],
    subject: 'Fizik',
    title: 'Optik: Ayna ve Mercek',
    sections: [
      sec('Ne Nedir?', 'Düzlem aynada görüntü cisimle aynı boyutta, sanal ve düz. Çukur aynada gerçek/ters görüntü; tümsek aynada her zaman sanal/düz. İnce kenarlı mercek yakınsak (f>0), kalın kenarlı ıraksak (f<0).'),
      sec('Nasıl Öğrenilir?', 'Ayna formülü 1/f=1/d+1/d\' ve büyütme M=−d\'/d ile çalış; mercekte aynı formül geçerlidir.'),
      sec('Sınavda Dikkat', 'İnce kenarlı mercekte görüntü cisim mesafesine göre gerçek/sanal değişir. Düzlem aynada görüntü mesafesi=cisim mesafesi.'),
    ],
    keyPoints: ['1/f=1/d+1/d\'', 'M=−d\'/d', 'Çukur ayna: f>0', 'Düzlem ayna: görüntü=sanal,düz,eşit'],
    commonMistakes: ['İnce/kalın kenarlı işaretini karıştırmak', 'Gerçek/sanal görüntüyü yanlış sınıflamak'],
  },
  {
    keywords: ['doppler', 'ses', 'frekans', 'dalga'],
    subject: 'Fizik',
    title: 'Dalga Olayları ve Doppler',
    sections: [
      sec('Ne Nedir?', 'Dalga hızı v=f·λ. Enine dalga (ip, ışık) ve boyuna dalga (ses) ayrımı: ses boyuna, ışık eninedir. Doppler etkisi: kaynak/yörünge hareketi frekansı değiştirir (ambulans sesi).'),
      sec('Nasıl Öğrenilir?', 'v=f·λ üçgenini ezberle; bir değişkeni sabit tutarak diğer ikisi arasındaki ilişkiyi düşün.'),
      sec('Sınavda Dikkat', 'Kaynak yaklaşıyorsa frekans artar (perde yükselir); uzaklaşıyorsa azalır. Ses boşlukta yayılmaz.'),
    ],
    keyPoints: ['v=f·λ', 'Ses=boyuna, ışık=enine', 'Doppler: yaklaş→f artar', 'Ses boşlukta yayılmaz'],
    commonMistakes: ['f ve λ ters orantısını karıştırmak', 'Sesin boşlukta yayıldığını sanmak'],
  },
  {
    keywords: ['termodinamik', 'isi', 'entropi', 'kalorimetre'],
    subject: 'Fizik',
    title: 'Isı ve Termodinamik',
    sections: [
      sec('Ne Nedir?', 'Isı Q=mc·ΔT (özısı×kütle×sıcaklık değişimi). İç enerji U: ideal gazda yalnızca sıcaklığa bağlı. Birinci kanun: ΔU=Q−W. Entropi: düzensizliğin ölçüsü, evrenin entropisi artar.'),
      sec('Nasıl Öğrenilir?', 'Q=mcΔT ile ısı hesabını yap; birinci kanunda işaretleri (W sistemin yaptığı iş) doğru kullan.'),
      sec('Sınavda Dikkat', 'İç enerji sıcaklıkla doğru orantılıdır; basınç/hacimden bağımsız değil. Entropi daima artar (izole sistemde).'),
    ],
    keyPoints: ['Q=mcΔT', 'ΔU=Q−W', 'İç enerji=T ile artar', 'Entropi izole sistemde artar'],
    commonMistakes: ['Q ve W işaretlerini karıştırmak', 'İç enerjiyi basınçla ilişkilendirmek'],
  },

  // ==================== KİMYA — EK ====================
  {
    keywords: ['kimyasal bag', 'iyonik', 'kovalent', 'metal bag'],
    subject: 'Kimya',
    title: 'Kimyasal Bağlar',
    sections: [
      sec('Ne Nedir?', 'İyonik bağ: metal+ametal elektron alışverişi (NaCl). Kovalen bağ: ametaller elektron paylaşımı (H₂O). Metalik bağ: metal atomları serbest elektron deniziyle bağlanır. Hidrojen bağı: H−F/O/N ile polar moleküller arası özel etkileşim.'),
      sec('Nasıl Öğrenilir?', 'Metal-ametal → iyonik; ametal-ametal → kovalen; metal-metal → metalik. En güçlü bağlar: iyonik ve kovalent; zayıf: hidrojen, Van der Waals.'),
      sec('Sınavda Dikkat', 'Hidrojen bağı yalnızca F,O,N\'ye bağlı H\'de görülür. Metalik bağ elektron denizi modeliyle açıklanır.'),
    ],
    keyPoints: ['İyonik: metal+ametal', 'Kovalen: ametal+ametal', 'Metalik: metal+metal', 'Hidrojen bağı: F,O,N−H'],
    commonMistakes: ['Kovalen/iyonik ayrımını unutmamak', 'Hidrojen bağını her molekülde aramak'],
  },
  {
    keywords: ['molekul geometrisi', 'vsepr', 'sekil'],
    subject: 'Kimya',
    title: 'Molekül Geometrisi',
    sections: [
      sec('Ne Nedir?', 'VSEPR teorisi: elektron çiftleri birbirini iter; molekül şekli elektron çifti sayısına göre belirlenir. Doğrusal (2), üçgen düzlemsel (3), tetrahedral (4), sekiz yüzlü (6). Polarite: geometri simetrik değilse polar.'),
      sec('Nasıl Öğrenilir?', 'Merkez atomun bağ çiftini + tek çift sayısını hesapla; geometrik şekli tahmin et.'),
      sec('Sınavda Dikkat', 'Simetrik moleküller (CO₂, CH₄) apolar; asimetrik (H₂O, NH₃) polar. Polar moleküller hidrojen bağı kurabilir.'),
    ],
    keyPoints: ['VSEPR: elektron çiftleri iter', 'Tetrahedral: 4 bağ çifti', 'Simetrik=apolar, asimetrik=polar', 'Tek çift geometrik şekli değiştirir'],
    commonMistakes: ['Bağ çiftini tek çiftle karıştırmak', 'Polariteyi yalnızca elektronegatiflik farkına bağlamak'],
  },
  {
    keywords: ['gaz yasaları', 'boyle', 'charles', 'avogadro', 'ideal gaz'],
    subject: 'Kimya',
    title: 'Gaz Yasaları',
    sections: [
      sec('Ne Nedir?', 'Boyle: P·V=sabit (T sabit). Charles: V/T=sabit (P sabit). Avogadro: V/n=sabit (T,P sabit). İdeal gaz: PV=nRT. Kısmi basınç: Pᵢ=xᵢ·P_toplam (Dalton).'),
      sec('Nasıl Öğrenilir?', 'Hangi değişken sabit sorusunu sor; ilgili yasayı uygula. Birimler: P→atm/Pascal, V→L/mL, T→K (°C+273).'),
      sec('Sınavda Dikkat', 'Sıcaklık her zaman Kelvin olmalı. Kısmi basınç toplam basıncın mol kesriyle çarpımıdır.'),
    ],
    keyPoints: ['PV=nRT', 'P·V=sabit (T sabit)', 'T her zaman Kelvin', 'Pᵢ=xᵢ·P_toplam'],
    commonMistakes: ['Sıcaklığı Celsius kullanmak', 'Yasaları karıştırmak (hangisi hangi değişken sabit)'],
  },
  {
    keywords: ['asit', 'baz', 'ph', 'notrl', 'tuz'],
    subject: 'Kimya',
    title: 'Asit-Baz ve pH',
    sections: [
      sec('Ne Nedir?', 'Arrhenius: asit H⁺ verir, baz OH⁻ verir. Brønsted-Lowry: asit proton verir, baz kabul eder. pH=−log[H⁺]; pH<7 asit, pH=7 nötr, pH>7 baz. pOH+pH=14 (25°C).'),
      sec('Nasıl Öğrenilir?', 'pH skalasını ezberle (0-6 asit, 7 nötr, 8-14 baz); her pH birimi 10 kat derişim farkıdır.'),
      sec('Sınavda Dikkat', 'pH 7 nötr sadece 25°C saf suda; başka sıcaklıkta değişir. pH bir birim azalınca [H⁺] 10 kat artar.'),
    ],
    keyPoints: ['pH=−log[H⁺]', 'pH+pOH=14', 'Her birim 10 kat fark', 'Nötrleşme: asit+baz→tuz+su'],
    commonMistakes: ['pH\'yi derişim sanmak', 'pH 7\'nin her sıcaklıkta nötr olduğunu sanmak'],
  },
  {
    keywords: ['tepkime', 'denge', 'k', 'le chatelier'],
    subject: 'Kimya',
    title: 'Tepkime Dengele ve Le Chatelier',
    sections: [
      sec('Ne Nedir?', 'Denge sabiti K=[ürünler]^katsayı/[reaktifler]^katsayı. Le Chatelier: dengeyi bozan etkiye sistem ters yönde yanıt verir. K>T ise ürünler lehine; K<1 reaktifler lehine.'),
      sec('Nasıl Öğrenilir?', 'K ifadesini tepkime denklemesinden yaz; derişim/basınç/sıcaklık değişiminin dengeyi hangi yöne kaydıracağını Le Chatelier ile tahmin et.'),
      sec('Sınavda Dikkat', 'K sabit sıcaklıkta sabittir; dengeyi bozmadan K değişmez. Sıcaklık değişimi K\'yı değiştirir.'),
    ],
    keyPoints: ['K=ürünler/reaktifler', 'Le Chatelier: dengeyi bozan→ters tepki', 'K sadece sıcaklıkla değişir', 'K>1 ürün lehine'],
    commonMistakes: ['K\'yı derişimle değiştirmeye çalışmak', 'Sıcaklığın dengeyi nasıl etkilediğini unutmamak'],
  },
  {
    keywords: ['periyodik tablo', 'grup', 'periyot', 'metal', 'ametal'],
    subject: 'Kimya',
    title: 'Periyodik Tablo',
    sections: [
      sec('Ne Nedir?', 'Periyotlar yatay (enerji seviyesi), gruplar dikey (benzer özellik). Soldan sağa: atom yarıçapı küçülür, elektronegatiflik artar. Yukarıdan aşağıya: atom yarıçapı büyür, metalik karakter artar.'),
      sec('Nasıl Öğrenilir?', 'Trendleri "soldan sağa küçülür, yukarıdan aşağıya büyür" kalıbıyla ezberle; 1A=alkali metaller, 7A=halojenler.'),
      sec('Sınavda Dikkat', 'En elektronegatif element F\'dir. Soy gazlar kararlıdır (tam dolu yörünge).'),
    ],
    keyPoints: ['Periyot=yatay, grup=dikey', 'Soldan sağa: yarıçap↓, EN↑', 'Yukarıdan aşağıya: yarıçap↑, metalik↑', 'EN en yüksek: F'],
    commonMistakes: ['Atom yarıçapı trendini ters yazmak', 'Grup ve periyot kavramlarını karıştırmak'],
  },
  {
    keywords: ['mol', 'avogadro', 'mol kütlesi', 'dagitim'],
    subject: 'Kimya',
    title: 'Mol Kavramı',
    sections: [
      sec('Ne Nedir?', '1 mol = 6,02×10²³ tanecik. Mol kütlesi = atomik kütle (g/mol). n=m/M; n=V/22,4 (STP gaz); n=V·d/(M·...) gaz yoğunluğu formülleri. Birimler: kütle→gram, hacim→litre.'),
      sec('Nasıl Öğrenilir?', '"Kaç mol?" sorularında önce kütle/hacim → n formülünü kur; sonra tanecik sayısı için n×Nₐ kullan.'),
      sec('Sınavda Dikkat', 'STP\'de 1 mol ideal gaz=22,4 L. Mol kütlesi sayısal olarak atomik kütleye eşittir (g/mol).'),
    ],
    keyPoints: ['Nₐ=6,02×10²³', 'n=m/M', 'STP\'de 1 mol gaz=22,4 L', 'n=N/Nₐ'],
    commonMistakes: ['Kütle/hacim birimlerini karıştırmak', 'STP sıcaklığını (0°C) unutmak'],
  },
  {
    keywords: ['celik', 'alaşim', 'korozyon', 'metaller'],
    subject: 'Kimya',
    title: 'Metaller, Alaşımlar ve Korozyon',
    sections: [
      sec('Ne Nedir?', 'Alaşım: iki veya daha fazla metalin (veya metal+ametal) karışımı — çelik (Fe+C), pirinç (Cu+Zn), bronz (Cu+Sn). Korozyon: metalin oksitlenerek aşınması; Fe₂O₃·xH₂O (pas).'),
      sec('Nasıl Öğrenilir?', 'Alaşım bileşenlerini tablo gibi ezberle; korozyon koşullarını (oksijen+neme) ve önleme yöntemlerini öğren.'),
      sec('Sınavda Dikkat', 'Paslanmaz çelik krom alaşımıdır; krom oksit tabakası koruma sağlar. Bakır korozyona dirençlidir.'),
    ],
    keyPoints: ['Çelik=Fe+C', 'Pirinç=Cu+Zn', 'Bronz=Cu+Sn', 'Paslanmaz çelik=Fe+Cr'],
    commonMistakes: ['Alaşım bileşenlerini karıştırmak', 'Korozyon önleme yöntemlerini karıştırmak'],
  },
  {
    keywords: ['organik kimya', 'fonksiyonel grup', 'hidrokarbon', 'alkol'],
    subject: 'Kimya',
    title: 'Organik Kimya Temelleri',
    sections: [
      sec('Ne Nedir?', 'Organik bileşikler karbon iskeletlidir. Fonksiyonel gruplar: −OH (alkol), −COOH (karboksilik asit), −CHO (aldehit), −NH₂ (amin). Hidrokarbonlar: alkan (tekli), alken (çift), alkin (üçlü).'),
      sec('Nasıl Öğrenilir?', 'Fonksiyonel grup tablosunu ezberle; karbon sayısı ve doygunlukla isimlendirme yap.'),
      sec('Sınavda Dikkat', 'Aromatik bileşikler (benzen halkası) özel kararlılığa sahiptir. Fonksiyonel grup adı bileşiğin adını belirler.'),
    ],
    keyPoints: ['−OH=alkol', '−COOH=karboksilik asit', '−CHO=aldehit', 'Alkan/alken/alkin=doygunluk'],
    commonMistakes: ['Fonksiyonel grupları karıştırmak', 'Doygunluk (tekli/çift/üçlü bağ) kavramını unutmamak'],
  },
  {
    keywords: ['osmotik basinc', 'coltlu', 'seyreltme'],
    subject: 'Kimya',
    title: 'Çözeltiler ve Osmotik Basınç',
    sections: [
      sec('Ne Nedir?', 'Osmotik basınç: yarı geçiren zarın iki yanında derişim farkından doğan basınç. π=iMRT (i=iyon sayısı, M=molarite). Çözünürlük: sıcaklık ve çözücü cinsi ile değişir. Molalite=m/n(kg çözücü).'),
      sec('Nasıl Öğrenilir?', 'π=iMRT formülünü ezberle; i değerini bileşiğin iyon sayısından bul.'),
      sec('Sınavda Dikkat', 'Osmotik basınç derişimle doğru orantılıdır; sıcaklıkla da artar. i>1 ise bileşik iyonik bileşiktir.'),
    ],
    keyPoints: ['π=iMRT', 'i=iyon sayısı', 'Molalite=m/kg çözücü', 'Derişim artarsa π artar'],
    commonMistakes: ['i değerini unutmamak', 'Molarite ile molaliteyi karıştırmak'],
  },

  // ==================== BİYOLOJİ — EK ====================
  {
    keywords: ['fotosentez', 'calvin', 'isik tepkineleri'],
    subject: 'Biyoloji',
    title: 'Fotosentez Detayları',
    sections: [
      sec('Ne Nedir?', 'Işık tepkineleri: tilakoid zarında, ışık enerjisiyle ATP+NADPH üretimi ve O₂ açığa çıkması. Calvin döngüsü: stroma\'da CO₂\'nin glukoza dönüştürülmesi (ışık gerektirmez).'),
      sec('Nasıl Öğrenilir?', 'Işık tepkimeleri=enerji üretimi+O₂, Calvin=karbon sabitleme. Yerleri farklı: tilakoid vs stroma.'),
      sec('Sınavda Dikkat', 'Işık tepkineleri ışık gerektirir, Calvin ışık gerektirmez (karanlık faz denir ama karanlıkta olmaz — ışık ürünlerine bağlı).'),
    ],
    keyPoints: ['Işık tepkimeleri: tilakoid, ATP+NADPH+O₂', 'Calvin: stroma, CO₂→glukoz', 'Klorofil ışığı emer, O₂ üretir', 'Calvin ışık gerektirmez'],
    commonMistakes: ['Calvin\'i "karanlık faz" sanıp karanlıkta işlediğini düşünmek', 'O₂\'nin hangi evrede açığa çıktığını karıştırmak'],
  },
  {
    keywords: ['hucre solunumu', 'atp', 'krebs', 'elektron tasima'],
    subject: 'Biyoloji',
    title: 'Hücresel Solunum',
    sections: [
      sec('Ne Nedir?', 'Glukozun O₂ ile parçalanıp ATP üretmesi. Aşamalar: glikoliz (sitoplazma, 2 ATP), Krebs döngüsü (mitokondri matriksi, 2 ATP), elektron taşıma zinciri (iç zar, ~32-34 ATP). Toplam ~36-38 ATP/glukoz.'),
      sec('Nasıl Öğrenilir?', 'Oksijenli/oksijensiz ayrımını öğren; oksijensizde yalnızca glikoliz olur (2 ATP, laktik asit/etanol).'),
      sec('Sınavda Dikkat', 'ETS en çok ATP üreten evredir; O₂ son elektron alıcısıdır. Oksijensiz solunumda net 2 ATP üretilir.'),
    ],
    keyPoints: ['Glikoliz: sitoplazma, 2 ATP', 'Krebs: matriks', 'ETS: iç zar, ~32 ATP', 'Toplam: ~36-38 ATP'],
    commonMistakes: ['ETS\'nin nerede olduğunu unutmamak', 'Oksijensiz solunumda ATP sayısını yanlış bilmek'],
  },
  {
    keywords: ['enzim', 'aktif bolge', 'substrat', 'inhibisyon'],
    subject: 'Biyoloji',
    title: 'Enzimler',
    sections: [
      sec('Ne Nedir?', 'Enzimler protein yapılı biyolojik katalizörlerdir; tepkimeyi hızlandırır, kendileri değişmez. Aktif bölge substratı tanır (anahtar-kilit modeli). pH ve sıcaklık optimumu vardır; yüksek sıcaklık denatürasyona yol açar.'),
      sec('Nasıl Öğrenilir?', 'Enzim+substrat→enzim-substrat kompleksi→ürün+serbest enzim döngüsünü öğren. Rekabetçi/nonrekabetçi inhibisyonu ayır.'),
      sec('Sınavda Dikkat', 'Enzimler tepkimeyi başlatmaz, hızlandırır. Optimum pH/sıcaklığın dışında aktivite düşer.'),
    ],
    keyPoints: ['Enzim=protein katalizör', 'Aktif bölge substratı tanır', 'Denatürasyon: şekil bozulması', 'Rekabetçi inhibisyon aktif bölgeyi kaplar'],
    commonMistakes: ['Enzimin tepkimeyi başlattığını sanmak', 'Denatürasyonun geri dönüşümlü olduğunu sanmak'],
  },
  {
    keywords: ['protein sentezi', 'transkripsiyon', 'translasyon', 'rna'],
    subject: 'Biyoloji',
    title: 'Protein Sentezi',
    sections: [
      sec('Ne Nedir?', 'Transkripsiyon: DNA→mRNA (çekirdekte, RNA polimeraz). Translasyon: mRNA→protein (ribozomda, tRNA ile). Kodon: 3 nükleotid = 1 aminoasit. Başlangıç kodonu AUG, dur kodonları UAA/UAG/UGA.'),
      sec('Nasıl Öğrenilir?', 'DNA→mRNA→protein akışını ezberle; kodon tablosunu nasıl kullanacağını öğren.'),
      sec('Sınavda Dikkat', 'mRNA\'daki U (urasil) DNA\'daki T (timine) karşılığıdır. Her aminoasit birden fazla kodonla kodlanabilir (dejenere kod).'),
    ],
    keyPoints: ['Transkripsiyon: DNA→mRNA', 'Translasyon: mRNA→protein', 'Kodon=3 nükleotid=1 aa', 'AUG=başlangıç, UAA/UAG/UGA=duruş'],
    commonMistakes: ['mRNA ve DNA nükleotidlerini karıştırmak', 'Kodon sayısı ile aminoasit sayısını karıştırmak'],
  },
  {
    keywords: ['hucre organelleri', 'golgi', 'lizozom', 'ribozom'],
    subject: 'Biyoloji',
    title: 'Hücre Organelleri',
    sections: [
      sec('Ne Nedir?', 'Çekirdek: genetik bilgi. Ribozom: protein sentezi. Endoplazmik retikulum: protein/lipid taşıma. Golgi: paketleme ve salgılama. Lizozom: sindirim (oto-faji). Mitokondri: ATP. Kloroplast: fotosentez (bitki).'),
      sec('Nasıl Öğrenilir?', 'Her organelin "görev kartını" ezberle; "hangi organele ait?" sorularında fonksiyon ipucu ver.'),
      sec('Sınavda Dikkat', 'Golgi = paketleme/salgılama; lizozom = sindirim; peroksizom = detoksifikasyon. Prokaryotlarda zarlı organel yoktur.'),
    ],
    keyPoints: ['Ribozom: protein', 'Golgi: paketleme', 'Lizozom: sindirim', 'Mitokondri: ATP'],
    commonMistakes: ['Golgi ve lizozom fonksiyonlarını karıştırmak', 'Hangi organele ait olduğunu unutmamak'],
  },
  {
    keywords: ['bagisiklik', 'antikor', 'antijen', 'b hucresi', 't hucresi'],
    subject: 'Biyoloji',
    title: 'Bağışıklık Sistemi',
    sections: [
      sec('Ne Nedir?', 'Antijen: yabancı madde. Antikor: B hücrelerinin ürettiği savunma proteinleri. T hücreleri: hücresel bağışıklık (sitotoksik T hücreleri enfekte hücreleri yok eder). Doğal vs edinilmiş, aktif vs pasif bağışıklık türleri vardır.'),
      sec('Nasıl Öğrenilir?', 'Humoral (antikor) vs hücresel (T hücre) ayrımını öğren; aşı=edinilmiş aktif, serum=edinilmiş pasif.'),
      sec('Sınavda Dikkat', 'Aşı vücudun kendisi antikor üretmesini sağlar (aktif); hazır antikor verilirse pasiftir. Alerji aşırı immün tepkidir.'),
    ],
    keyPoints: ['Antijen=yabancı, antikor=savunma', 'B hücresi→antikor (humoral)', 'T hücresi→hücresel bağışıklık', 'Aşı=aktif, serum=pasif'],
    commonMistakes: ['Aktif/pasif bağışıklığı karıştırmak', 'Alerjiyi enfeksiyon sanmak'],
  },
  {
    keywords: ['dolaşım', 'kalp', 'atardamar', 'toplardamar', 'kucuk buyuk dolasim'],
    subject: 'Biyoloji',
    title: 'Dolaşım Sistemi',
    sections: [
      sec('Ne Nedir?', 'Büyük dolaşım: sol ventrikül→aort→vücut→vena kava→sağ atriyum. Küçük dolaşım: sağ ventrikül→akciğer atardamarı→akciğer→akciğer toplardamarı→sol atriyum. Kapakçıklar kanın geri akmasını önler.'),
      sec('Nasıl Öğrenilir?', 'Küçük/büyük dolaşım yolunu şema gibi çiz; oksijenlenme nerede olur (akciğer) vs dağıtım nerede (vücut) ayır.'),
      sec('Sınavda Dikkat', 'Akciğer atardamarı oksijensiz kan taşır (istisna). Tüm toplardamarlar oksijensiz kan taşır.'),
    ],
    keyPoints: ['Büyük: kalp→vücut→kalp', 'Küçük: kalp→akciğer→kalp', 'Kapakçıklar geri akışı önler', 'Akciğer atardamarı istisnadır'],
    commonMistakes: ['Küçük/büyük dolaşımı karıştırmak', 'Akciğer atardamarının istisna olduğunu unutmamak'],
  },
  {
    keywords: ['sinir sistemi', 'noron', 'sinaps', 'aksiyon potansiyeli'],
    subject: 'Biyoloji',
    title: 'Sinir Sistemi',
    sections: [
      sec('Ne Nedir?', 'Noron: dendrit→gövde→akson→sinaptik uç. Aksiyon potansiyeli: Na⁺/K⁺ pompalarıyla oluşan elektriksel sinyal. Sinaps: nörotransmitter ile sinyal iletimi. Miyelin kılıf hızı artırır (saltatuvar iletim).'),
      sec('Nasıl Öğrenilir?', 'Sinapsın kimyasal olduğunu hatırla; Na⁺ girişi=depolarizasyon, K⁺ çıkışı=repolarizasyon.'),
      sec('Sınavda Dikkat', 'Otonom sinir sistemi istem dışı çalışır; sempatik "savaş-korunma", parasempatik "dinlenme" yanıtıdır.'),
    ],
    keyPoints: ['Na⁺ girişi=depolarizasyon', 'K⁺ çıkışı=repolarizasyon', 'Miyelin hızı artırır', 'Sempatik=savaş, parasempatik=dinlenme'],
    commonMistakes: ['Sinapsı elektriksel sanmak', 'Na⁺/K⁺ rollarını karıştırmak'],
  },
  {
    keywords: ['boşaltım', 'nefrol', 'glomerul', 'nefron'],
    subject: 'Biyoloji',
    title: 'Boşaltım Sistemi',
    sections: [
      sec('Ne Nedir?', 'Nefron: glomerulus (filtrasyon) + Bowman kapsülü + tübüller (reabsorpsiyon+salgılama). Filtrasyonda su, glikoz, iyonlar süzülür; tübüllerde gerekli maddeler geri emilir. İdrar: su+üre+tuz.'),
      sec('Nasıl Öğrenilir?', 'Filtrasyon→reabsorpsiyon→salgılama sırasını öğren; hangi maddenin nerede geri emildiğini ayır.'),
      sec('Sınavda Dikkat', 'Protein ve kan hücreleri glomerulustan süzülmez (büyük molekül). Glikoz tamamen geri emilir (diyabet yoksa).'),
    ],
    keyPoints: ['Glomerulus: filtrasyon', 'Tübüller: reabsorpsiyon', 'İdrar=su+üre+tuz', 'Protein süzülmez'],
    commonMistakes: ['Filtrasyon ve reabsorpsiyonu karıştırmak', 'Glikozun süzüldüğünü sanmak'],
  },
  {
    keywords: ['ekosistem', 'besin zinciri', 'ayristirici', 'biyom'],
    subject: 'Biyoloji',
    title: 'Ekosistem ve Besin Zincirleri',
    sections: [
      sec('Ne Nedir?', 'Üretici (bitki) → birincil tüketici (otçul) → ikincil tüketici (etçil) → ayrıştırıcı (bakteri/mantar). Enerji %10 aktarılır (10\'lar kuralı). Biyom: iklim kuşağına göre ekosistem türü (çöl, orman, tundra).'),
      sec('Nasıl Öğrenilir?', 'Besin zincirini yukarıdan aşağı oku; biyomları iklimle ilişkilendir (çöl=kurak, tundra=soğuk, yağmur ormanı=yağışlı).'),
      sec('Sınavda Dikkat', 'Ayrıştırıcılar zincirin "son" basamağıdır ama maddenin geri dönüşünü sağlar; enerji zincirinden ayrılır.'),
    ],
    keyPoints: ['10\'lar kuralı: %10 enerji aktarımı', 'Ayrıştırıcı=madde döngüsü', 'Biyom=iklim kuşağı ekosistemi', 'Üretici=enerji girişi'],
    commonMistakes: ['%10 kuralını unutmamak', 'Ayrıştırıcıları zincir dışı sanmak'],
  },
  {
    keywords: ['populasyon', 'karsilastirma', 'dogal secilim', 'adaptasyon'],
    subject: 'Biyoloji',
    title: 'Popülasyon ve Evrim',
    sections: [
      sec('Ne Nedir?', 'Popülasyon: aynı türde bireyler topluluğu. Doğal seçilim: uygun varyasyonlar hayatta kalır ve ürer. Adaptasyon: çevreye uyum sağlayan özellik (değişim). Mutasyon: DNA\'da rastgele değişim — evrimin ham maddesi.'),
      sec('Nasıl Öğrenilir?', 'Varyasyon→seçilim→adaptasyon zincirini öğren; Lamark (kazanılmış özellik) vs Darwin (doğal seçilim) ayrımını yap.'),
      sec('Sınavda Dikkat', 'Doğal seçilim rastgele değildir — ortam koşulları belirler. Kazanılmış özellikler kalıtsal değildir.'),
    ],
    keyPoints: ['Doğal seçilim=uygun varyasyon seçilir', 'Mutasyon=evrimin ham maddesi', 'Adaptasyon=çevreye uyum', 'Lamark≠Darwin'],
    commonMistakes: ['Lamarkçı "kullanılan organ gelişir" düşüncesini benimsemek', 'Doğal seçilimi rastgele sanmak'],
  },

  // ==================== EDEBİYAT — EK ====================
  {
    keywords: ['nazim birimi', 'hece', 'dize', 'dortluk'],
    subject: 'Edebiyat',
    title: 'Nazım Birimi ve Ölçü',
    sections: [
      sec('Ne Nedir?', 'Dize: nazımın bir satırı. Dörtlük: 4 dizelik bölüm. Hece ölçüsü: hece sayısı sabit (7,8,11 heceli). Aruz: uzun-kısa hece dizilişi. Kafiye: dizelerin son ses benzerliği.'),
      sec('Nasıl Öğrenilir?', 'Hece ölçüsünde sadece hece sayısı önemli; aruzda uzunluk-kısalık dizilişi de önemli. Uyak türlerini (düz/iç/zengin) ayır.'),
      sec('Sınavda Dikkat', 'Hece ölçüsü halk şiirinde, aruz divan şiirinde yaygın. "Tam uyak" son seslerin tamamen aynı olmasıdır.'),
    ],
    keyPoints: ['Dize=nazım satırı', 'Dörtlük=4 dize', 'Hece=sabit hece sayısı', 'Aruz=uzun-kısa hece'],
    commonMistakes: ['Hece ve aruz ölçüsünü karıştırmak', 'Uyak türlerini ayırt edememek'],
  },
  {
    keywords: ['edebiyat akımları', 'romantizm', 'realizm', 'natüralizm', 'sürrealizm'],
    subject: 'Edebiyat',
    title: 'Edebiyat Akımları',
    sections: [
      sec('Ne Nedir?', 'Romantizm: duygu, hayal, bireysellik (18-19. yy). Realizm: toplumsal gerçekliği objektif anlatım (Balzac, Stendhal). Natüralizm: determinizm, biyolojik/sosyal etkenler (Zola). Sürrealizm: bilinçaltı, rüya, otomatik yazım (Breton).'),
      sec('Nasıl Öğrenilir?', 'Her akımın anahtar kelimesini ezberle: romantizm=duygu, realizm=gerçek, natüralizm=determinizm, sürrealizm=bilinçaltı.'),
      sec('Sınavda Dikkat', 'Akımlar kronolojik sırayla gelir; bir akımın karşıtı olarak sonrakini düşün. Türk edebiyatında Garip=surrealizmden etkilenir.'),
    ],
    keyPoints: ['Romantizm: duygu/hayal', 'Realizm: objektif gerçek', 'Natüralizm: determinizm', 'Sürrealizm: bilinçaltı'],
    commonMistakes: ['Akım kronolojisini karıştırmak', 'Realizm ve natüralizmi aynı sanmak'],
  },
  {
    keywords: ['hikaye', 'olay orgusu', 'karakter', 'romantic'],
    subject: 'Edebiyat',
    title: 'Hikaye ve Olay Örgüsü',
    sections: [
      sec('Ne Nedir?', 'Hikaye: kısa, yoğun, tek olay örgülü anlatı. Öğe: kahraman, mekan, zaman, olay. Yapı: giriş-gelişme-sonuç. Karakter tipleri: düz (statik) ve yuvarlak (gelişim gösteren).'),
      sec('Nasıl Öğrenilir?', 'Olay örgüsünü başlangıç-kırılma noktası-zirve-sonuç olarak çiz; karakterin değişimini izle.'),
      sec('Sınavda Dikkat', 'Roman çok olay örgülü, hikaye tek olay örgülüdür. "Düz karakter" baştan sona değişmez.'),
    ],
    keyPoints: ['Hikaye=tek olay örgüsü', 'Karakter: kahraman/mekan/zaman/olay', 'Düz=değişmez, yuvarlak=gelişir', 'Roman=çok olay, hikaye=tek olay'],
    commonMistakes: ['Hikaye ve romanı karıştırmak', 'Karakter tiplerini ayırt edememek'],
  },
  {
    keywords: ['tiyatro', 'komedi', 'tragedya', 'dram'],
    subject: 'Edebiyat',
    title: 'Tiyatro Türleri',
    sections: [
      sec('Ne Nedir?', 'Tragedya: acıklı son, kahraman düşer (Antigone). Komedi: güldürücü, mutlu son (Yunan). Dram: ciddi konu, gerçekçi (Ibsen). Trajedi-antik, komedi-modern ayrımını öğren.'),
      sec('Nasıl Öğrenilir?', 'Türü sonuca göre ayır: trajedi=kötü son, komedi=iyi son, dram=karma/gerçekçi.'),
      sec('Sınavda Dikkat', 'Komedi "güldürü" değil "hata düzeltme" işlevi görür. Modern tiyatroda trajedi nadirdir, dram hakimdir.'),
    ],
    keyPoints: ['Tragedya: acıklı son', 'Komedi: güldürücü son', 'Dram: ciddi/gerçekçi', 'Trajedi→dram evrimi'],
    commonMistakes: ['Komedi ve trajediyi karıştırmak', 'Dramı komedi sanmak'],
  },
  {
    keywords: ['deneme', 'makale', 'soylesi', 'gezi yazisi'],
    subject: 'Edebiyat',
    title: 'Düşünce ve İnceleme Türleri',
    sections: [
      sec('Ne Nedir?', 'Deneme: kişisel düşünce, serbest biçim (Montaigne). Makale: nesnel, bilgilendirici (gazete/dergi). Söyleşi: konuşma, sesli anlatım. Gezi yazısı: gezilen yerlerin betimlemesi. Eleştiri: eser değerlendirmesi.'),
      sec('Nasıl Öğrenilir?', 'Deneme=öznel/kişisel, makale=nesnel/bilgilendirici, söyleşi=sözlü, gezi=mekan betimlemesi.'),
      sec('Sınavda Dikkat', 'Deneme bilimsel değildir; makale nesnellik iddia eder. Söyleşi konuşma diline yakındır.'),
    ],
    keyPoints: ['Deneme=öznel düşünce', 'Makale=nesnel bilgi', 'Söyleşi=sözlü anlatım', 'Gezi=yazı betimleme'],
    commonMistakes: ['Deneme ve makaleyi karıştırmak', 'Eleştiriyi haber sanmak'],
  },
  {
    keywords: ['dunya edebiyatı', 'homer', 'dante', 'goethe', 'dostoyevski'],
    subject: 'Edebiyat',
    title: 'Dünya Edebiyatı Temsileri',
    sections: [
      sec('Ne Nedir?', 'Homeros: İlyada/Odysseia (epik). Dante: İlahi Komedya (virgül). Shakespeare: Hamlet/Macbeth (trajedi). Dostoyevski: Suç ve Ceza (psikolojik). Tolstoy: Savaş ve Barış (epik).'),
      sec('Nasıl Öğrenilir?', 'Her yazarın bir eserini ve türünü eşleştir: Homeros=epik, Shakespeare=trajedi, Dostoyevski=psikolojik.'),
      sec('Sınavda Dikkat', 'Dante\'nin İlahi Komedya\'sı İtalyan edebiyatının başyapıtıdır; İslam ve Hristiyan unsurları içerir.'),
    ],
    keyPoints: ['Homeros=İlyada/Odysseia', 'Dante=İlahi Komedya', 'Shakespeare=Hamlet', 'Dostoyevski=Suç ve Ceza'],
    commonMistakes: ['Yazar-eser eşleştirmelerini karıştırmak', 'Dante\'nin İslam etkisini unutmamak'],
  },

  // ==================== TARİH — EK ====================
  {
    keywords: ['ilk türk devletleri', 'hun', 'gokturk', 'uygur', 'karahanli'],
    subject: 'Tarih',
    title: 'İlk Türk Devletleri',
    sections: [
      sec('Ne Nedir?', 'Hun Devleti (MÖ 220): ilk Türk devleti, Mete Han. Göktürk (552-744): ilk Türk devleti adıyla, Orhun Yazıtları. Uygur (745-840): ilk Türk devleti Müslüman olmayanlar arasında, matbaa kullanan ilk Türk topluluğu. Karahanlılar (840-1212): ilk Müslüman Türk devleti.'),
      sec('Nasıl Öğrenilir?', 'Kronolojik sırayla: Hun→Göktürk→Uygur→Karahanlı. Her birinin "ilk" özelliğini not et.'),
      sec('Sınavda Dikkat', 'Orhun Yazıtları Göktürk dönemine aittir. Karahanlılar ilk Türk-İslam devleti kabul edilir.'),
    ],
    keyPoints: ['Hun: ilk Türk devleti', 'Göktürk: Orhun Yazıtları', 'Uygur: ilk matbaa', 'Karahanlı: ilk Türk-İslam'],
    commonMistakes: ['Kronolojiyi karıştırmak', 'Orhun Yazıtlarını yanlış devlete atfetmek'],
  },
  {
    keywords: ['selcuklu', 'malazgirt', 'anadolu', 'nizamiyye'],
    subject: 'Tarih',
    title: 'Büyük Selçuklu Devleti',
    sections: [
      sec('Ne Nedir?', 'Tuğrul Bey ve Çağrı Bey kardeşler 1037\'de Selçuklu Devleti\'ni kurdu. Alparslan Malazgirt (1071)\'de Bizans\'ı yenip Anadolu\'yu açtı. Nizamülmülk vezir; Nizamiyye medreseleri, Siyasetname. Melikşah dönemi "Büyük Selçuklu" altın çağıdır.'),
      sec('Nasıl Öğrenilir?', 'Kuruluş→Malazgirt→Melikşah sırasını izle; vezir Nizamülmülk\'ün eserlerini öğren.'),
      sec('Sınavda Dikkat', 'Malazgirt Savaşı 1071\'dir; Anadolu\'nun kapısını açan savaştır. Nizamiyye medreseleri Selçuklu mirasıdır.'),
    ],
    keyPoints: ['Malazgirt: 1071', 'Alparslan komutan', 'Nizamülmülk: vezir, Siyasetname', 'Melikşah: altın çağ'],
    commonMistakes: ['Malazgirt yılını yanlış bilmek', 'Nizamiyye\'yi yanlış döneme atfetmek'],
  },
  {
    keywords: ['osmanli', 'kurulus', 'osman gazi', 'ilk beyler',
    'anadolu beylikleri'],
    subject: 'Tarih',
    title: 'Osmanlı\'nın Kuruluşu',
    sections: [
      sec('Ne Nedir?', 'Osman Gazi 1299\'da Osmanlı Devleti\'ni kurdu (Söğüt, Bilecik). Ertuğrul Gazi oğlu. İlk beyler beyi Ertuğrul\'dur. Bursa 1326\'da fethedildi, başkent yapıldı. Kuruluş dönemi gaza anlayışıyla genişledi.'),
      sec('Nasıl Öğrenilir?', 'Osman Gazi→Orhan Gazi→I. Murad→Yıldırım Bayezid sırasını izle; ilk başkent Bursa\'dır.'),
      sec('Sınavda Dikkat', 'Osmanlı 1299\'da kurulmuştur; fetih değil kuruluş sorulduğunda bu yılı bil. Ertuğrul Gazi kurucusu değildir — oğlu Osman\'dır.'),
    ],
    keyPoints: ['1299: kuruluş', 'Osman Gazi kurucudur', 'Bursa: ilk başkent (1326)', 'Ertuğrul: Osman\'ın babası'],
    commonMistakes: ['Ertuğrul\'u kurucu sanmak', 'İlk başkenti İstanbul sanmak'],
  },
  {
    keywords: ['fetret devri', '1402', 'ankara savasi', 'birinci meşrutiyet'],
    subject: 'Tarih',
    title: 'Fetret Devri ve Ankara Savaşı',
    sections: [
      sec('Ne Nedir?', '1402 Ankara Savaşı: Timur, Yıldırım Bayezid\'i yendi; şehzadeler arasında taht kavgası başladı → Fetret Devri (1402-1413). Fatih 1444-1481, Kanuni 1520-1566. I. Meşrutiyet 1876\'da ilan edildi.'),
      sec('Nasıl Öğrenilir?', 'Fetret Devri\'nin neden-sonuç ilişkisini öğren; Ankara Savaşı\'nın Timur-Bayezid savaşı olduğunu bil.'),
      sec('Sınavda Dikkat', 'Fetret Devri 11 yıl sürdü; Fatih bu dönemde değil, Fetret sonrası geldi. I. Meşrutiyet 1876\'dır.'),
    ],
    keyPoints: ['1402: Ankara Savaşı', 'Fetret Devri: 1402-1413', 'Fatih: 1444-1481', 'I. Meşrutiyet: 1876'],
    commonMistakes: ['Fetret Devri\'ni karıştırmak', 'Meşrutiyet yılını yanlış bilmek'],
  },
  {
    keywords: ['tanzimat', 'islahat', 'ferman', '1869'],
    subject: 'Tarih',
    title: 'Tanzimat ve Islahat',
    sections: [
      sec('Ne Nedir?', 'Tanzimat Fermanı (1839): Gülhane Parkı\'nda okundu; can/mal güvenliği, vergi adaleti, askerlik reformları. Islahat Fermanı (1856): azınlık haklarını genişletti. İlk demiryolu: 1856\'da İzmir-Aydın hattı.'),
      sec('Nasıl Öğrenilir?', 'Tanzimat=1839 ilkeler, Islahat=1856 azınlık hakları. Reforms: askeri (nizam-ı cedid), eğitim (Mekteb-i Sultani 1868), hukuk.'),
      sec('Sınavda Dikkat', 'Tanzimat Fermanı Gülhane Parkı\'nda okundu; İstiklal Mahkemesi 1920\'lerdedir. İlk demiryolu 1856\'da açıldı.'),
    ],
    keyPoints: ['Tanzimat: 1839', 'Islahat: 1856', 'Gülhane Parkı', 'Mekteb-i Sultani: 1868'],
    commonMistakes: ['Tanzimat ve Islahat yıllarını karıştırmak', 'Fermanın okunduğu yeri unutmamak'],
  },
  {
    keywords: ['kurtuluş savaşı', 'cumhuriyetin ilanı', '1923', 'büyük taarruz'],
    subject: 'Tarih',
    title: 'Kurtuluş Savaşı ve Cumhuriyet',
    sections: [
      sec('Ne Nedir?', '19 Mayıs 1919: Atatürk Samsun\'a çıktı. 23 Nisan 1920: TBMM açıldı. 30 Ağustos 1922: Büyük Taarruz. 24 Temmuz 1923: Lozan Antlaşması. 29 Ekim 1923: Cumhuriyet ilan edildi.'),
      sec('Nasıl Öğrenilir?', 'Kronolojiyi ezberle: Samsun→TBMM→Büyük Taarruz→Lozan→Cumhuriyet. Her olayın yılını not et.'),
      sec('Sınavda Dikkat', 'TBMM 23 Nisan 1920\'de açıldı; Cumhuriyet 29 Ekim 1923\'te ilan edildi. Lozan 24 Temmuz 1923\'tür.'),
    ],
    keyPoints: ['19 Mayıs 1919: Samsun', '23 Nisan 1920: TBMM', '30 Ağustos 1922: Büyük Taarruz', '29 Ekim 1923: Cumhuriyet'],
    commonMistakes: ['TBMM ve Cumhuriyet yıllarını karıştırmak', 'Büyük Taarruz yılını yanlış bilmek'],
  },
  {
    keywords: ['ikinci dünya savaşı', 'soguk savas', 'nato', 'warsaw'],
    subject: 'Tarih',
    title: 'Yakın Çağ: II. Dünya Savaşı ve Soğuk Savaş',
    sections: [
      sec('Ne Nedir?', 'II. Dünya Savaşı (1939-1945): Müttefikler (ABD, İngiltere, SSCB) vs Mihver (Almanya, İtalya, Japonya). Soğuk Savaş (1947-1991): ABD-Batı vs SSCB-Doğu; NATO (1949) ve Varşova Paktı (1955). Berlin Duvarı 1989\'da yıkıldı.'),
      sec('Nasıl Öğrenilir?', 'Savaşın iki bloğunu ve kuruluşlarını öğren; Soğuk Savaş\'ın "sıcak savaş" olmadan yürütüldüğünü anla.'),
      sec('Sınavda Dikkat', 'Soğuk Savaş 1947-1991 arasıdır; Berlin Duvarı 1989\'da yıkıldı, SSCB 1991\'de dağıldı.'),
    ],
    keyPoints: ['II. DS: 1939-1945', 'Soğuk Savaş: 1947-1991', 'NATO: 1949', 'Varşova: 1955'],
    commonMistakes: ['Soğuk Savaş yıllarını yanlış bilmek', 'NATO ve Varşova\'yı karıştırmak'],
  },

  // ==================== COĞRAFYA — EK ====================
  {
    keywords: ['turkiye yeri', 'enlem', 'boylam', 'yarimkure'],
    subject: 'Coğrafya',
    title: 'Türkiye\'nin Coğrafi Konumu',
    sections: [
      sec('Ne Nedir?', 'Türkiye 36°-42° kuzey enlemleri, 26°-45° doğu boylamları arasındadır. Yarımküre: kuzey ve doğu. Komşular: Yunanistan, Bulgaristan (batı), Gürcistan, Ermenistan, Azerbaycan (doğu), İran, Irak, Suriye (güney).'),
      sec('Nasıl Öğrenilir?', 'Türkiye\'yi haritada bul: üç tarafı deniz, bir tarafı kara. Enlem derecesi kuzeye gittikçe artar.'),
      sec('Sınavda Dikkat', 'Türkiye hem kuzey hem doğu yarımkürededir. Karadeniz kuzeyde, Akdeniz güneyde, Ege batıdadır.'),
    ],
    keyPoints: ['36°-42° K enlem', '26°-45° D boylam', 'Kuzey+Doğu yarımküre', '3 deniz + kara sınırı'],
    commonMistakes: ['Yarımküreleri yanlış söylemek', 'Komşuları karıştırmak'],
  },
  {
    keywords: ['dağlar', 'nehirler', 'goller', 'platolar', 'ovalar'],
    subject: 'Coğrafya',
    title: 'Türkiye\'nin Yer Şekilleri',
    sections: [
      sec('Ne Nedir?', 'Dağlar: Toroslar (güney), Kuzey Anadolu (kuzey), Doğu Anadolu (doğu). Nehirler: Kızılırmak (en uzun, İç Anadolu), Fırat, Dicle (Güneydoğu). Göller: Tuz Gölü (en büyük), Van Gölü (en büyük tatlı su), Beyşehir. Platolar: İç Anadolu, Cihanbeyli, Ergene.'),
      sec('Nasıl Öğrenilir?', 'Dağları kuzey-güney-doğu ekseninde, nehirleri bölgelere göre öğren; gölleri en büyük/en derin özelliklerine göre ayır.'),
      sec('Sınavda Dikkat', 'Kızılırmak Türkiye\'nin en uzun nehri\'dir. Van Gölü sodalı/tuzludur; Tuz Gölü de sodalıdır.'),
    ],
    keyPoints: ['Toroslar: güney dağları', 'Kızılırmak: en uzun nehir', 'Van Gölü: sodalı', 'İç Anadolu: ova/ plato'],
    commonMistakes: ['Kızılırmak ve Fırat\'ı karıştırmak', 'Van Gölü\'nü tatlı sanmak'],
  },
  {
    keywords: ['iklim tipleri', 'akdeniz', 'karadeniz', 'ege', 'karasal'],
    subject: 'Coğrafya',
    title: 'Türkiye\'nin İklim Tipleri',
    sections: [
      sec('Ne Nedir?', 'Akdeniz iklimi: sıcak kurak yaz, ılık yağışlı kış (Akdeniz, Ege kıyıları). Karadeniz iklimi: her mevsim yağışlı, ılıman (Karadeniz). Karasal iklim: sıcak yaz, soğuk kış (İç Anadolu). Dağ iklimi: yüksek kesimlerde soğuk.'),
      sec('Nasıl Öğrenilir?', 'İklimi yağış ve sıcaklıkla ilişkilendir: Akdeniz=kurak yaz, Karadeniz=yağışlı, Karasal=geniş sıcaklık farkı.'),
      sec('Sınavda Dikkat', 'Karadeniz iklimi her mevsim yağışlıdır; Akdeniz yazları kuraktır. Bitki örtüsü iklimi takip eder (makİ/maki=Akdeniz, orman=Karadeniz, step=Karasal).'),
    ],
    keyPoints: ['Akdeniz: kurak yaz', 'Karadeniz: her mevsim yağışlı', 'Karasal: geniş sıcaklık farkı', 'Dağ: yüksek=soğuk'],
    commonMistakes: ['Karadeniz ve Akdeniz yağışını karıştırmak', 'Karasal iklimin yağışsız olduğunu sanmak'],
  },
  {
    keywords: ['nufus', 'goç', 'sehirlesme', 'metropol'],
    subject: 'Coğrafya',
    title: 'Nüfus ve Göç',
    sections: [
      sec('Ne Nedir?', 'Nüfus artış hızı: doğum−ölüm+göç. Göç: kırsal→kent (iş imkânı), Doğu→Batı (ekonomik), dış göç (Almanya, Hollanda). Metropol: İstanbul, Ankara, İzmir — nüfus yoğunluğu yüksek, kentsel sorunlar (trafik, konut, çevre).'),
      sec('Nasıl Öğrenilir?', 'Göç nedenlerini ekonomik (iş) ve sosyal (eğitim) olarak ayır; İstanbul\'un metropol özelliklerini öğren.'),
      sec('Sınavda Dikkat', 'Nüfus yoğunluğu = kişi/km². İstanbul en kalabalık il; Ankara başkent ama nüfusça ikinci/üçüncü sırada olabilir.'),
    ],
    keyPoints: ['Göç nedeni: iş imkânı', 'İstanbul: en kalabalık', 'Metropol sorunları: trafik, konut', 'Doğu→Batı göçü yaygın'],
    commonMistakes: ['Göç nedenlerini karıştırmak', 'Nüfus yoğunluğu ve toplam nüfusu karıştırmak'],
  },
  {
    keywords: ['tarim', 'hayvancilik', 'sanayi', 'turizm', 'enerji'],
    subject: 'Coğrafya',
    title: 'Türkiye\'nin Ekonomisi',
    sections: [
      sec('Ne Nedir?', 'Tarım: tahıl (İç Anadolu), pamuk (Akdeniz), çay (Karadeniz), zeytin (Ege). Hayvancılık: koyun (Doğu Anadolu), sığır (Marmara/İç Anadolu). Sanayi: otomotiv (Marmara), tekstil (İç Anadolu/Bursa), gıda (her yer). Turizm: Akdeniz (Antalya), Ege (İzmir), Kapadokya.'),
      sec('Nasıl Öğrenilir?', 'Her ürünün bölgesini iklimle ilişkilendir: çay=nemli Karadeniz, pamuk=sıcak Akdeniz, tahıl=kurak İç Anadolu.'),
      sec('Sınavda Dikkat', 'Çay neredeyse sadece Karadeniz\'de yetişir. Pamuk Akdeniz ikliminde, zeytin Ege/Akdeniz\'de yaygındır.'),
    ],
    keyPoints: ['Çay: Karadeniz', 'Pamuk: Akdeniz', 'Tahıl: İç Anadolu', 'Otomotiv: Marmara'],
    commonMistakes: ['Ürün-bölge eşleştirmelerini karıştırmak', 'Turizm türlerini karıştırmak'],
  },
  {
    keywords: ['sinir', 'komsu ulkeler', 'egemenlik', 'denizcilik'],
    subject: 'Coğrafya',
    title: 'Sınırlar ve Egemenlik',
    sections: [
      sec('Ne Nedir?', 'Kara sınırları: Yunanistan, Bulgaristan (batı), Gürcistan, Ermenistan, Azerbaycan (doğu), İran, Irak, Suriye (güney) — toplam ~2.800 km. Deniz sınırları: Karadeniz, Marmara, Ege, Akdeniz. EGEC (Münhasır Ekonomik Bölge): 200 deniz mili.'),
      sec('Nasıl Öğrenilir?', 'Komşuları haritada renklendir; deniz sınırlarını kıyı şeridiyle ilişkilendir.'),
      sec('Sınavda Dikkat', 'Karadeniz ve Akdeniz\'de MEB 200 deniz milidir; Karadeniz\'de kıyı uzunluğu ve MEB hesaplaması özel önem taşır.'),
    ],
    keyPoints: ['Kara sınırı: 8 ülke', 'Deniz: 4 deniz', 'MEB: 200 deniz mili', 'EGEC: Ege\'de tartışmalı'],
    commonMistakes: ['Komşu ülkeleri karıştırmak', 'MEB ve karasuları karıştırmak'],
  },

  // ==================== FELSEFE — EK ====================
  {
    keywords: ['felsefe nedir', 'bilgi', 'bilgelik', 'sorgulama', 'düşünce'],
    subject: 'Felsefe',
    title: 'Felsefenin Tanımı ve Alanları',
    sections: [
      sec('Ne Nedir?', 'Felsefe: sistematik ve eleştirel düşünme; bilgiyi, varlığı, ahlakı, estetiği, bilimi sorgular. Temel alanlar: ontoloji (varlık), epistemoloji (bilgi), mantık, etik (ahlak), estetik (güzellik), siyaset felsefesi, din felsefesi.'),
      sec('Nasıl Öğrenilir?', 'Felsefenin sorularını öğren: "Var mı?" (ontoloji), "Nasıl bilirim?" (epistemoloji), "Ne iyi?" (etik), "Ne güzel?" (estetik).'),
      sec('Sınavda Dikkat', 'Felsefe bilim değildir — doğrulanamaz sorular sorar. Bilimsel yöntem felsefenin konusu DEĞİLDİR; bilimin kendisi sorgulanır.'),
    ],
    keyPoints: ['Felsefe=sistematik sorgulama', 'Ontoloji=varlık', 'Epistemoloji=bilgi', 'Etik=ahlak'],
    commonMistakes: ['Felsefeyi bilimle karıştırmak', 'Alanları karıştırmak'],
  },
  {
    keywords: ['mantik', 'arguman', 'oncul', 'sonuc', 'gecerlilik'],
    subject: 'Felsefe',
    title: 'Mantık ve Argüman',
    sections: [
      sec('Ne Nedir?', 'Argüman: öncüllerden sonuca giden akıl yürütme. Geçerlilik: öncüller doğruysa sonuç zorunlu doğar. Doğruluk: önermelerin içeriksel doğruluğu. Geçerli ama yanlış öncüllü argüman olabilir.'),
      sec('Nasıl Öğrenilir?', 'Modus ponens (P→Q, P ⊢ Q) ve modus tollens (P→Q, ¬Q ⊢ ¬P) kalıplarını öğren.'),
      sec('Sınavda Dikkat', 'Geçerlilik ≠ doğruluk. "Tüm kediler memelidir, Pamuk kedi, Pamuk memelidir" geçerli ve doğru argümandır.'),
    ],
    keyPoints: ['Geçerlilik=zorunlu sonuç', 'Doğruluk=içerik doğruluğu', 'Modus ponens/tollens', 'Geçerli≠doğru'],
    commonMistakes: ['Geçerlilik ve doğruluğu karıştırmak', 'Tümevarım/tümdengelim ayrımını unutmamak'],
  },
  {
    keywords: ['etik', 'ahlak', 'kural', 'sonuç'],
    subject: 'Felsefe',
    title: 'Etik ve Ahlak Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Etik: ahlakın felsefi incelemesi. Teleolojik (sonuçsal): eylemin sonucu ahlaki değeri belirler (faydalıcılık/utilitaryanizm). Deontolojik: eylemin doğası/kuralı önemli (Kant). Erdem etiği: karakter/erdem önemli (Aristoteles).'),
      sec('Nasıl Öğrenilir?', 'Her etik kuramı "sonuç mu niyet mi karakter mi?" sorusuyla ayır; Mill=fayda, Kant=niyet, Aristoteles=erdem.'),
      sec('Sınavda Dikkat', 'Utilitaryanizm "en çok mutluluğu sağlayan eylem ahlaklıdır" der; Kant "niyet evrensel yasa olmalı" der.'),
    ],
    keyPoints: ['Teleolojik: sonuç önemli', 'Deontolojik: kural/niyet önemli', 'Erdem etiği: karakter önemli', 'Mill=utilitaryanizm, Kant=deontoloji'],
    commonMistakes: ['Kural türlerini karıştırmak', 'Sonuçsal ve deontolojik etiği karıştırmak'],
  },
  {
    keywords: ['siyaset felsefesi', 'devlet', 'sozlesme', 'hürriyet'],
    subject: 'Felsefe',
    title: 'Siyaset Felsefesi',
    sections: [
      sec('Ne Nedir?', 'Sosyal sözleşme: Hobbes (mutlakiyetçi), Locke (yaşam/özgürlük/mülkiyet), Rousseau (genel irade). Devletin meşruiyeti: gücü sınırlayan/sınırsız. Liberalizm: bireysel özgürlük öncelikli.'),
      sec('Nasıl Öğrenilir?', 'Her düşünürün devlet görüşünü öğren: Hobbes=Leviathan, Locke=yaşam/özgürlük, Rousseau=genel irade.'),
      sec('Sınavda Dikkat', 'Rousseau\'nun "Toplum Sözleşmesi"si genel irade kavramını içerir; Locke\'un üç hakkı yaşam/özgürlük/mülkiyettir.'),
    ],
    keyPoints: ['Hobbes=Leviathan', 'Locke=yaşam+özgürlük+mülkiyet', 'Rousseau=genel irade', 'Sosyal sözleşme teorisi'],
    commonMistakes: ['Düşünür-devlet görüşü eşleştirmesini karıştırmak', 'Sosyal sözleşme öncesi "doğa hali" kavramını unutmamak'],
  },
  {
    keywords: ['estetik', 'guzellik', 'güzellik', 'sanat'],
    subject: 'Felsefe',
    title: 'Estetik',
    sections: [
      sec('Ne Nedir?', 'Estetik: güzellik ve sanatın felsefesi. Güzellik nesnel mi öznel mi? Kant: güzellik yargısı "öznel ama evrensel"dir. Sanat: estetik değer taşıyan yaratım. Sanat-eser-sanatçı ayrımı.'),
      sec('Nasıl Öğrenilir?', 'Güzellik yargısının "beğeni" mi "doğruluk" mu olduğunu ayır; Kant\'ın güzellik yargısını öğren.'),
      sec('Sınavda Dikkat', 'Kant\'a göre güzellik yargısı bilgidir ama kavramdır (güzellik kavramı yoktur); her güzellik yargısı iddia taşır.'),
    ],
    keyPoints: ['Estetik=güzellik+sanat', 'Kant: öznel ama evrensel', 'Güzellik kavramı yoktur', 'Sanat=estetik değer'],
    commonMistakes: ['Güzelliği nesnel sanmak', 'Estetik ve etik ayrımını karıştırmak'],
  },
  {
    keywords: ['doğu felsefesi', 'konfüçyüs', 'taoizm', 'budizm', 'yoga'],
    subject: 'Felsefe',
    title: 'Doğu Felsefeleri',
    sections: [
      sec('Ne Nedir?', 'Konfüçyüs: ahlak, hiyerarşi, ritüel (Çin). Taoizm (Laozi): Tao, uyum, doğal düzen (Çin). Budizm: dukkha (acı), nirvana, sekizli yol (Hindistan). Yoga: beden-zihin uyumu (Hindistan).'),
      sec('Nasıl Öğrenilir?', 'Her felsefenin coğrafi kökenini ve temel kavramını öğren; Batı felsefesinden farkları (metafizik az, pratik çok).'),
      sec('Sınavda Dikkat', 'Budizm\'de "dört doğru" ilkesi: acı var, acının nedeni arzular, arzuların kesilmesi acıyı keser, sekizli yol.'),
    ],
    keyPoints: ['Konfüçyüs: ahlak+hiyerarşi', 'Taoizm: uyum+doğa', 'Budizm: dukkha+nirvana', 'Yoga: beden-zihin'],
    commonMistakes: ['Doğu ve Batı felsefelerini karıştırmak', 'Budist kavramlarını yanlış söylemek'],
  },

  // ==================== DİN — EK ====================
  {
    keywords: ['kuran', 'sure', 'ayet', 'cuz', 'hicr'],
    subject: 'Din',
    title: 'Kur\'an ve İlim',
    sections: [
      sec('Ne Nedir?', 'Kur\'an-ı Kerim: Allah\'ın Hz. Muhammed\'e indirdiği son ilahi kitap. 114 suredir. Sureler Mekke (ilk inenler) ve Medine (son inenler) olmak üzere ikiye ayrılır. Ayet: en küçük birim; sure: bölüm.'),
      sec('Nasıl Öğrenilir?', 'Fatiha, İhlas, Kadir, Fil, Felak, Nas gibi kısa sureleri öğren; "Kur\'an kaç suredir?" (114) ve "Fatiha ne anlama gelir?" (açılış) sorularına hazır ol.'),
      sec('Sınavda Dikkat', 'Kur\'an sureleri Mekki/Medeni ayrımına göre sorulur. En uzun sure Bakara, en kısa İhlas\'tır.'),
    ],
    keyPoints: ['114 sure', 'Fatiha=açılış', 'Bakara=en uzun', 'İhlas=en kısa'],
    commonMistakes: ['Sure sayısını yanlış bilmek', 'Mekki/Medeni ayrımını karıştırmak'],
  },
  {
    keywords: ['ibadetler', 'farz', 'sünnet', 'vazife', 'rükün'],
    subject: 'Din',
    title: 'İbadetler ve Rükünler',
    sections: [
      sec('Ne Nedir?', 'Beş şart: kelime-i şehadet, namaz, oruç, zekât, hac. Farz=zorunlu, sünnet=tavsiye. İbadetin rükünleri: namazda kıyam, rükû, secde; oruçta niyet ve oruçlu kalmak.'),
      sec('Nasıl Öğrenilir?', 'Beş şartı ezberle; her ibadetin "ne zaman", "nasıl", "ne şartla" sorularına cevap ver.'),
      sec('Sınavda Dikkat', 'Zekât yalnızca belirli nisap üzerindeki mal için farzdır; fitre ise her Müslüman için farzdır (Ramazan sonunda).'),
    ],
    keyPoints: ['5 şart: şehadet, namaz, oruç, zekât, hac', 'Farz=zorunlu', 'Zekât=nisap şartı', 'Fitre=her Müslüman'],
    commonMistakes: ['Farz ve sünneti karıştırmak', 'Beş şartı eksik saymak'],
  },
  {
    keywords: ['peygamberler', 'hz muhammed', 'hz ibrahim', 'hz isa', 'mucize'],
    subject: 'Din',
    title: 'Peygamberler ve Mucizeler',
    sections: [
      sec('Ne Nedir?', 'Peygamberler: Allah\'ın elçileri. Önemli peygamberler: Adem, Nuh, İbrahim, Musa, İsa, Muhammed (son). Her peygamberin mucizesi vardır: Musa=asa, İsa=ölüleri diriltme, Muhammed=Kur\'an.'),
      sec('Nasıl Öğrenilir?', 'Her peygamberin adını, kavmini, mucizesini ve kitabını eşleştir; "ilk/son peygamber kim?" sorusuna hazır ol.'),
      sec('Sınavda Dikkat', 'Muhammed son peygamberdir (Hatemü\'n-Nebiyyin). İsa mucize yapar ama "oğlu Tanrı" değildir — İslam inancında peygamberdir.'),
    ],
    keyPoints: ['Son peygamber: Muhammed', 'Musa mucizesi: asa', 'İsa mucizesi: diriltme', 'Hatemü\'n-Nebiyyin: son peygamber'],
    commonMistakes: ['İsa\'yı tanrı sanmak', 'Peygamber-mucize eşleştirmelerini karıştırmak'],
  },
  {
    keywords: ['ahlak', 'sabir', 'sebil', 'cimrilik', 'cömertlik'],
    subject: 'Din',
    title: 'İslam Ahlakı',
    sections: [
      sec('Ne Nedir?', 'İslam ahlakının temel erdemleri: sabır (musibette metanet), şükür (nimete karşılık), cömertlik (mal paylaşımı), tevbe (günahdan dönme), helal kazanç. Kötü ahlak: kibir, cimrilik, yalan, gıybet.'),
      sec('Nasıl Öğrenilir?', 'Her erdemin karşıtını öğren; "hangisi kötü ahlaktır?" sorularında kibir, gıybet, yalan işaretle.'),
      sec('Sınavda Dikkat', 'Gıybet: başkasının arkası hakkında doğru da olsa kötü söz söylemek. Helal kazanç: emek/ticaret ile kazanılan, haramı içermeyen kazançtır.'),
    ],
    keyPoints: ['Sabır: musibette metanet', 'Şükür: nimete şükretme', 'Gıybet: kötü söz', 'Helal kazanç: emek+ticaret'],
    commonMistakes: ['Gıybeti yanlış anlamak', 'Kötü ahlakları erdem sanmak'],
  },
  {
    keywords: ['tasavvuf', 'mevlevi', 'aydinlanma', 'nefs', 'ahlak'],
    subject: 'Din',
    title: 'Tasavvuf ve İrfan',
    sections: [
      sec('Ne Nedir?', 'Tasavvuf: İslam\'ın manevi/ahlaki boyutu; nefsin terbiyesi, kalbin Allah\'a yönelmesi. Mevlevilik: Mevlana Celaleddin Rumi tarafından kurulan tarikat; sema (dönme) töreni. Yunus Emre: Türkçe tasavvuf şiirinin öncüsü.'),
      sec('Nasıl Öğrenilir?', 'Mevlevilik\'in sema törenini ve Rumi\'yi öğren; Yunus Emre\'nin Türkçe şiir yazdığını bil.'),
      sec('Sınavda Dikkat', 'Tasavvuf İslam\'ın içsel boyutudur; tarikat değil yol göstericidir. Mevlevi seması "dönme" olarak bilinir.'),
    ],
    keyPoints: ['Tasavvuf: manevi yol', 'Mevlevi: Rumi, sema', 'Yunus Emre: Türkçe tasavvuf', 'Nefs terbiyesi: ana amaç'],
    commonMistakes: ['Tasavvuf ve tarikatı karıştırmak', 'Yunus Emre\'yi yanlış tanımak'],
  },
];

const TR_MAP: Record<string, string> = {
  'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g',
  'ü': 'u', 'Ü': 'u', 'ö': 'o', 'Ö': 'o', 'ç': 'c', 'Ç': 'c',
};

function normalize(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .split('')
    .map((ch) => TR_MAP[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9çğıöşü\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUBJECT_TIPS: Record<string, string> = {
  Matematik: 'Sayısal sorularda önce şıkları ele, sonra işlem yap. Zaman yönetimi kritik: 1 dakikadan uzun sürüyorsa işaretle, geç.',
  Geometri: 'Şekil çizimi şart: verilenleri görselleştir. Pisagor ve benzerlik en çok kullanılan araçlardır.',
  Fizik: 'Birimleri kontrol et, formülü doğru seç. Serbest cisim diyagramı her kuvvet probleminde şart.',
  Kimya: 'Mol kavramı ve pH en çok soru gelen konular. Periyodik tabloyu ezberlemeden çözemezsin.',
  Biyoloji: 'Diyagram ve tablo ezberleme ağırlıklı. Fotosentez-solunum ve dolaşım sistemlerini şematik öğren.',
  Edebiyat: 'Dönem-yazar-eser üçlüsünü tablo halinde ezberle. Ölçü ve uyak soruları pratik ister.',
  Tarih: 'Tarihler kronolojik sırada ezberle. "Hangi yıl ne oldu" soruları çok çıkar.',
  'Coğrafya': 'Harita üzerinde çalış; bölge-ürün-iklim ilişkilerini görsel öğren.',
  Felsefe: 'Filozof-fikir eşleştirmesi yap. Akıl yürütme sorularında öncülleri dikkatli oku.',
  Din: 'Beş şart ve iman esaslarını ayrı ayrı ezberle. Kronolojik sorular sık çıkar.',
};

function scaffoldContent(topic: TopicNode): TopicContent {
  const prereqNames = (topic.prerequisites ?? [])
    .map((id) => getTopicById(id)?.name)
    .filter(Boolean)
    .slice(0, 3);

  const mins = topic.estimatedMinutes ?? 60;

  return {
    keywords: [],
    subject: topic.subject,
    title: topic.name,
    sections: [
      sec('Konu Nedir?', `"${topic.name}", ${topic.subject} dersinin ${topic.level} seviyesindeki temel konularından biridir. Bu konu, ${topic.subject} alanının temel kavramlarını ve problem çözme stratejilerini içerir. ${prereqNames.length > 0 ? `Bu konuyu anlamak için önce şu ön koşulları tamamlamalısın: ${prereqNames.join(', ')}.` : 'Bu konu bağımsız olarak öğrenilebilir.'}`),
      sec('Neden Önemli?', `${topic.name} konusu, ${topic.subject} dersinin sonraki konularının temelini oluşturur. Bu konuyu sağlam öğrenmeden ilerlemek, üst konularda zorlanmaya yol açar. Sınavda doğrudan soru geldiği gibi, diğer soruların çözümünde de kullanılır.`),
      sec('Nasıl Çalışılır?', `1) Konu anlatımını dikkatle oku ve anahtar kavramları not al. 2) Konuyla ilgili örnek soruları çöz. 3) Çözemediğin sorularda Feynman tekniğiyle kendi cümlenle açıkla. 4) ${mins} dakikalık bir çalışma planı yap ve tekrar et.`),
      sec('Sınav Stratejisi', SUBJECT_TIPS[topic.subject] ?? 'Soruyu dikkatli oku, şıkları ele, zamanını yönet.'),
    ],
    keyPoints: [
      `${topic.name} konusunun temel kavramlarını öğren`,
      prereqNames.length > 0 ? `Ön koşullar: ${prereqNames.join(', ')}` : 'Ön koşul gerektirmez',
      'Konuyu kendi cümlenle açıkla (Feynman tekniği)',
    ],
    commonMistakes: [
      'Konuyu ezberlemeye çalışmak yerine mantığını anlamak gerekir',
      'Örnek soruları çözmeden konuyu "öğrendim" sanmak',
    ],
  };
}

/**
 * Returns curated content for the topic if a keyword match is found,
 * otherwise generates a structured scaffold from curriculum metadata.
 */
export function getTopicContent(topic: TopicNode | undefined): TopicContent | null {
  if (!topic) return null;

  const topicNorm = normalize(topic.name);
  const subjectNorm = normalize(topic.subject);

  let best: TopicContent | null = null;
  let bestScore = 0;

  for (const entry of CURATED) {
    if (normalize(entry.subject) !== subjectNorm) continue;
    let score = 0;
    for (const kw of entry.keywords) {
      const k = normalize(kw);
      if (topicNorm.includes(k)) score += 2;
      else if (k.split(' ').some((w) => w.length > 3 && topicNorm.includes(w))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  return best ?? scaffoldContent(topic);
}
