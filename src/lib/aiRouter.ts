/**
 * "Zero-Cost First" AI Router, Client Response Cache, Cognitive Telemetry Builder,
 * and Gamified Daily AI Energy Budget with Tiered Rate Limiting.
 */

import { getTopicById, getParentTopic, resolveCanonicalTopicId } from '../data/curriculum';
import type { TopicNode, UserHistory } from '../types';
import { getMasteryProbability, getAttempts } from './studyStore';
import { findRootWeakness } from './dagEngine';
import { getSocraticMode, type SocraticModeKey } from './feynmanEngine';
import { DEFAULT_MIND_FLOW_DATA, type MindFlowData } from '../components/MindFlowView';
import {
  getRemainingAiEnergy,
  rechargeTierEnergy,
  recordAiRequest,
} from './userTier';
import {
  getCachedResponse as getSupabaseCachedResponse,
  setCachedResponse as setSupabaseCachedResponse,
} from './supabaseCache';

const AI_CACHE_KEY = 'archie.ai.cache.v1';
export const MAX_DAILY_AI_ENERGY = 20; // Legacy, now overridden by tier system

function safeRead(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

export interface StudentTelemetry {
  topicId: string;
  topicTitle: string;
  subject: string;
  level: 'TYT' | 'AYT';
  subtopicTitle?: string;
  masteryPercent: number;
  rootWeaknessTitle?: string;
  rootWeaknessMasteryPercent?: number;
  misconceptions: string[];
  socraticMode: SocraticModeKey;
}

export interface MicroQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  socraticHint: string;
}

/**
 * Gamified Daily AI Energy Budget (Build AI-5)
 * Resets to MAX_DAILY_AI_ENERGY each calendar day and recharges via Pomodoros & SM-2 reviews.
 * NOTE: Now using tier-based system from userTier.ts
 */
export function getAiEnergy(): number {
  // Use tier-based system instead of legacy
  return getRemainingAiEnergy();
}

export function consumeAiEnergy(_amount = 1): boolean {
  // Use tier-based system instead of legacy
  return recordAiRequest();
}

// Recharge via Pomodoro/SM-2 rewards, handled by the tier usage counter.
export function rechargeAiEnergy(amount = 3): number {
  return rechargeTierEnergy(amount);
}

/**
 * Deterministic hash for client-side localStorage caching of AI responses
 */
export function normalizeCacheKey(parts: Array<string | undefined | null>): string {
  const joined = parts
    .map((p) => String(p || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' '))
    .join('|');
  let hash = 5381;
  for (let i = 0; i < joined.length; i++) {
    hash = ((hash << 5) + hash) ^ joined.charCodeAt(i);
  }
  return `k_${(hash >>> 0).toString(36)}_${joined.slice(0, 48)}`;
}

