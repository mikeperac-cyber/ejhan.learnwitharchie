import { getTopicById } from '../data/curriculum';
import { getTopicContent } from '../data/topicContent';
import { getBankQuestions } from '../data/questionBank';
import type { TopicNode } from '../types';

/**
 * Homework (ödev alıştırması) generator — produces a structured study
 * assignment for any curriculum topic: reading, practice questions,
 * a Feynman explanation task, and a review task. Deterministic and $0.
 */

export interface HomeworkTask {
  id: string;
  icon: string;
  title: string;
  detail: string;
  estimatedMinutes: number;
  action?: 'quiz' | 'content' | 'feynman' | 'review';
}

export interface Homework {
  topicId: string;
  topicName: string;
  subject: string;
  level: string;
  totalMinutes: number;
  tasks: HomeworkTask[];
  practiceQuestions: { question: string; options: string[] }[];
}

const SUBJECT_FOCUS: Record<string, string> = {
  Matematik: 'işlem basamaklarını atlamadan, birim ve işaret kontrolü yaparak çöz',
  Geometri: 'şekli çiz ve verilenleri işaretle; pisagor/benzerlik gibi temel araçları kullan',
  Fizik: 'birimleri SI\'ye çevir, formülü doğru seç, serbest cisim diyagramı çiz',
  Kimya: 'mol-pH-kütle ilişkilerini kur; periyodik tabloyu referans al',
  Biyoloji: 'süreçleri şematik düşün (akış şeması); organel-görev eşleştirmesi yap',
  Edebiyat: 'dönem-yazar-eser üçlüsünü eşleştir; ölçü ve uyak kurallarını uygula',
  Tarih: 'tarihleri kronolojik sırala; olay-sonuç ilişkisini kur',
  'Coğrafya': 'harita üzerinde konumlandır; bölge-ürün-iklim ilişkisini kur',
  Felsefe: 'filozof-fikir eşleştirmesi yap; akıl yürütme öncüllerini dikkatle oku',
  Din: 'beş şart ve iman esaslarını ayrı ezberle; kronolojiyi sıralı öğren',
};

export function generateHomework(topic: TopicNode | undefined, topicId?: string): Homework | null {
  const node = topic ?? (topicId ? getTopicById(topicId) : undefined);
  if (!node) return null;

  const content = getTopicContent(node);
  const bankQuestions = getBankQuestions(node.subject, node.name, 3);
  const focus = SUBJECT_FOCUS[node.subject] ?? 'soruyu dikkatle oku ve adım adım çöz';

  const tasks: HomeworkTask[] = [
    {
      id: 'read',
      icon: '📖',
      title: 'Konu Anlatımını Oku',
      detail: `"${node.name}" konusunun anlatımını dikkatle oku, anahtar kavramları ve formülleri not al.`,
      estimatedMinutes: Math.max(10, Math.round((node.estimatedMinutes ?? 60) * 0.3)),
      action: 'content',
    },
    {
      id: 'practice',
      icon: '✏️',
      title: 'Pratik Soruları Çöz',
      detail: `Aşağıdaki ${bankQuestions.length > 0 ? bankQuestions.length : 5} soruyu ${focus}. Çözemediğin sorularda ipucunu kullan.`,
      estimatedMinutes: Math.max(10, Math.round((node.estimatedMinutes ?? 60) * 0.4)),
      action: 'quiz',
    },
    {
      id: 'feynman',
      icon: '🗣️',
      title: 'Feynman Tekniğiyle Anlat',
      detail: `"${node.name}" konusunu 2 dakika içinde, sanki 12 yaşındaki birine anlatıyormuş gibi kendi cümlenle açıkla. Teknik terimleri basitleştir.`,
      estimatedMinutes: 10,
      action: 'feynman',
    },
    {
      id: 'mistakes',
      icon: '⚠️',
      title: 'Yaygın Hataları Gözden Geçir',
      detail: content && content.commonMistakes.length > 0
        ? content.commonMistakes.map((m) => `• ${m}`).join(' ')
        : 'Çözdüğün sorularda yaptığın hataları listele ve her birinin nedenini yaz.',
      estimatedMinutes: 10,
      action: 'review',
    },
  ];

  const totalMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return {
    topicId: node.id,
    topicName: node.name,
    subject: node.subject,
    level: node.level,
    totalMinutes,
    tasks,
    practiceQuestions: bankQuestions.map((q) => ({
      question: q.question,
      options: q.options,
    })),
  };
}
