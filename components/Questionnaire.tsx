import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from '../hooks/useTranslations';
import VoiceInputButton from './VoiceInputButton';
import { useLanguage } from '../hooks/useLanguage';

interface QuestionnaireProps {
  questions: string[];
  onSubmit: (answers: string) => void;
  /** Analiz edilen site; varsa cevaplar bu siteden otomatik doldurulur. */
  siteUrl?: string;
  /** Sorulara siteden cevap üretir (soru sırasıyla). */
  onAutoFill?: () => Promise<string[]>;
}

type DoldurmaDurumu = 'bos' | 'yukleniyor' | 'tamam' | 'hata';

const METIN: Record<string, Record<string, string>> = {
  tr: {
    yukleniyor: 'Cevaplar web sitesinden otomatik dolduruluyor…',
    tamam: 'Cevaplar web sitesinden dolduruldu. Lütfen kontrol edip gerekirse düzeltin.',
    hata: 'Web sitesi okunamadı; cevapları elle yazabilirsiniz.',
    dugme: 'Web sitesinden doldur',
    yeniden: 'Siteden yeniden doldur',
    otomatik: 'otomatik',
  },
  en: {
    yukleniyor: 'Filling answers automatically from the website…',
    tamam: 'Answers were filled from the website. Please review and edit if needed.',
    hata: 'The website could not be read; you can type the answers yourself.',
    dugme: 'Fill from website',
    yeniden: 'Refill from website',
    otomatik: 'auto',
  },
  de: {
    yukleniyor: 'Antworten werden automatisch von der Website ausgefüllt…',
    tamam: 'Antworten wurden von der Website ausgefüllt. Bitte prüfen und ggf. anpassen.',
    hata: 'Die Website konnte nicht gelesen werden; Sie können die Antworten selbst eingeben.',
    dugme: 'Von der Website ausfüllen',
    yeniden: 'Erneut von der Website ausfüllen',
    otomatik: 'automatisch',
  },
  ru: {
    yukleniyor: 'Ответы автоматически заполняются с сайта…',
    tamam: 'Ответы заполнены с сайта. Проверьте и при необходимости исправьте.',
    hata: 'Не удалось прочитать сайт; вы можете ввести ответы вручную.',
    dugme: 'Заполнить с сайта',
    yeniden: 'Заполнить с сайта заново',
    otomatik: 'авто',
  },
};