const PRE_CACHED_SUGGESTION_RESPONSES: Record<string, string> = {
  'üslü sayıları açıkla':
    'Üslü sayılar aslında tekrarlı çarpımın kısa yazımıdır: mesela $2^4$ demek, $2$ sayısını yan yana $4$ kez çarpmak demektir. Sence $2^3 \\cdot 2^2$ işleminde tabanlar aynıyken üsleri neden çarpma değil de toplama yaparız? Yan yana açarak düşünürsen ne görürsün?',
  'newton kanunları nelerdir?':
    'Newton\'un 3 hareket yasası kuvvet ile hareket arasındaki bağı kurar: 1) Eylemsizlik, 2) $F_{net} = m \\cdot a$, 3) Etki-Tepki. Duran bir otobüs aniden gaza bastığında arkaya doğru savrulmamız bu üç yasadan hangisiyle doğrudan ilgilidir ve neden?',
  'mol kavramını özetle':
    'Mol, tıpkı "1 düzine = 12 tane" gibi dev bir sayma paketidir: $1\\text{ mol} = 6{,}02 \\times 10^{23}$ tanecik içerir. Peki sence $1\\text{ mol}$ Demir ($Fe$) atomu ile $1\\text{ mol}$ Karbon ($C$) atomunun tanecik sayıları eşitken kütleleri neden birbirinden farklıdır?',
  'hücre bölünmesi farkları':
    'Mitoz vücut hücrelerinde genetik kopya üretirken ($2n \\rightarrow 2n$), Mayoz üreme ana hücrelerinde kromozom sayısını yarıya indirir ($2n \\rightarrow n$) ve çeşitlilik sağlar. Sence Mayoz\'da oluşan hücrelerin birbirinden farklı olmasını sağlayan "parça değişimi" (krossing-over) hangi evrede gerçekleşir?',
  'paragrafta ana düşünce nasıl bulunur?':
    'Ana düşünce, yazarın "Bu parçayı okuyucuya hangi mesajı vermek için yazdım?" sorusuna verdiği tam cevaptır. Genellikle girişteki iddiayı özetleyen son cümlelerde ("Kısacası", "O halde", "Demek ki") yoğunlaşır. Şimdi bir paragraf okurken sadece yardımcı örnekleri mi yoksa yazarın savunduğu tezi mi aramalısın?',
  'türev nedir, günlük hayattan örnek ver':
    'Türev, bir büyüklüğün başka bir büyüklüğe göre **anlık değişim hızıdır**! En güzel günlük örnek otomobilin hız göstergesidir (kadran): Konumun zamana göre türevi sana o anki hızını verir. Peki aracın hızı sabit $90\\text{ km/sa}$ ise hızın zamana göre türevi (yani ivmesi) kaç olur?',

  // Additional Pre-Cached Responses
  'integral nedir':
    'İntegral, türevin ters işlemidir ve bir eğrinin altındaki alanı hesaplar. Günlük hayattan örnek: Bir aracın hız fonksiyonunu zamana göre integre edersen, aracın toplam kat ettiği mesafeyi bulursun. Hız sürekli değişiyken mesafeyi nasıl hesaplayacağını düşün?',
  'periyodik tablo nedir':
    'Periyodik tablo, elementleri atom numaralarına göre düzenleyen ve benzer özellik gösteren elementleri aynı gruplara yerleştiren bir tablodur. Bir elementin grubundaki diğer elementlerle hangi özellikleri paylaşır?',
  'dna nerededir':
    'DNA (Deoksiribonükleik asit), öncelikle hücre çekirdeğinde bulunur ve ayrıca mitokondri ve kloroplast gibi organellerde de mevcuttur. Genetik bilgiyi saklayan yapıdır. Peki neden çekirdek içinde DNA\'nın zarar görmemesi için korunaklı bir yapıda olması gerekir?',
  'güneş tutulması nasıl olur':
    'Güneş tutulması, Ay\'ın Dünya ile Güneş arasına geçerek Güneş\'in bir kısmını veya tamamını gizlemesiyle gerçekleşir. Sence Ay\'ın boyutu ile Güneş\'in boyutu arasındaki oran ne olmalı ki tam tutulma görülebilsin?',
  'yıldızlar nasıl oluşur':
    'Yıldızlar, devasa gaz ve toz bulutlarının (nebula) yerçekimi altında büzülerek sıkışmasıyla oluşur. Çekirdek sıcaklığı arttığında nükleer füzyon başlar ve enerji salınır. Peki yıldızın ömrünün sonunda ne olur?',
  'osmanlı devleti nasıl kuruldu':
    'Osmanlı Devleti, 1299\'da Osman Bey\'in liderliğinde Söğüt\'te kuruldu. Başlangıçta küçük bir beylik iken zamanla genişledi. Sence Osmanlı\'nın diğer beyliklerden farkı neydi ve nasıl bu kadar büyüdü?',
  'cumhuriyet ne zaman ilan edildi':
    'Türkiye Cumhuriyeti, 29 Ekim 1923\'te Mustafa Kemal Atatürk\'ün önderliğinde ilan edildi. Bu, padişahlık sisteminin sona ermesi ve halkın egemen olduğu bir rejimin başlangıcıdır. Sence bu geçiş neden önemli?',
  'türk-islam devletleri hangileri':
    'Türk-İslam devletleri arasında Karahanlılar, Gazneliler, Büyük Selçuklular, Anadolu Selçuklular ve Osmanlı Devleti sayılabilir. Bu devletlerin ortak özelliği nedir ve hangi dönemlerde hüküm sürdüler?',
  'türk edebiyatı dönemleri':
    'Türk edebiyatı, Divan edebiyatı, Halk edebiyatı, Tanzimat dönemi, Servet-i Fünun, Millî Edebiyat ve Cumhuriyet dönemi gibi dönemlere ayrılır. Her dönemin özelliği nedir ve birbirinden farkı ne?',
  'şiir nasıl yazılır':
    'İyi bir şiir yazmak için önce duygularını netleştirmelisin. Ritim, kafiye ve imge kullanarak duygularını güçlendir. Sence şiirde ritim ve imge neden önemlidir?',
  'hikaye yazma teknikleri':
    'Hikaye yazarken karakter, olay örgüsü, zaman ve mekan unsurlarını dengeli kullanmalısın. Gerilim ve çözüm (climax) noktasını iyi planla. Hikayenin başında dikkat çekici bir giriş yapmanın önemi nedir?',
  'mantık nedir':
    'Mantık, doğru düşünme ve doğru akıl yürütme sanatıdır. Önermelerin doğru veya yanlış olduğunu belirler ve çıkarımlar yapmamızı sağlar. Sence günlük hayatta mantıksal düşünme neden önemlidir?',
  'etik kurallar nelerdir':
    'Etik, doğru ile yanlış arasındaki ayrımı belirleyen ahlaki ilkelerdir. "Yalan söylememek", "Başkasına zarar vermemek" gibi temel kurallar vardır. Sence etik kurallar toplumda nasıl bir rol oynar?',
  'sanat nedir':
    'Sanat, insan duygularını, düşüncelerini ve estetik algısını ifade etmenin yollarından biridir. Resim, müzik, edebiyat gibi birçok dalı vardır. Sence sanatın işlevi sadece güzellik yaratmak mıdır?',
  'din nedir':
    'Din, insanların inançları, ibadetleri ve ahlaki değerlerini düzenleyen bir sistemdir. İnsanın anlam arayışına cevap verir. Sence dinin toplumsal işlevi nedir?',
  'ekonomi nedir':
    'Ekonomi, kaynakların dağıtımı, üretim, tüketim ve ticaret ile ilgilenir. Kıt kaynakların sınırsız ihtiyaçlara karşı nasıl dağıtılacağını inceler. Sence ekonomik kararlar günlük hayatı nasıl etkiler?',
  'sosyoloji nedir':
    'Sosyoloji, toplumun yapısını, değişimini ve insan ilişkilerini inceler. Grup davranışları, sosyal kurumlar ve kültürel normları araştırır. Sence toplumsal değişim nasıl gerçekleşir?',
  'psikoloji nedir':
    'Psikoloji, insan zihnini, davranışlarını ve duygularını inceler. Öğrenme, hafıza, motivasyon ve kişilik gibi konulara odaklanır. Sence insan davranışlarını anlamak neden önemlidir?',
  'coğrafya nedir':
    'Coğrafya, Dünya\'nın yüzey şekillerini, iklimini, nüfusunu ve insan ile doğa arasındaki ilişkiyi inceler. Sence coğrafi faktörler insan kültürünü nasıl etkiler?',
  'tarih neden önemlidir':
    'Tarih, geçmiş olayları inceleyerek bugünü anlamamıza ve geleceği planlamamıza yardımcı olur. "Geçmişten geleceğe" bağlantı kurmamızı sağlar. Sence tarihten ders çıkarmak neden gerekir?',
  'bilişim teknolojileri nedir':
    'Bilişim teknolojileri, bilgiyi işleyen, saklayan ve ileten teknolojilerin bütünüdür. Bilgisayar, internet, yazılım gibi alanları kapsar. Sence bilişim teknolojileri toplumu nasıl değiştirdi?',
  'yapay zeka nedir':
    'Yapay zeka, makinelerin insan benzeri zekasını taklit etmesini sağlayan teknolojidir. Öğrenme, karar verme ve problem çözme yeteneklerini içerir. Sence yapay zeka gelecekte insan hayatını nasıl etkileyecek?',
  'iklim değişikliği nedir':
    'İklim değişikliği, Dünya\'nın ortalama sıcaklığının artması ve bunun neden olduğu etkilerdir. Küresel ısınma, aşırı hava olayları ve deniz seviyesinin yükselmesi gibi sonuçları vardır. Sence bu sorunun çözümü nedir?',
  'sürdürülebilirlik nedir':
    'Sürdürülebilirlik, bugünkü ihtiyaçları karşılarken gelecek nesillerin ihtiyaçlarını tehlikeye atmadan kaynak kullanma ilkesidir. Çevre, ekonomi ve sosyal dengenin korunmasını amaçlar. Sence sürdürülebilir yaşam neden önemlidir?',
  'demokrasi nedir':
    'Demokrasi, halkın yönetimde söz sahibi olduğu bir yönetim biçimidir. Seçimler, çoğulculuk ve temsiliyet temel ilkelerdir. Sence demokratik bir toplumda vatandaşın sorumluluğu nedir?',
  'hukuk nedir':
    'Hukuk, toplumdaki düzeni sağlayan ve insan haklarını koruyan kurallar bütünüdür. Yasalar, mahkemeler ve yaptırımlar yoluyla işler. Sence hukukun üstünlüğü neden önemlidir?',
  'sağlık nedir':
    'Sağlık, sadece fiziksel iyilik hali değil, aynı zamanda zihinsel ve sosyal iyi oluş durumudur. Dengeli beslenme, egzersiz ve stres yönetimi gibi faktörleri içerir. Sence sağlıklı yaşamın püf noktaları nelerdir?',
  'eğitim nedir':
    'Eğitim, bireyin bilgi, beceri ve değer kazanma sürecidir. Okul, aile ve toplum yoluyla gerçekleşir. Sence eğitimin birey ve toplum üzerindeki etkisi nedir?',
  'iletişim becerileri nasıl geliştirilir':
    'İletişim becerileri, dinleme, anlama ve etkili konuşma yeteneklerini içerir. Empati kurmak, net konuşmak ve beden dilini kullanmak önemlidir. Sence iyi bir iletişimci olmak neden gereklidir?',
  'liderlik nedir':
    'Liderlik, bir grubu hedefe yönlendirme ve motive etme yeteneğidir. Vizyon, kararlılık ve sorumluluk gerektirir. Sence iyi bir liderin özellikleri nelerdir?',
  'takım çalışması neden önemlidir':
    'Takım çalışması, farklı yeteneklerin bir araya gelerek ortak bir hedefe ulaşmasıdır. İş bölümü, dayanışma ve güven temel üzerine kurulur. Sence takım çalışması bireysel çalışmadan nasıl farklıdır?',
  'zaman yönetimi nasıl yapılır':
    'Zaman yönetimi, görevleri önceliklendirme ve verimli kullanma sanatıdır. Plan yapma, odaklanma ve mola verme teknikleri içerir. Sence zamanı verimli kullanmanın kişisel başarı üzerindeki etkisi nedir?',
  'stres yönetimi teknikleri':
    'Stres yönetimi, stresli durumlarla başa çıkma yöntemlerini içerir. Nefes egzersizleri, meditasyon, egzersiz ve hobi gibi teknikler etkilidir. Sence stresün sağlık üzerindeki etkileri nelerdir?',
  'kariyer planlama nasıl yapılır':
    'Kariyer planlama, kişinin hedeflerini belirleyip bu hedeflere ulaşmak için adımlar atmasıdır. Yetenek, ilgi ve piyasa koşullarını göz önünde bulundurur. Sence kariyer planlamanın önemi nedir?',
  'finansal okuryazarlık nedir':
    'Finansal okuryazarlık, para yönetimi, bütçe yapma ve yatırım bilgisidir. Tasarruf, borç yönetimi ve risk analizi içerir. Sence finansal okuryazarlık neden günlük hayatta gereklidir?',
  'girişimcilik nedir':
    'Girişimcilik, yeni bir iş fikrini hayata geçirme ve risk alma sürecidir. İnovasyon, kararlılık ve esneklik gerektirir. Sence girişimciliğin ekonomi üzerindeki etkisi nedir?',
  'yenilikçilik nedir':
    'Yenilikçilik, yeni fikirler ve yöntemler geliştirme sürecidir. Mevcut sorunlara çözüm bulmayı ve iyileştirme yapmayı amaçlar. Sence yenilikçilik toplumsal gelişimi nasıl etkiler?',
  'kültürel çeşitlilik nedir':
    'Kültürel çeşitlilik, farklı kültürlerin bir arada yaşaması ve etkileşimidir. Tolerans, saygı ve karşılıklı öğrenme temel üzerine kurulur. Sence kültürel çeşitlilik toplumu nasıl zenginleştirir?',
  'globalleşme nedir':
    'Globalleşme, ülkeler arasındaki ekonomik, siyasi ve kültürel etkileşimin artmasıdır. Ticaret, iletişim ve seyahat kolaylaşır. Sence globalleşmenin avantajları ve dezavantajları nelerdir?',
  'teknoloji etkisi':
    'Teknoloji, yaşamı kolaylaştıran ve hızlandıran araçlar ve yöntemler bütünüdür. İletişim, ulaşım ve sağlık gibi alanları etkiler. Sence teknolojinin insan hayatını değiştiren en önemli yönü nedir?',
  'siber güvenlik nedir':
    'Siber güvenlik, dijital sistemleri ve verileri koruma işidir. Hacker saldırıları, veri sızıntıları ve kimlik hırsızlığı gibi tehditleri önler. Sence siber güvenlik neden herkes için önemlidir?',
  'big data nedir':
    'Big data (büyük veri), çok büyük miktarda verinin toplanması, işlenmesi ve analiz edilmesidir. İş zekası, karar verme ve tahminleme için kullanılır. Sence büyük verinin gelecekteki rolü ne olacak?',
  'bulut bilişim nedir':
    'Bulut bilişim, internet üzerinden sunulan bilgi işlem hizmetleridir. Depolama, yazılım ve işlem gücünü içerir. Sence bulut bilişimin iş dünyasındaki avantajları nelerdir?',
  'nepotizm nedir':
    'Nepotizm, akrabalık ilişkilerini kullanarak iş veya imtiyaz sağlamaktır. Adalet ve liyakat ilkesine aykırıdır. Sence nepotizm toplum üzerinde nasıl bir etki yaratır?',
  'yolsuzluk nedir':
    'Yolsuzluk, kamu görevini kötüye kullanma ve rüşvet alma durumudur. Hukukun üstünlüğüne zarar verir. Sence yolsuzlukla mücadele neden önemlidir?',
  'ayrımcılık nedir':
    'Ayrımcılık, insanların ırk, cinsiyet, din gibi özelliklere göre farklı muamele görmesidir. İnsan haklarına aykırıdır. Sence ayrımcılığı önlemek için ne yapılabilir?',
  'eşitlik nedir':
    'Eşitlik, herkesin aynı haklara ve fırsatlara sahip olması ilkesidir. Hukuk önünde eşitlik, eğitim eşitliği gibi alanları kapsar. Sence toplumsal eşitliği sağlamak için hangi adımlar atılmalı?',
  'özgürlük nedir':
    'Özgürlük, kişinin kendi kararlarını verme ve hareket etme hakkıdır. Ancak başkalarının özgürlüğünü sınırlamamak şartıyla. Sence özgürlük ile sorumluluk arasındaki ilişki nedir?',
  'adalet nedir':
    'Adalet, hakların korunması ve haksızlığın önlenmesi ilkesidir. Hukuk sistemi ile sağlanır. Sence adaletin toplumsal düzen üzerindeki rolü nedir?',
  'barış nedir':
    'Barış, çatışmaların olmadığı ve insanların huzur içinde yaşadığı durumudur. Savaşın yokluğu değil, olumlu bir durumdur. Sence barışın korunması için ne yapılmalı?',
  'savaş nedir':
    'Savaş, devletler veya gruplar arasındaki silahlı çatışmadır. Siyasi, ekonomik ve insani sonuçları vardır. Sence savaşın kaçınılmaz olduğu durumlar var mıdır?',
  'terör nedir':
    'Terör, siyasi amaçlarla şiddet kullanma ve korku yayma eylemidir. Sivil hedefleri hedef alır. Sence terörle mücadele yöntemleri nelerdir?',
  'mülteci nedir':
    'Mülteci, savaş, şiddet veya zulüm nedeniyle ülkesini terk etmek zorunda kalan kişidir. Uluslararası koruma hakkına sahiptir. Sence mülteci krizlerinin çözümü nedir?',
  'insan hakları nedir':
    'İnsan hakları, her insanın doğuştan sahip olduğu haklardır. Yaşam, özgürlük, eğitim gibi hakları içerir. Evrensel Beyannname ile korunur. Sence insan haklarının korunması neden önemlidir?',
  'çevre kirliliği nedir':
    'Çevre kirliliği, doğanın zararlı maddelerle kirletilmesidir. Hava, su ve toprak kirliliği gibi türleri vardır. Sence çevre kirliliğinin önlenmesi için ne yapılmalı?',
  'doğal kaynaklar nedir':
    'Doğal kaynaklar, doğadan elde edilen ve insan kullanımına sunulan maddelerdir. Su, maden, orman gibi kaynaklar sınırlıdır. Sence doğal kaynakların sürdürülebilir kullanımı nasıl sağlanır?',
  'yenilenebilir enerji nedir':
    'Yenilenebilir enerji, tükenmeyen ve doğaya zarar vermeyen enerji kaynaklarıdır. Güneş, rüzgar, hidroelektrik gibi türleri vardır. Sence yenilenebilir enerji gelecekteki rolü ne olacak?',
  'atık yönetimi nedir':
    'Atık yönetimi, atıkların toplanması, işlenmesi ve bertaraf edilmesi sürecidir. Geri dönüşüm ve kompostlama gibi yöntemler içerir. Sence atık yönetiminin çevre üzerindeki etkisi nedir?',
  'biyolojik çeşitlilik nedir':
    'Biyolojik çeşitlilik, canlı türlerinin ve ekosistemlerin çeşitliliğidir. Ekosistem dengesi için önemlidir. Sence biyolojik çeşitliliğin korunması neden gereklidir?',
  'iklim bilimi nedir':
    'İklim bilimi, Dünya\'nın iklimini ve değişimini inceleyen bilim dalıdır. Küresel ısınma, iklim modelleri gibi konulara odaklanır. Sence iklim biliminin gelecekteki önemi nedir?',
  'jeoloji nedir':
    'Jeoloji, Dünya\'nın yapısını, tarihini ve süreçlerini inceleyen bilim dalıdır. Kayaçlar, mineraller ve tektonik hareketler gibi konulara odaklanır. Sence jeolojinin günlük hayattaki uygulamaları nelerdir?',
  'astronomi nedir':
    'Astronomi, evreni, yıldızları, gezegenleri ve diğer gök cisimlerini inceleyen bilim dalıdır. Evrenin kökeni ve yapısı hakkında bilgi verir. Sence astronomi insanlığın dünya görüşünü nasıl etkiledi?',
  'fizik bilimi nedir':
    'Fizik, maddenin ve enerjinin doğasını inceleyen temel bilim dalıdır. Kuvvet, hareket, enerji gibi kavramları içerir. Sence fizik kuramları teknolojiyi nasıl etkiler?',
  'kimya bilimi nedir':
    'Kimya, maddelerin yapısını, özelliklerini ve dönüşümlerini inceleyen bilim dalıdır. Atomlar, moleküller ve tepkimeler gibi konulara odaklanır. Sence kimyanın günlük hayattaki uygulamaları nelerdir?',
  'biyoloji bilimi nedir':
    'Biyoloji, canlıların yapısını, işlevlerini ve etkileşimlerini inceleyen bilim dalıdır. Hücre, genetik, ekoloji gibi alanları kapsar. Sence biyolojik araştırmaların gelecekteki rolü ne olacak?',
  'tıp bilimi nedir':
    'Tıp, insan sağlığını koruma, hastalıkları tanıma ve tedavi etme bilimidir. Anatomi, fizyoloji, farmakoloji gibi dalları vardır. Sence tıbbın gelişimi insan ömrünü nasıl etkiledi?',
  'mühendislik nedir':
    'Mühendislik, bilimsel prensipleri kullanarak pratik çözümler geliştirme sanatıdır. İnşaat, makine, yazılım gibi dalları vardır. Sence mühendislik toplumsal gelişimi nasıl etkiler?',
  'matematik nedir':
    'Matematik, sayılar, yapılar, uzay ve değişim ile ilgilenen soyut bir bilimdir. Cebir, geometri, analiz gibi dalları vardır. Sence matematiğin günlük hayattaki rolü nedir?',
  'istatistik nedir':
    'İstatistik, verilerin toplanması, analizi ve yorumlanması bilimidir. Olasılık, örnekleme, tahmin gibi teknikleri içerir. Sence istatistik karar alma süreçlerinde nasıl kullanılır?',
  'bilim felsefesi nedir':
    'Bilim felsefesi, bilimin doğasını, yöntemlerini ve sınırlarını inceleyen felsefe dalıdır. Bilginin doğruluğu ve bilimsel yöntem gibi konulara odaklanır. Sence bilim felsefesi bilimsel araştırmaları nasıl etkiler?',
  'etik bilimi nedir':
    'Etik bilimi, ahlaki değerlerin ve ilkelerin sistemli incelemesidir. Doğru-yanlış, iyi-kötü kavramlarını felsefi olarak ele alır. Sence etik bilimi pratik kararları nasıl etkiler?',
  'estetik bilimi nedir':
    'Estetik bilimi, güzellik, sanat ve tatmin duygusunu inceleyen felsefe dalıdır. Sanat eserlerinin değerlendirilmesi ve sanat teorisi ile ilgilenir. Sence estetik bilimi sanat dünyasındaki rolü nedir?',
  'mantık bilimi nedir':
    'Mantık bilimi, doğru düşünme ve akıl yürütme kurallarını sistemli olarak inceleyen bilim dalıdır. Önerme mantığı, çıkarım mantığı gibi alanları kapsar. Sence mantık bilimi argümantasyonu nasıl güçlendirir?',
  'epistemoloji nedir':
    'Epistemoloji, bilginin doğasını, kaynaklarını ve sınırlarını inceleyen felsefe dalıdır. "Bilgi nedir?", "Nasıl bilebiliriz?" gibi sorulara cevap arar. Sence epistemoloji modern bilgi toplumunda neden önemlidir?',
  'metafizik nedir':
    'Metafizik, varlığın doğasını ve gerçekliğin temel yapısını inceleyen felsefe dalıdır. Zaman, uzay, neden-sonuç gibi kavramlara odaklanır. Sence metafizik sorularının günlük hayattaki yansımaları nelerdir?',
  'siyaset felsefesi nedir':
    'Siyaset felsefesi, iktidar, adalet, özgürlük gibi siyasi kavramları inceleyen felsefe dalıdır. İdeal toplum yapısı ve yönetim biçimleri üzerine sorular sorar. Sence siyaset felsefesi günümüz siyasetini nasıl etkiler?',
  'din felsefesi nedir':
    'Din felsefesi, dini inançların, dogmaların ve pratiklerin rasyonel analizi ile ilgilenir. Tanrının varlığı, kötülük problemi gibi konulara odaklanır. Sence din felsefesi inanç ve akıl arasındaki ilişkiyi nasıl şekillendirir?',
};

