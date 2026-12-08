/**
 * محرك تحويل الدروس في منصة "فهمني"
 * يدعم وضعين:
 * 1) الوضع المحلي الذكي (يعمل فوراً بدون إنترنت أو مفاتيح عبر تحليل النص تربوياً).
 * 2) وضع Gemini AI الحقيقي (اختياري عند إدخال مفتاح Google AI Studio).
 */
window.FahhemniEngine = (function () {
  const STORAGE_KEY = "fahhemni_gemini_key";

  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY) || "";
  }

  function setApiKey(key) {
    if (key && key.trim()) {
      localStorage.setItem(STORAGE_KEY, key.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  /**
   * يستخرج جُملاً ومفاهيم أساسية من أي نص حر لإنتاج تجربة تفاعلية متماسكة.
   */
  function analyzeCustomLesson(title, stage, rawText) {
    const cleanTitle = (title || "").trim() || "درس تفاعلي مخصص";
    const cleaned = (rawText || "")
      .replace(/\r/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const rawSentences = cleaned
      .split(/[.!؟\n؛]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 14);

    const chunks = rawSentences.length
      ? rawSentences.slice(0, 4)
      : [
          `يركز درس "${cleanTitle}" على فهم الفكرة الأساسية وربطها بالتطبيق العملي.`,
          "تقسيم المفهوم إلى خطوات صغيرة يساعد العقل على الاستيعاب دون إرهاق.",
          "الربط بين السبب والنتيجة يحوّل المعلومة النظرية إلى مهارة دائمة."
        ];

    const stopWords = new Set([
      "الذي",
      "التي",
      "حيث",
      "عندما",
      "تبدأ",
      "يبدأ",
      "يحدث",
      "تحدث",
      "يأتي",
      "تأتي",
      "يمكن",
      "خلال",
      "بسبب",
      "لذلك",
      "أيضاً",
      "ايضا",
      "عملية",
      "عبارة"
    ]);

    const cards = chunks.map((sentence, idx) => {
      const words = sentence
        .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3 && !stopWords.has(w));
      const keyword = words[0] || cleanTitle;
      const stepNum = idx + 1;

      return {
        id: `custom-c-${stepNum}`,
        title: `${stepNum}. محور: ${keyword}`,
        variants: {
          visual: `تخيّل هذا المفهوم كصورة أو مخطط مترابط يوضح الفكرة: ${sentence}`,
          auditory: `تخيّل أن معلماً يحكي لك هذه الفكرة ببساطة (${stage}): ${sentence}`,
          read: `الخلاصة المنظمة: ${sentence}`,
          kinesthetic: `تطبيق عملي سريع: طبّق مفهوم "${keyword}" في مثال من حياتك اليومية واشرحه بجملة واحدة من عندك.`
        },
        analogy: `فكرة للتثبيت: اربط "${keyword}" بمثال مألوف من واقعك لتتذكره بسرعة.`
      };
    });

    const nodes = chunks.map((sentence, idx) => {
      const shortWords = sentence.split(/\s+/).slice(0, 3).join(" ");
      return {
        id: `custom-n-${idx + 1}`,
        label: shortWords || `محور ${idx + 1}`,
        subtitle: `عنصر أساسي #${idx + 1}`,
        detail: sentence
      };
    });

    const firstFocus = chunks[0];
    const secondFocus = chunks[1] || chunks[0];

    return {
      title: cleanTitle,
      stage: stage || "عام",
      bloomLevel: "الفهم والتطبيق (Bloom)",
      summary: `تم تحليل نص "${cleanTitle}" وتقسيمه إلى ${cards.length} بطاقات مصغّرة وخريطة مفاهيم ونشاط تطبيقي مناسب لمرحلة (${stage}).`,
      cards,
      mindmap: {
        center: cleanTitle,
        nodes
      },
      scenario: {
        badge: "تطبيق عملي على الدرس",
        prompt: `أثناء تطبيق درس "${cleanTitle}"، ما أفضل طريقة للتأكد من فهمك الحقيقي للنقطة الأساسية: "${firstFocus}"؟`,
        choices: [
          {
            text: "حفظ الجملة حرفياً دون محاولة ربطها بأمثلة أو مواقف عملية.",
            correct: false,
            feedback:
              "الحفظ الآلي يُنسى سريعاً؛ الأفضل بناء رابط بصري أو تطبيقي مع الفكرة."
          },
          {
            text: "تلخيص الفكرة بكلماتك الخاصة وتجربة تطبيقها في مثال أو سؤال عملي.",
            correct: true,
            feedback:
              "رائع! إعادة الصياغة والتطبيق الفعلي هما أعلى مستويات الفهم العميق."
          }
        ]
      },
      quiz: [
        {
          question: `أي من العبارات التالية يعبر بدقة عن إحدى الحقائق الواردة في درس "${cleanTitle}"؟`,
          options: [
            firstFocus,
            "هذا الدرس لا يرتبط بأي مفاهيم علمية أو تطبيقية.",
            "يفضل تجاهل المبادئ الأساسية عند دراسة هذا الموضوع."
          ],
          answerIndex: 0,
          explanation: `بالفعل، وردت هذه الفكرة الأساسية في نص الدرس: "${firstFocus}".`
        },
        {
          question: `ما الخطوة التالية المناسبة بعد فهم "${secondFocus.slice(0, 55)}..."؟`,
          options: [
            "ربط المفهوم بالخريطة الذهنية وحل تطبيق عملي عليه",
            "إغلاق الدرس دون مراجعة",
            "الاعتماد على التخمين العشوائي"
          ],
          answerIndex: 0,
          explanation: "دمج الخريطة الذهنية مع التدريب التطبيقي يرفع معدل التذكر بنسبة كبيرة."
        }
      ],
      addie: {
        analysis: `تحليل محتوى "${cleanTitle}" لمستوى (${stage}) واستخلاص ${cards.length} مفاهيم محورية.`,
        design: "تحويل النص السردي إلى وحدات Micro-learning متعددة الوسائط (VARK).",
        development: "إنشاء خريطة مفاهيم تفاعلية، سيناريو قرار، واختبار تقويمي فوري.",
        implementation: "عرض تفاعلي عبر المتصفح مع تتبع التقدم والقراءة الصوتية.",
        evaluation: "قياس الفهم عبر اختبار بتغذية راجعة فورية ونقاط خبرة (XP)."
      }
    };
  }

  /**
   * استدعاء Gemini API لتوليد التجربة التفاعلية بصيغة JSON عند وجود مفتاح.
   */
  async function generateWithGemini(title, stage, vark, rawText, apiKey) {
    const promptText = `
أنت خبير تصميم تعليمي في قسم تكنولوجيا التعليم.
حوّل الدرس التالي إلى تجربة تعليمية تفاعلية باللغة العربية بصيغة JSON فقط (بدون أي نص خارج JSON).
عنوان الدرس: ${title}
المرحلة: ${stage}
النمط المفضل: ${vark}
النص: ${rawText}

أعد كائن JSON بهذه البنية الدقيقة:
{
  "title": "عنوان الدرس",
  "stage": "${stage}",
  "bloomLevel": "مستوى بلوم المستهدف",
  "summary": "ملخص مشوق في جملتين",
  "cards": [
    {
      "id": "c1",
      "title": "عنوان البطاقة",
      "variants": {
        "visual": "شرح بصري بتشبيه",
        "auditory": "شرح قصصي/سمعي",
        "read": "شرح منظم ودقيق",
        "kinesthetic": "نشاط تطبيقي فوري"
      },
      "analogy": "تشبيه ذكي قصير"
    }
  ],
  "mindmap": {
    "center": "الفكرة المركزية",
    "nodes": [
      { "id": "n1", "label": "اسم الفرع", "subtitle": "وصف قصير", "detail": "شرح مختصر" }
    ]
  },
  "scenario": {
    "badge": "موقف تفاعلي",
    "prompt": "سؤال موقف حياتي أو معملي",
    "choices": [
      { "text": "خيار 1", "correct": true, "feedback": "تغذية راجعة" },
      { "text": "خيار 2", "correct": false, "feedback": "تغذية راجعة" }
    ]
  },
  "quiz": [
    {
      "question": "نص السؤال",
      "options": ["خيار أ", "خيار ب", "خيار ج"],
      "answerIndex": 0,
      "explanation": "تفسير الإجابة"
    }
  ],
  "addie": {
    "analysis": "التحليل",
    "design": "التصميم",
    "development": "التطوير",
    "implementation": "التنفيذ",
    "evaluation": "التقويم"
  }
}
`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      throw new Error("استجابة فارغة من Gemini");
    }

    return JSON.parse(rawJson);
  }

  /**
   * يضمن توفر الأنماط الأربعة (VARK) وبطاقات الاستذكار لكل تجربة.
   */
  function normalizeExperience(exp) {
    if (!exp || !Array.isArray(exp.cards)) return exp;
    exp.cards = exp.cards.map((card, i) => {
      const v = card.variants || {};
      const base = v.read || v.visual || v.auditory || v.kinesthetic || card.summary || card.title || "";
      return {
        ...card,
        id: card.id || `card-${i + 1}`,
        variants: {
          visual: v.visual || `تصوّر بصرياً: ${base}`,
          auditory: v.auditory || `بالأسلوب القصصي: ${base}`,
          read: v.read || base,
          kinesthetic: v.kinesthetic || `نشاط تطبيقي: جرّب ربط "${card.title}" بمثال عملي.`
        }
      };
    });

    if (!Array.isArray(exp.flashcards) || !exp.flashcards.length) {
      exp.flashcards = exp.cards.map((card, i) => ({
        id: `fc-${i + 1}`,
        question: `ما المقصود بـ "${card.title.replace(/^\d+\.\s*/, "")}"؟`,
        answer: card.variants.read || card.variants.visual,
        hook: card.analogy || `اربط "${card.title}" بمثال عملي من واقعك.`
      }));
    }

    return exp;
  }

  /**
   * المرشد الذكي العائم: يجيب عن أسئلة المتعلم اعتماداً على الدرس الحالي (محلياً أو عبر Gemini).
   */
  async function askTutor(question, experience, currentVark) {
    const q = (question || "").trim();
    if (!q) return "اكتب سؤالك عن الدرس الحالي وسأساعدك فوراً.";

    const title = experience?.title || "الدرس الحالي";
    const cards = experience?.cards || [];
    const summary = experience?.summary || "";

    const apiKey = getApiKey();
    if (apiKey) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`;
        const context = cards
          .map((c) => `- ${c.title}: ${c.variants?.read || ""} (${c.analogy || ""})`)
          .join("\n");
        const prompt = `أنت مرشد تعليمي ذكي ومشجع في منصة "فهمني". أجب بالعربية بأسلوب بسيط وواضح في 2-4 جمل.\nالدرس: ${title}\nالملخص: ${summary}\nالنقاط:\n${context}\nسؤال الطالب: ${q}`;

        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        if (resp.ok) {
          const data = await resp.json();
          const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (answer) return answer.trim();
        }
      } catch (err) {
        console.warn("تعذر استدعاء Gemini للمرشد، سيتم استخدام الرد المحلي:", err);
      }
    }

    if (q.includes("مثال")) {
      const sample = cards[0]?.analogy || cards[0]?.variants?.visual || summary;
      return `إليك مثالاً يقرب الفكرة في "${title}": ${sample}`;
    }
    if (q.includes("مهم") || q.includes("فايد") || q.includes("لماذا")) {
      return `تكمن أهمية "${title}" في أنه يساعدك على فهم الصورة الكاملة بدلاً من الحفظ: ${summary}`;
    }
    if (q.includes("بسّط") || q.includes("بسط") || q.includes("صعب")) {
      const simple = cards[0]?.variants?.auditory || cards[0]?.variants?.visual || summary;
      return `بكل بساطة: ${simple}`;
    }

    const matched = cards.find((c) => {
      const words = q.split(/\s+/).filter((w) => w.length > 2);
      const hay = `${c.title} ${c.variants?.read || ""} ${c.analogy || ""}`;
      return words.some((w) => hay.includes(w));
    });

    if (matched) {
      const variant = matched.variants?.[currentVark] || matched.variants?.read || "";
      return `بخصوص "${matched.title}": ${variant} — (${matched.analogy || ""})`;
    }

    const fallback = cards[0]?.variants?.[currentVark] || summary;
    return `في درس "${title}"، تذكّر الفكرة المحورية التالية: ${fallback}`;
  }

  /**
   * الدالة الرئيسية لتحويل الدرس.
   */
  async function transformLesson({ title, stage, vark, rawText, presetId }) {
    if (presetId) {
      const preset = (window.FAHHEMNI_PRESETS || []).find((p) => p.id === presetId);
      if (preset && preset.rawText.trim() === rawText.trim()) {
        return {
          experience: normalizeExperience(JSON.parse(JSON.stringify(preset.experience))),
          source: "preset"
        };
      }
    }

    const apiKey = getApiKey();
    if (apiKey) {
      try {
        const aiExp = await generateWithGemini(title, stage, vark, rawText, apiKey);
        return { experience: normalizeExperience(aiExp), source: "gemini" };
      } catch (err) {
        console.warn("تعذر الاتصال بـ Gemini، سيتم استخدام المحلل المحلي:", err);
      }
    }

    return {
      experience: normalizeExperience(analyzeCustomLesson(title, stage, rawText)),
      source: "local"
    };
  }

  return {
    getApiKey,
    setApiKey,
    transformLesson,
    askTutor
  };
})();