const Questionnaire: React.FC<QuestionnaireProps> = ({ questions, onSubmit, siteUrl, onAutoFill }) => {
  const { t } = useTranslations();
  const { locale } = useLanguage();
  const m = METIN[String(locale).slice(0, 2)] || METIN.en;
  const [answers, setAnswers] = useState<string[]>(() => Array(questions.length).fill(''));
  // Kullanıcının elle değiştirdiği cevaplar otomatik doldurmada ezilmez.
  const [elleDegisen, setElleDegisen] = useState<Set<number>>(() => new Set());
  const [otomatikDolan, setOtomatikDolan] = useState<Set<number>>(() => new Set());
  const [durum, setDurum] = useState<DoldurmaDurumu>('bos');
  const ilkCalisma = useRef(false);
  // Cevap gelene kadar kullanıcı yazmaya devam edebilir; en güncel hâli ref'ten okunur.
  const cevaplarRef = useRef(answers);
  cevaplarRef.current = answers;
  const elleRef = useRef(elleDegisen);
  elleRef.current = elleDegisen;

  const otomatikDoldur = useCallback(async () => {
    if (!onAutoFill) return;
    setDurum('yukleniyor');
    try {
      const gelen = await onAutoFill();
      const dolan = new Set<number>();
      const sonraki = cevaplarRef.current.map((a, i) => {
        const yeni = (gelen[i] || '').trim();
        if (!yeni || elleRef.current.has(i)) return a;
        dolan.add(i);
        return yeni;
      });
      setAnswers(sonraki);
      setOtomatikDolan(dolan);
      setDurum(gelen.some(g => (g || '').trim()) ? 'tamam' : 'hata');
    } catch (e) {
      console.error('Otomatik doldurma başarısız:', e);
      setDurum('hata');
    }
  }, [onAutoFill]);

  useEffect(() => {
    if (ilkCalisma.current || !siteUrl || !onAutoFill) return;
    ilkCalisma.current = true;
    void otomatikDoldur();
  }, [siteUrl, onAutoFill, otomatikDoldur]);

  const handleAnswerChange = (index: number, value: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
    setElleDegisen(prev => new Set(prev).add(index));
  };

  const handleTranscript = (index: number, transcript: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = newAnswers[index] ? `${newAnswers[index]} ${transcript}` : transcript;
    setAnswers(newAnswers);
    setElleDegisen(prev => new Set(prev).add(index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Her cevap sorusuyla birlikte gider; raporlar hangi cevabın neye ait olduğunu bilir.
    const combinedAnswers = questions
      .map((q, i) => {
        const a = (answers[i] || '').trim();
        return a ? `Q: ${q}\nA: ${a}` : '';
      })
      .filter(Boolean)
      .join('\n\n');
    if (combinedAnswers) {
      onSubmit(combinedAnswers);
    }
  };

  const isSubmitDisabled = durum === 'yukleniyor' || !answers.some(a => a.trim() !== '');

  return (
    <div className="flex flex-col max-w-2xl mx-auto">
        <h2 className="text-2xl font-semibold text-stone-900 dark:text-gray-200 mb-4">{t('clarifyingQuestionsTitle')}</h2>
        <p className="text-stone-600 dark:text-gray-400 mb-4">
            {t('clarifyingQuestionsDescription')}
        </p>

        {onAutoFill && siteUrl && (
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-orange-500/40 bg-orange-500/5 p-3" role="status" aria-live="polite">
                <p className="flex-1 text-sm text-stone-700 dark:text-gray-300">
                    {durum === 'yukleniyor' && <span className="inline-block mr-2 h-3 w-3 animate-spin rounded-full border-2 border-orange-500 border-t-transparent align-middle" aria-hidden="true" />}
                    {durum === 'yukleniyor' ? m.yukleniyor : durum === 'tamam' ? m.tamam : durum === 'hata' ? m.hata : siteUrl}
                </p>
                <button
                    type="button"
                    onClick={() => void otomatikDoldur()}
                    disabled={durum === 'yukleniyor'}
                    className="shrink-0 rounded-lg border border-orange-500 px-4 py-2 text-sm font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {durum === 'bos' ? m.dugme : m.yeniden}
                </button>
            </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
            {questions.map((q, index) => (
                <div key={index}>
                    <label htmlFor={`question-${index}`} className="block text-md font-medium text-stone-700 dark:text-gray-300 mb-2 pl-4 border-l-2 border-orange-500 italic">
                        "{q}"
                        {otomatikDolan.has(index) && !elleDegisen.has(index) && (
                            <span className="ml-2 not-italic text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">{m.otomatik}</span>
                        )}
                    </label>
                    <div className="relative mt-2">
                        <textarea
                            id={`question-${index}`}
                            className="w-full h-28 p-3 pr-14 bg-white dark:bg-gray-900/50 border border-stone-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none transition-shadow text-stone-900 dark:text-gray-100 resize-y"
                            placeholder={t('answersTextareaPlaceholder')}
                            value={answers[index]}
                            onChange={(e) => handleAnswerChange(index, e.target.value)}
                        />
                        <VoiceInputButton
                            onTranscript={(t) => handleTranscript(index, t)}
                            language={locale}
                            className="absolute top-2 right-2"
                        />
                    </div>
                </div>
            ))}
            <div className="pt-4 text-right">
                <button
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
                    type="submit"
                    disabled={isSubmitDisabled}
                >
                    {t('generateReportButton')}
                </button>
            </div>
        </form>
    </div>
  );
};

export default Questionnaire;