export async function getCachedAiResponse(cacheKey: string, rawPrompt?: string): Promise<string | null> {
  // Check pre-cached suggestions first
  if (rawPrompt) {
    const normalizedPrompt = rawPrompt.trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
    if (PRE_CACHED_SUGGESTION_RESPONSES[normalizedPrompt]) {
      return PRE_CACHED_SUGGESTION_RESPONSES[normalizedPrompt];
    }
  }

  // Try Supabase cache first
  try {
    const supabaseResponse = await getSupabaseCachedResponse(cacheKey);
    if (supabaseResponse) {
      return supabaseResponse;
    }
  } catch (err) {
    console.error('Supabase cache error, falling back to localStorage:', err);
  }

  // Fallback to localStorage
  const raw = safeRead(AI_CACHE_KEY);
  if (!raw) return null;
  try {
    const store = JSON.parse(raw) as Record<string, { text: string; ts: number }>;
    const hit = store[cacheKey];
    if (hit && typeof hit.text === 'string' && hit.text.trim()) {
      return hit.text;
    }
  } catch {
    return null;
  }
  return null;
}

export async function setCachedAiResponse(
  cacheKey: string,
  text: string,
  mode: string = 'debrief',
  topicId?: string
): Promise<void> {
  if (!cacheKey || !text || !text.trim()) return;

  // Try to save to Supabase
  try {
    await setSupabaseCachedResponse(cacheKey, text, mode, topicId);
  } catch (err) {
    console.error('Supabase cache error, falling back to localStorage:', err);
  }

  // Fallback to localStorage
  let store: Record<string, { text: string; ts: number }> = {};
  const raw = safeRead(AI_CACHE_KEY);
  if (raw) {
    try {
      store = JSON.parse(raw) || {};
    } catch {
      store = {};
    }
  }
  const keys = Object.keys(store);
  if (keys.length > 80) {
    const oldestKey = keys.sort((a, b) => (store[a]?.ts || 0) - (store[b]?.ts || 0))[0];
    if (oldestKey) delete store[oldestKey];
  }
  store[cacheKey] = { text: text.trim(), ts: Date.now() };
  safeWrite(AI_CACHE_KEY, JSON.stringify(store));
}

function extractMisconceptionsFromMindFlowData(
  data: MindFlowData,
  canonicalId: string,
  effectiveUnitId: string
): string[] {
  const collected: string[] = [];
  const levels = [data.tyt, data.ayt].filter(Boolean);
  for (const lvl of levels) {
    for (const subj of lvl.subjects || []) {
      for (const unit of subj.units || []) {
        const unitCanonical = resolveCanonicalTopicId(unit.unitId);
        const isMatchingUnit =
          unitCanonical === effectiveUnitId || unitCanonical === canonicalId;
        for (const node of unit.nodes || []) {
          const nodeCanonical = resolveCanonicalTopicId(node.id);
          if (
            (isMatchingUnit || nodeCanonical === canonicalId || nodeCanonical === effectiveUnitId) &&
            Array.isArray(node.errors)
          ) {
            for (const err of node.errors) {
              if (typeof err === 'string' && err.trim()) {
                collected.push(err.trim());
              }
            }
          }
        }
      }
    }
  }
  return collected;
}

/**
 * Extracts active misconceptions recorded in MindFlowView ('mindflow_data') for a topic
 */
export function getMindFlowMisconceptions(topicId: string): string[] {
  const canonicalId = resolveCanonicalTopicId(topicId);
  const parent = getParentTopic(canonicalId);
  const effectiveUnitId = parent?.id || canonicalId;
  const collected: string[] = [];

  const raw = safeRead('mindflow_data');
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<MindFlowData> & {
        misconceptions?: Record<string, Array<{ text?: string } | string>>;
      };
      if (parsed.misconceptions) {
        const candidates = [
          parsed.misconceptions[topicId],
          parsed.misconceptions[canonicalId],
          parsed.misconceptions[effectiveUnitId],
        ];
        for (const list of candidates) {
          if (Array.isArray(list)) {
            for (const item of list) {
              const text = typeof item === 'string' ? item : item?.text;
              if (text && text.trim()) {
                collected.push(text.trim());
              }
            }
          }
        }
      }
      if (parsed.tyt || parsed.ayt) {
        collected.push(
          ...extractMisconceptionsFromMindFlowData(
            parsed as MindFlowData,
            canonicalId,
            effectiveUnitId
          )
        );
      }
    } catch {
      // Fallback to default below
    }
  }

  if (collected.length === 0) {
    collected.push(
      ...extractMisconceptionsFromMindFlowData(
        DEFAULT_MIND_FLOW_DATA,
        canonicalId,
        effectiveUnitId
      )
    );
  }

  return Array.from(new Set(collected)).slice(0, 4);
}

/**
 * Builds compact cognitive telemetry for the selected topic/subtopic (Build AI-2)
 */
export function buildStudentTelemetry(topicId: string): StudentTelemetry {
  const canonicalId = resolveCanonicalTopicId(topicId);
  const node = getTopicById(canonicalId);
  const parent = getParentTopic(canonicalId);
  const effectiveTopic: TopicNode | undefined = parent || node;
  const effectiveTopicId = effectiveTopic?.id || canonicalId || 'tyt-mat-temel-kavramlar';

  const masteryProb = getMasteryProbability(effectiveTopicId);
  const masteryPercent = Math.round(masteryProb * 100);

  const rawAttempts = getAttempts();
  const history: UserHistory = {
    attempts: rawAttempts.map((a) => ({
      topicId: resolveCanonicalTopicId(a.topicId),
      timestamp: a.timestamp,
      correct: a.correct,
      accuracy: a.accuracy,
      masteryBefore: 0.2,
      masteryAfter: a.accuracy / 100,
    })),
    sessions: [],
  };

  let rootWeaknessTitle: string | undefined;
  let rootWeaknessMasteryPercent: number | undefined;
  const weakness = findRootWeakness(effectiveTopicId, history);
  if (weakness && weakness.rootNodeId !== effectiveTopicId) {
    rootWeaknessTitle = weakness.rootNodeName;
    rootWeaknessMasteryPercent = Math.round(
      getMasteryProbability(weakness.rootNodeId) * 100
    );
  } else if (effectiveTopic && effectiveTopic.prerequisites.length > 0) {
    for (const prereqId of effectiveTopic.prerequisites) {
      const prereqNode = getTopicById(prereqId);
      const prereqProb = getMasteryProbability(prereqId);
      if (prereqNode && prereqProb < 0.5) {
        rootWeaknessTitle = prereqNode.name;
        rootWeaknessMasteryPercent = Math.round(prereqProb * 100);
        break;
      }
    }
  }

  const isSubtopic = Boolean(node && parent && node.id !== parent.id);

  return {
    topicId: effectiveTopicId,
    topicTitle: effectiveTopic?.name || 'Temel Kavramlar',
    subject: effectiveTopic?.subject || 'Matematik',
    level: effectiveTopic?.level || 'TYT',
    subtopicTitle: isSubtopic ? node?.name : undefined,
    masteryPercent,
    rootWeaknessTitle,
    rootWeaknessMasteryPercent,
    misconceptions: getMindFlowMisconceptions(canonicalId),
    socraticMode: getSocraticMode(),
  };
}

/**
 * Pre-generated static Socratic hints for built-in QUESTION_BANK items ($0 cost, 0ms latency)
 */
const STATIC_SOCRATIC_HINTS: Record<string, string> = {
  // MATHEMATIK - Tam Sayılar
  '3a + 5 ifadesi çift bir tam sayı ise, a hakkında ne söylenebilir?':
    'İki tam sayının toplamının **çift** çıkması için toplanan terimlerin tek/çift durumu ne olmalı? $5$ sayısı tek olduğuna göre $3a$ çarpımı tek mi çift mi olmalı?',
  'Ardışık 3 çift tam sayının toplamı 42 ise en büyüğü kaçtır?':
    'Ardışık çift sayılar ikişer ikişer büyür ($x-2, x, x+2$). Ortanca sayıya $x$ dersen toplamları olan $42$\'yi $3$\'e böldüğünde hangi sayıyı bulursun?',
  'a < 0 < b olmak üzere, |a| - |b| + |a - b| ifadesinin eşiti nedir?':
    'Mutlak değerin içi negatifse dışarı eksi ile çarpılarak çıkar. $a < 0$ ve $b > 0$ olduğuna göre $(a - b)$ farkının işareti pozitif midir, negatif mi?',

  // MATHEMATIK - Oran-Orantı
  'Bir hareketli gideceği yolun ilk yarısını 40 km/s, ikinci yarısını 60 km/s hızla alıyor. Ortalama hızı kaç km/s olur?':
    'Dikkat! Ortalama hız aritmetik ortalama $(40+60)/2 = 50$ **değildir**, çünkü iki yarı yolda geçen süreler farklıdır! Yolu $120\\text{ km} + 120\\text{ km} = 240\\text{ km}$ seçersen toplam süre kaç saat çıkar?',
  'Bir işi A tek başına 12 günde, B tek başına 6 günde bitiriyor. İkisi birlikte kaç günde bitirir?':
    'Birim zamanda yapılan işe bakalım: A günde işin $\\frac{1}{12}$\'sini, B ise günde $\\frac{1}{6}$\'sını yapıyor. İkisi birlikte 1 günde işin kaçta kaçını tamamlar?',

  // MATHEMATIK - Fonksiyonlar
  'f(x) = 2x + 3 ve g(x) = x² - 1 ise (f ∘ g)(2) kaçtır?':
    'Bileşke fonksiyonda $(f \\circ g)(2) = f(g(2))$ demektir; yani önce **içteki** $g(2)$ değerini hesaplamalısın. $g(2) = 2^2 - 1$ kaç çıkar?',
  'P(x) = 2x + 3 ise P(1) kaçtır?':
    'Polinomda $P(1)$ değerini bulmak için $x$ gördüğün yere $1$ yazıp işlemi tamamladığında hangi sayıya ulaşırsın?',
  'f(x) = 2x + 3 ise f(5) kaçtır?':
    'Fonksiyon kuralında girdi olarak $x = 5$ verildiğinde, önce $2 \\cdot 5$ çarpımını yapıp ardından $3$ eklersek çıktı kaç olur?',
  'Hangisi bir fonksiyondur?':
    'Fonksiyon tanımına göre tanım kümesindeki **her** eleman, değer kümesinde yalnız **kaç** elemanla eşleşmelidir?',
  'f(x) = x² ise f(-3) kaçtır?':
    'Negatif bir sayının çift kuvvetini alırken $(-3) \\cdot (-3)$ çarpımının işareti ne olur?',
  'Bileşik fonksiyonda (f∘g)(x) neyi ifade eder?':
    'Bileşke işleminde sağdaki fonksiyon içteki girdiyi üretir; yani önce $g(x)$ hesaplanıp hangi fonksiyonun içine yazılır?',
  'f(x) = 3x - 1 ise f⁻¹(x) nedir?':
    '$y = 3x - 1$ denkleminde $x$\'i yalnız bırakmak için sırasıyla $-1$\'i karşıya atıp $3$\'e böldüğünde hangi ifadeyi bulursun?',

  // MATHEMATIK - Türev ve İntegral
  "f(x) = x³ ise f'(x) nedir?":
    'Kuvvet türev kuralı $(x^n)\' = n \\cdot x^{n-1}$ bağıntısını hatırla: Üs olan $3$ başa katsayı olarak indiğinde yeni üs kaç olur?',
  'Sabit sayının türevi kaçtır?':
    'Türev anlık değişim oranı demektir; $x$ değişirken hiç değişmeyen sabit bir sayının değişim hızı (ve yatay doğrunun eğimi) ne olmalıdır?',
  "f(x) = 5x ise f'(x) nedir?":
    '$f(x) = 5x^1$ ifadesinde $x^1$\'in üssü $1$ azalıp $x^0 = 1$ olduğunda geriye hangi katsayı kalır?',
  'Türevin geometrik anlamı nedir?':
    'Bir eğri üzerindeki iki nokta birbirine sonsuz yaklaşırken kesen doğru eğriye teğet olur. Bu durumda türev o noktadaki teğetin hangi özelliğini verir?',
  "f(x) = x² + 2x ise f'(2) kaçtır?":
    'Önce terim terim türev alıp $f\'(x) = 2x + 2$ ifadesini bulmalısın. Şimdi $x = 2$ değerini yerine yazdığında sonuç kaç çıkar?',
  '∫x² dx ifadesi aşağıdakilerden hangisidir?':
    'Polinom integrali kuralı $\\int x^n dx = \\frac{x^{n+1}}{n+1} + C$ olduğuna göre, $n=2$ için üssü $1$ artırıp yeni üsse böldüğünde hangi ifadeyi elde edersin?',
  '∫1 dx ifadesi nedir?':
    'Hangi fonksiyonun $x$\'e göre türevini aldığında sonuç sabit $1$ sayısını verir?',
  'Türevi f(x) olan fonksiyona ne denir?':
    'Türev alma işleminin tersi olan ve sabit $C$ terimini içeren genel ters-türev ailesine hangi ad verilir?',
  'Belirli integral hangi kavramı hesaplar?':
    'Riemann toplamında sonsuz küçük dikdörtgenlerin taban çarpı yükseklik değerlerini topladığımızda eğrinin altında kalan hangi geometrik büyüklüğü buluruz?',
  '∫(2x) dx ifadesi nedir?':
    'Kuvveti $1$ artırıp yeni kuvvete böldüğümüzde $2 \\cdot \\frac{x^2}{2} + C$ ifadesi nasıl sadeleşir?',

  // FİZİK - Kuvvet ve Hareket
  'Yatay sürtünmesiz düzlemde 4 kg kütleli cisme 20 N yatay kuvvet uygulanıyor. İvmesi kaç m/s² olur?':
    'Newton\'un Temel Yasası $F_{net} = m \\cdot a$ bağıntısını hatırla. Sürtünme olmadığına göre $20\\text{ N}$ net kuvveti $4\\text{ kg}$ kütleye böldüğünde ivme ne olur?',
  'Enerji Korunumu Yasası nedir?':
    'Kapalı bir sistemde toplam enerji ne olur? Enerji bir formdan diğerine geçebilir ancak toplam miktar değişmez. Peki potansiyel enerji azalırken kinetik enerji ne olur?',
  'İki cisim arasında çekim kuvveti nasıl hesaplanır?':
    'Newton\'un Evrensel Çekim Yasası $F = G \\frac{m_1 m_2}{r^2}$ formülüne göre, iki kütle arasındaki mesafe ikiye katlanırsa kuvvet nasıl değişir?',
  'Serbest düşen bir cismin hızı nasıl artar?':
    'Yerçekimi ivmesi $g$ ile düşen cisimde $v = g \\cdot t$ bağıntısı geçerli. Süre arttıkça hız nasıl değişir?',

  // KİMYA - Atom Yapısı
  '₁₁Na⁺ iyonunun elektron sayısı kaçtır?':
    'Nötr bir atomda elektron sayısı proton sayısına ($11$) eşittir. Atom $+1$ yüklü katyon haline geçtiğinde $1$ elektron **vermiş** mi olur, **almış** mi?',
  'Periyodik tabloda benzer özellik gösteren elementler nerede yer alır?':
    'Aynı gruptaki (dikey sütun) elementler aynı değerlik elektron sayısına sahiptir. Bu nedenle kimyasal özellikleri benzerdir. Sence hangi gruptaki elementler en aktiftir?',
  'Mol kavramı nedir?':
    'Mol, tıpkı "1 düzine = 12" gibi bir sayma birimidir. $1\\text{ mol} = 6,02 \\times 10^{23}$ tanecik. Sence $1\\text{ mol}$ su molekülü kaç gram eder?',
  'Hacim konsantrasyonu nasıl hesaplanır?':
    'Hacim konsantrasyonu (C), çözünen maddesinin hacminin çözeltinin toplam hacmine oranıdır: $C = \\frac{V_{çözünen}}{V_{çözelti}}$. 100 mL çözeltide 20 mL çözünen varsa konsantrasyon kaçtır?',

  // BİYOLOJİ - Hücre
  'Aşağıdaki organellerden hangisi çift zarlıdır?':
    'Hücrede kendi DNA, RNA ve ribozomuna sahip olup enerji dönüşümü yapan iki özel organel çift zarlıdır. Şıklardan hangisi hücresel solunumla ATP üreten enerji santralidir?',
  'Mitoz ve mayoz arasındaki temel fark nedir?':
    'Mitoz vücut hücrelerinde genetik kopya üretirken ($2n \\rightarrow 2n$), mayoz üreme hücrelerinde kromozom sayısını yarıya indirir ($2n \\rightarrow n$). Mayoz\'un biyolojik önemi nedir?',
  'Fotosentez hangi organelde gerçekleşir?':
    'Güneş enerjisini kimyasal enerjiye (glikoz) dönüştüren organel kloroplasttır. Reaksiyonun girdileri ($\\text{CO}_2 + \\text{H}_2\\text{O} + ışık$) ve çıktıları ($\\text{O}_2 + \\text{glikoz}$) nelerdir?',
  'DNA yapısında hangi nükleotitler bulunur?':
    'DNA çift sarmallı yapıda adenin (A), guanin (G), sitozin (C) ve timin (T) bulunur. Hangi iki nükleotit birbirine tam eşleşir (komplementer) ve kaç hidrojen bağı ile tutunur?',

  // TÜRKÇE - Paragraf
  '"Sanatçı, eserlerinde toplumsal sorunları işlerken dili sade tutmuş; ancak son romanında ağır ve süslü bir anlatıma yönelmiştir." cümlesinden kesin olarak çıkarılabilecek yargı hangisidir?':
    'Kesin yargı sorularında yorum katmadan yalnızca metindeki değişime odaklanmalıyız: Sanatçının önceki eserleriyle **son romanı** arasında hangi açıdan bir fark oluşmuştur?',
  'Paragrafta ana düşünce nasıl bulunur?':
    'Ana düşünce, yazarın metni yazarken odaklandığı temel mesajdır. Genellikle giriş cümlesinde veya özetleyici bağlaçlarla ("kısacası", "demek ki") son cümlelerde belirir. Yardımcı örnekler ile ana iddia arasındaki fark nedir?',
  'Sözcük anlamı ile terim anlamı arasındaki fark nedir?':
    'Sözcük anlamı kelimenin sözlük karşılığıdır; terim anlamı ise bir bilim dalında özel bir kavramı ifade eder. "Kök" kelimesi botanikte ile matematikte aynı anlamı mı taşır?',
  'Cümlenin ögeleri nelerdir?':
    'Türkçede temel cümle ögeleri özne, yüklem ve nesnedir. "Ahmet kitap okuyor" cümlesinde özne, yüklem ve nesne hangi kelimelerdir?',

  // EDEBİYAT - Şiir
  'Bir şiirde beyit nedir?':
    'Divan şiirinde beyit, iki mısradan oluşan temel birimdir. Her beyitte birinci mısra "mesi" ve ikinci mısra "mesi-i sânî" adını alır. Modern şiirde bu yapı aynı mıdır?',
  'Aruz nedir?':
    'Aruz, Arap kökenli veznin ölçülü bir sistemle yazıldığı bir kaidedir. Uzun ve kısa hecelerin belirli bir dizilişiyle oluşur. Serbest şiirde aruz kullanılır mı?',
  'Lirik şiirin özelliği nedir?':
    'Lirik şiir, şairin duygularını, düşüncelerini ve iç dünyasını ifade eder. Didaktik (öğretici) şiir ile arasındaki temel fark nedir?',

  // TARİH - Osmanlı
  'I. Meşrutiyet ne zaman ilan edildi?':
    'I. Meşrutiyet 1876 yılında II. Abdülhamit döneminde ilan edildi. Kanun-i Esasi ile ilk anayasal yönetime geçildi. Sence bu dönemin öncesi ile sonrası arasındaki temel fark nedir?',
  'Kurtuluş Savaşı\'nın ilk cephesi neresidir?':
    'Kurtuluş Savaşı\'nın ilk cephesi Erzurum\'da açıldı. 23 Nisan 1920\'de TBMM\'nin açılması ile ulusal direniş resmiyet kazandı. TBMM\'nin açılma nedeni nedir?',
  'Lozan Antlaşması\'nın önemi nedir?':
    'Lozan Antlaşması (1923), Türkiye\'nin sınırlarını tespit eden ve bağımsızlığını tanıyan uluslararası antlaşmadır. Sevr Antlaşması ile arasındaki temel fark nedir?',

  // COĞRAFYA - Harita
  'Harita üzerinde ölçek neyi gösterir?':
    'Ölçek, haritadaki mesafelerin gerçek mesafelere oranını ifade eder (örneğin 1:100.000). Haritada 1 cm gerçek hayatta kaç metreye karşılık gelir?',
  'Ekvator ne işe yarar?':
    'Ekvator, Dünya\'yı Kuzey ve Güney yarımkürelere ayıran hayali çizgidir. Ekvator\'a yakın bölgelerde iklim nasıl olur, kutuplara gittikçe nasıl değişir?',
  'Türkiye\'de hangi iklim tipi görülür?':
    'Türkiye\'de karasal, Akdeniz, Karadeniz ve step iklimleri görülür. Coğrafi konum (enlem-boylam) ve yükseklik iklimi nasıl etkiler?',

  // FELSEFE - Bilgi
  'Rasyonalizm nedir?':
    'Rasyonalizm, bilgiye duyulardan değil, akıl yürütme ve mantıkla ulaşılabileceğini savunur. Empirizm ile arasındaki temel fark nedir?',
  'Etik nedir?':
    'Etik, ahlaki değerleri, doğru-yanlış kavramlarını ve insan davranışlarını inceleyen felsefe dalıdır. "İyi" ve "kötü" kavramları nasıl belirlenir?',
  'Varlık felsefesi (ontoloji) neyi inceler?':
    'Ontoloji, varlığın doğasını, var olanların özelliklerini ve varlık türlerini inceler. Maddi ve ruhsal varlıklar arasındaki ilişki nedir?',

  // DİN KÜLTÜRÜ - İslam
  'Hac ne zaman yapılır?':
    'Hac, İslam\'ın beş şartından biridir ve Zilhicce ayında yapılır. Mekke\'ye gidip Kabe\'yi tavaf etmeyi içerir. Hac\'ın ruhani anlamı nedir?',
  'İslam\'da kutsal kitap nedir?':
    'İslam\'da kutsal kitap Kur\'an-ı Kerim\'dir. Hz. Muhammed\'e vahiy yoluyla indirildi. Kur\'an\'ın diğer kutsal kitaplardan farkı nedir?',
  'Oruç neyi temsil eder?':
    'Ramazan ayında tutulan oruç, sabah imsaktan akşam güneş batıncaya kadar yeme-içmekten uzak durmayı içerir. Bedeni ve ruhu temizleme amacını nasıl gerçekleştirir?',

  // Additional Common Math Questions
  'Bir sayının karesi 64 ise sayı kaçtır?':
    'Bir sayının karesi $x^2 = 64$ ise, sayı $\\sqrt{64} = \\pm 8$ olabilir. Sence hem pozitif hem negatif sonuç doğru mu, yoksa bağlama göre tek bir sonuç mu var?',
  'Üslü sayılarda çarpma kuralı nedir?':
    'Tabanları aynı olan üslü sayılar çarpılırken üsler toplanır: $a^m \\cdot a^n = a^{m+n}$. $2^3 \\cdot 2^4$ işleminin sonucu kaçtır?',
  'Köklü ifadelerde çarpma kuralı nedir?':
    'Kök içi çarpılırken $\\sqrt{a} \\cdot \\sqrt{b} = \\sqrt{a \\cdot b}$ olur. $\\sqrt{3} \\cdot \\sqrt{12}$ ifadesi nasıl sadeleşir?',

  // Additional Physics Questions
  'Basınç nasıl hesaplanır?':
    'Basınç ($P$), kuvvetin ($F$) alana ($A)\'ya oranıdır: $P = \\frac{F}{A}$. Aynı kuvvet daha küçük alana uygulanırsa basınç artar mı azalır?',
  'Sürtünme kuvveti hareket yönüne ne etki eder?':
    'Sürtünme kuvveti her zaman hareketin ters yönündedir ve hareketi yavaşlatır. Sürtünme olmasaydı hareket ne olurdu?',

  // Additional Chemistry Questions
  'Nötralizasyon tepkimesi nedir?':
    'Asit ve baz tepkimesinde tuz ve su oluşur. Örneğin $\text{HCl} + \text{NaOH} \\rightarrow \text{NaCl} + \text{H}_2\\text{O}$. Bu tepkimenin pH değeri ne olur?',
  'Redoks tepkimesi nedir?':
    'Redoks tepkimesinde elektron transferi gerçekleşir. Bir madde elektron verir (oksitlenur), diğeri alır (indirgenir). Metal korozyonu hangi süreçtir?',

  // Additional Biology Questions
  'Mitokondri ne işe yarar?':
    'Mitokondri, hücrenin enerji santralidir ve ATP üretir. Aerobik solunum burada gerçekleşir. Neden bazı hücrelerde daha fazla mitokondri vardır?',
  'Ribozom ne işe yarar?':
    'Ribozomlar protein sentezinden sorumludur. mRNA üzerindeki genetik bilgiye göre amino asitleri birleştirir. Protein sentezi neden hayati önem taşır?',

  // Additional Turkish Questions
  'Yazım kurallarında birleşik yazılan kelimeler nelerdir?':
    'İsim ve fiil birleşimleri, bileşik sıfatlar, bazı bağlaçlar birleşik yazılır. "Çocuk oyunları" mı yoksa "çocukoyunları" mı doğru?',
  'Anlam bakımından zıt kelimelere ne denir?':
    'Zıt anlamlı kelimelere "zıt karşılık" denir. "uzun" kelimesinin zıt anlamı nedir?',

  // Additional Literature Questions
  'Roman özellikleri nelerdir?':
    'Roman, uzun anlatılı bir edebi türdür; karakterler, olay örgüsü, zaman ve mekan unsurlarını içerir. Hikaye ile roman arasındaki temel fark nedir?',
  'Mecaz nedir?':
    'Mecaz, bir kelimenin gerçek anlamından tamamen ayrılan, benzetme yoluyla oluşturulan anlamdır. "Kafa yaktım" ifadesinde gerçek anlam nedir?',

  // Additional History Questions
  'Malazgirt Savaşı\'nın önemi nedir?':
    '1071 Malazgirt Savaşı\'nda Selçuklular Bizans\'ı yenerek Anadolu\'ya kapıları açtı. Bu savaşın Türk tarihi için neden dönüm noktasıdır?',
  'Milli Mücadele ne zaman başladı?':
    'Milli Mücadele 1919\'da Samsun\'da Mustafa Kemal\'in önderliğinde başladı. Mondros Ateşkes Antlaşması\'ndan sonra neden direniş gerekliydi?',

  // Additional Geography Questions
  'Plaka kodları neyi gösterir?':
    'Türkiye\'de plaka kodları illerin sıralamasına göre verilir. İstanbul\'un plaka kodu kaçtır ve neden 34?',
  'Nüfus yoğunluğu nasıl hesaplanır?':
    'Nüfus yoğunluğu, bir bölgedeki nüfusun o bölgenin alanına oranıdır. Nüfusu aynı olan iki bölgeden birinin alanı daha küçükse yoğunluğu nasıl olur?',

  // Additional Philosophy Questions
  'Epistemoloji nedir?':
    'Epistemoloji, bilginin doğasını, kaynaklarını ve sınırlarını inceleyen felsefe dalıdır. "Gerçek bilgiye nasıl ulaşırız?" sorusuna cevap arar.',
  'Estetik nedir?':
    'Estetik, güzellik, sanat ve tatmin duygusunu inceleyen felsefe dalıdır. "Güzel" kavramı subjektif mi, objektif mi?',

  // Additional Religion Questions
  'Zekat nedir?':
    'Zekat, zengin Müslümanların belirli bir oranda malını fakirlere vermesidir. İslam\'ın beş şartından biridir. Zekatın toplumsal önemi nedir?',
  'Namaz nedir?':
    'Namaz, Müslümanların günde beş vakit Allah\'a yöneldiği ibadettir. Ruhi ve bedeni temizleme işlevi nedir?',

  // More Math
  '0°C deki 10 g buzu 0°C de suya dönüştürmek için kaç cal ısı gerekir? (L_erime = 80 cal/g)':
    'Sıcaklık değişmeden sadece hal değişimi (erime) gerçekleşiyor! Hal değişimi ısısı formülü $Q = m \\cdot L_e$ olduğuna göre $10\\text{ g}$ ile $80\\text{ cal/g}$ değerlerini nasıl kullanmalısın?',
};

export function getStaticDebriefHint(
  questionText: string,
  userAnswerText: string,
  _correctAnswerText?: string,
  explanationText?: string
): string {
  const qTrim = questionText.trim();
  const exact = STATIC_SOCRATIC_HINTS[qTrim];
  if (exact) return exact;

  if (explanationText && explanationText.trim()) {
    return `"${userAnswerText}" seçeneğini işaretledin ancak burada kilit nokta şu: ${explanationText.trim()} Bu ipucundan yola çıkarak doğru sonuca nasıl ulaşırsın?`;
  }

  return `"${userAnswerText}" cevabını seçerken hangi varsayımdan yola çıktın? "${qTrim}" sorusundaki temel tanımı ve işlem adımlarını baştan kontrol ettiğinde hangi sonuca ulaşıyorsun?`;
}

/**
 * Generates deterministic local 3-question micro-quiz for any curriculum topic/subtopic
 * Used when offline or when zero-cost instant practice is requested.
 */
export function generateLocalMicroQuiz(
  topicId: string,
  subtopicTitle?: string
): MicroQuizItem[] {
  const node = getTopicById(topicId);
  const parent = getParentTopic(topicId);
  const title = subtopicTitle || node?.name || 'Temel Kavramlar';
  const subject = node?.subject || parent?.subject || 'Matematik';
  const level = node?.level || parent?.level || 'TYT';

  return [
    {
      question: `[${level} ${subject}] "${title}" konusunda bir öğrencinin kavramı gerçekten özümsediğini gösteren en güçlü ölçüt hangisidir?`,
      options: [
        'Formülü ezbere yazabilmesi',
        'Kavramın neden-sonuç mantığını farklı bir soru tipine uyarlayabilmesi',
        'Sadece tanımdaki anahtar kelimeleri tekrarlaması',
        'Çözümlü örneklerin sonucunu hatırlaması',
        'Konuyu hiç soru çözmeden geçmesi',
      ],
      correctIndex: 1,
      explanation: `${title} konusunda kalıcı ustalık, kuralın neden çalıştığını anlayıp yeni senaryolara transfer edebilmektir.`,
      socraticHint: `Ezberlemek ile mantığını kavramak arasındaki farkı düşün: Yeni bir soru tipi geldiğinde hangisi seni kurtarır?`,
    },
    {
      question: `"${title}" ile ilgili bir problem çözerken ilk adımda yapılması gereken en doğru strateji nedir?`,
      options: [
        'Verilenleri ve isteneni belirleyip temel ilkeyi/bağıntıyı kurmak',
        'Şıklardan rastgele değer denemek',
        'Birimleri ve işaretleri kontrol etmeden işlem yapmak',
        'Sorunun kökünü okumadan işleme başlamak',
        'Öncülleri atlayıp sadece son cümleye bakmak',
      ],
      correctIndex: 0,
      explanation: `Her ${subject} sorusunda önce verilenler-istenenler analiz edilir ve ${title} konusunun temel ilkesi kurulur.`,
      socraticHint: `Bir problemi çözmeden önce elindeki verileri ve hedefi netleştirmeden doğru bağıntıyı seçebilir misin?`,
    },
    {
      question: `"${title}" çalışırken yapılan bir hatayı kalıcı olarak düzeltmenin en etkili yolu hangisidir?`,
      options: [
        'Soruyu silip hemen başka konuya geçmek',
        'Sadece doğru şıkkın harfini not almak',
        'Hatanın kaynaklandığı kavram yanılgısını tespit edip kendi cümlelerinle (Feynman tekniğiyle) açıklamak',
        'Aynı soruyu ezberlemek',
        'Yanlış yapılan soruları görmezden gelmek',
      ],
      correctIndex: 2,
      explanation: `Yanlış yapılan sorudaki düşünce hatasını bulup Feynman tekniğiyle açıklamak hatanın tekrarlanmasını önler.`,
      socraticHint: `Sadece doğru şıkkı görmek mi, yoksa neden yanlış düşündüğünü keşfetmek mi seni sınavda korur?`,
    },
  ];
}
