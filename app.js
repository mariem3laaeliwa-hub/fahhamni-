/**
 * وحدة التحكم الرئيسية لواجهة منصة "فهمني"
 */
(function () {
  const VARK_LABELS = {
    visual: "بصري (Visual)",
    auditory: "سمعي/قصصي (Auditory)",
    read: "قرائي/منطقي (Read/Write)",
    kinesthetic: "تطبيقي/حركي (Kinesthetic)"
  };

  const VARK_CARD_BADGES = {
    visual: { icon: "eye", label: "شرح بصري" },
    auditory: { icon: "headphones", label: "أسلوب سمعي وقصصي" },
    read: { icon: "book-open", label: "ملخص قرائي منظم" },
    kinesthetic: { icon: "wrench", label: "نشاط تطبيقي" }
  };

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const state = {
    selectedPresetId: null,
    currentVark: "visual",
    triedVarks: new Set(["visual"]),
    experience: null,
    completedSteps: { cards: false, mindmap: false, scenario: false, flashcards: false, quiz: false },
    understoodCards: new Set(),
    masteredFlashcards: new Set(),
    xp: Number(localStorage.getItem("fahhemni_xp") || 0),
    completedLessons: Number(localStorage.getItem("fahhemni_completed_lessons") || 0),
    lastAccuracy: localStorage.getItem("fahhemni_last_accuracy") || "—",
    learnerName: localStorage.getItem("fahhemni_learner_name") || "",
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false,
    feedbackRating: 5,
    feedbackTags: new Set(["الشرح مبسط وواضح"]),
    savedFeedbacks: JSON.parse(localStorage.getItem("fahhemni_feedbacks") || "[]")
  };

  const els = {
    navPills: document.querySelectorAll(".nav-pill"),
    views: document.querySelectorAll(".view"),
    goHomeBtn: document.getElementById("goHomeBtn"),
    xpCount: document.getElementById("xpCount"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    aiSettingsBtn: document.getElementById("aiSettingsBtn"),
    aiModeLabel: document.getElementById("aiModeLabel"),
    aiModal: document.getElementById("aiModal"),
    closeAiModal: document.getElementById("closeAiModal"),
    geminiKeyInput: document.getElementById("geminiKeyInput"),
    saveAiKeyBtn: document.getElementById("saveAiKeyBtn"),
    clearAiKeyBtn: document.getElementById("clearAiKeyBtn"),
    lessonTitle: document.getElementById("lessonTitle"),
    stageSelect: document.getElementById("stageSelect"),
    varkSelect: document.getElementById("varkSelect"),
    lessonBody: document.getElementById("lessonBody"),
    lessonFileInput: document.getElementById("lessonFileInput"),
    transformBtn: document.getElementById("transformBtn"),
    clearBtn: document.getElementById("clearBtn"),
    presetsList: document.getElementById("presetsList"),
    loadingOverlay: document.getElementById("loadingOverlay"),
    expStageTag: document.getElementById("expStageTag"),
    expVarkTag: document.getElementById("expVarkTag"),
    expBloomTag: document.getElementById("expBloomTag"),
    expTitle: document.getElementById("expTitle"),
    expSummary: document.getElementById("expSummary"),
    progressPercent: document.getElementById("progressPercent"),
    progressFill: document.getElementById("progressFill"),
    progressChecklist: document.getElementById("progressChecklist"),
    expTabs: document.querySelectorAll(".exp-tab"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    liveVarkSwitcher: document.getElementById("liveVarkSwitcher"),
    speakLessonBtn: document.getElementById("speakLessonBtn"),
    cardsContainer: document.getElementById("cardsContainer"),
    flashcardsGrid: document.getElementById("flashcardsGrid"),
    flashcardProgressBadge: document.getElementById("flashcardProgressBadge"),
    mindmapCanvas: document.getElementById("mindmapCanvas"),
    mindmapInspector: document.getElementById("mindmapInspector"),
    scenarioContainer: document.getElementById("scenarioContainer"),
    quizContainer: document.getElementById("quizContainer"),
    statXp: document.getElementById("statXp"),
    statCompleted: document.getElementById("statCompleted"),
    statAccuracy: document.getElementById("statAccuracy"),
    statVark: document.getElementById("statVark"),
    badgesGrid: document.getElementById("badgesGrid"),
    addieGrid: document.getElementById("addieGrid"),
    printAddieBtn: document.getElementById("printAddieBtn"),
    learnerNameInput: document.getElementById("learnerNameInput"),
    certLearnerName: document.getElementById("certLearnerName"),
    certLessonTitle: document.getElementById("certLessonTitle"),
    certVark: document.getElementById("certVark"),
    certXp: document.getElementById("certXp"),
    tutorFab: document.getElementById("tutorFab"),
    tutorDrawer: document.getElementById("tutorDrawer"),
    closeTutorBtn: document.getElementById("closeTutorBtn"),
    tutorLessonHint: document.getElementById("tutorLessonHint"),
    tutorChips: document.getElementById("tutorChips"),
    tutorMessages: document.getElementById("tutorMessages"),
    tutorForm: document.getElementById("tutorForm"),
    tutorInput: document.getElementById("tutorInput"),
    confettiLayer: document.getElementById("confettiLayer"),
    diagnosticFeedbackBox: document.getElementById("diagnosticFeedbackBox"),
    platformRatingRow: document.getElementById("platformRatingRow"),
    ratingValueText: document.getElementById("ratingValueText"),
    feedbackTagsRow: document.getElementById("feedbackTagsRow"),
    userFeedbackNote: document.getElementById("userFeedbackNote"),
    saveFeedbackBtn: document.getElementById("saveFeedbackBtn"),
    savedFeedbackList: document.getElementById("savedFeedbackList")
  };

  function init() {
    renderPresets();
    syncXpUI();
    syncAiBadge();
    applySavedTheme();
    bindEvents();
    // تحميل أول درس جاهز كمعاينة افتراضية في الخلفية لكي تعمل كل التبويبات إذا انتقل المستخدم لها
    if (els.learnerNameInput) {
      els.learnerNameInput.value = state.learnerName;
    }
    loadPreset(window.FAHHEMNI_PRESETS[0], false);
    resetTutorWelcome();
    refreshIcons();
  }

  function bindEvents() {
    els.navPills.forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    els.goHomeBtn.addEventListener("click", () => switchView("studio"));

    els.themeToggleBtn.addEventListener("click", toggleTheme);

    els.aiSettingsBtn.addEventListener("click", () => {
      els.geminiKeyInput.value = window.FahhemniEngine.getApiKey();
      els.aiModal.classList.remove("hidden");
    });

    els.closeAiModal.addEventListener("click", () => els.aiModal.classList.add("hidden"));

    els.aiModal.addEventListener("click", (e) => {
      if (e.target === els.aiModal) els.aiModal.classList.add("hidden");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        els.aiModal.classList.add("hidden");
        if (els.tutorDrawer) els.tutorDrawer.classList.add("hidden");
      }
    });

    els.saveAiKeyBtn.addEventListener("click", () => {
      window.FahhemniEngine.setApiKey(els.geminiKeyInput.value);
      syncAiBadge();
      els.aiModal.classList.add("hidden");
    });

    els.clearAiKeyBtn.addEventListener("click", () => {
      window.FahhemniEngine.setApiKey("");
      els.geminiKeyInput.value = "";
      syncAiBadge();
      els.aiModal.classList.add("hidden");
    });

    els.clearBtn.addEventListener("click", () => {
      state.selectedPresetId = null;
      els.lessonTitle.value = "";
      els.lessonBody.value = "";
    });

    els.transformBtn.addEventListener("click", handleTransform);

    els.expTabs.forEach((tab) => {
      tab.addEventListener("click", () => switchExpTab(tab.dataset.tab));
    });

    els.liveVarkSwitcher.querySelectorAll(".vark-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextVark = btn.dataset.vark;
        if (!nextVark) return;
        state.currentVark = nextVark;
        state.triedVarks.add(nextVark);
        els.varkSelect.value = nextVark;
        renderExperienceHeader();
        renderCards();
        renderAnalytics();
        renderBadges();
      });
    });

    els.speakLessonBtn.addEventListener("click", speakCurrentLesson);

    if (els.lessonFileInput) {
      els.lessonFileInput.addEventListener("change", handleFileUpload);
    }

    if (els.printAddieBtn) {
      els.printAddieBtn.addEventListener("click", () => window.print());
    }

    if (els.learnerNameInput) {
      els.learnerNameInput.addEventListener("input", () => {
        state.learnerName = els.learnerNameInput.value.trim();
        localStorage.setItem("fahhemni_learner_name", state.learnerName);
        renderCertificate();
      });
    }

    if (els.tutorFab) {
      els.tutorFab.addEventListener("click", () => {
        els.tutorDrawer.classList.toggle("hidden");
        refreshIcons();
      });
    }

    if (els.closeTutorBtn) {
      els.closeTutorBtn.addEventListener("click", () => els.tutorDrawer.classList.add("hidden"));
    }

    if (els.tutorChips) {
      els.tutorChips.querySelectorAll(".tutor-chip").forEach((chip) => {
        chip.addEventListener("click", () => sendTutorQuestion(chip.dataset.prompt));
      });
    }

    if (els.tutorForm) {
      els.tutorForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = els.tutorInput.value.trim();
        if (!text) return;
        els.tutorInput.value = "";
        sendTutorQuestion(text);
      });
    }

    bindFeedbackHubEvents();
  }

  function switchView(viewName) {
    els.navPills.forEach((p) => p.classList.toggle("active", p.dataset.view === viewName));
    els.views.forEach((v) => v.classList.toggle("active", v.id === `view-${viewName}`));
    if (viewName === "addie") {
      renderAddieView();
    }
  }

  function switchExpTab(tabName) {
    els.expTabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabName));
    els.tabPanels.forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  }

  function toggleTheme() {
    const isDark = document.body.classList.toggle("dark");
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("fahhemni_theme", isDark ? "dark" : "light");
    els.themeToggleBtn.innerHTML = `<i data-lucide="${isDark ? "sun" : "moon"}" class="icon-sm"></i>`;
    refreshIcons();
  }

  function applySavedTheme() {
    const saved = localStorage.getItem("fahhemni_theme");
    if (saved === "dark") {
      document.body.classList.add("dark");
      document.documentElement.classList.add("dark");
      els.themeToggleBtn.innerHTML = '<i data-lucide="sun" class="icon-sm"></i>';
    }
  }

  function syncAiBadge() {
    const hasKey = Boolean(window.FahhemniEngine.getApiKey());
    els.aiModeLabel.textContent = hasKey ? "Gemini AI مفعّل" : "الوضع التفاعلي";
  }

  function addXp(amount) {
    state.xp += amount;
    localStorage.setItem("fahhemni_xp", String(state.xp));
    syncXpUI();
    renderBadges();
    renderCertificate();
    const badge = els.xpCount.closest(".xp-badge");
    if (badge) {
      badge.classList.remove("xp-pop");
      void badge.offsetWidth;
      badge.classList.add("xp-pop");
    }
  }

  function syncXpUI() {
    els.xpCount.textContent = String(state.xp);
    els.statXp.textContent = `${state.xp} XP`;
  }

  function renderPresets() {
    const list = window.FAHHEMNI_PRESETS || [];
    els.presetsList.innerHTML = list
      .map(
        (p) => `
      <button class="preset-item" data-id="${p.id}" type="button">
        <div class="preset-top">
          <span class="preset-title">${p.title}</span>
          <span class="preset-badge">${p.badge}</span>
        </div>
        <p class="preset-desc">${p.shortDesc}</p>
      </button>
    `
      )
      .join("");

    els.presetsList.querySelectorAll(".preset-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = list.find((item) => item.id === btn.dataset.id);
        if (preset) loadPreset(preset, true);
      });
    });
  }

  function loadPreset(preset, autoScroll = true) {
    state.selectedPresetId = preset.id;
    els.lessonTitle.value = preset.title;
    els.stageSelect.value = preset.stage;
    els.lessonBody.value = preset.rawText;
    setExperience(JSON.parse(JSON.stringify(preset.experience)));
    if (autoScroll) {
      els.transformBtn.focus();
    }
  }

  async function handleTransform() {
    const title = els.lessonTitle.value.trim();
    const body = els.lessonBody.value.trim();
    const stage = els.stageSelect.value;
    state.currentVark = els.varkSelect.value;

    if (!title && !body) {
      alert("من فضلك أدخلي عنوان الدرس أو نصه، أو اختاري درساً جاهزاً لتجربته.");
      return;
    }

    els.loadingOverlay.classList.remove("hidden");
    try {
      // تأخير بصري خفيف لإظهار مرحلة التحليل
      await new Promise((r) => setTimeout(r, 450));
      const result = await window.FahhemniEngine.transformLesson({
        title: title || "درس تفاعلي",
        stage,
        vark: state.currentVark,
        rawText: body || title,
        presetId: state.selectedPresetId
      });

      setExperience(result.experience);
      addXp(15);
      switchView("experience");
      switchExpTab("cards");
    } finally {
      els.loadingOverlay.classList.add("hidden");
    }
  }

  function setExperience(exp) {
    if (exp && (!Array.isArray(exp.flashcards) || !exp.flashcards.length) && Array.isArray(exp.cards)) {
      exp.flashcards = exp.cards.map((card, i) => ({
        id: `fc-${i + 1}`,
        question: `ما المقصود بـ "${String(card.title || "").replace(/^\d+\.\s*/, "")}"؟`,
        answer: (card.variants && (card.variants.read || card.variants.visual)) || "",
        hook: card.analogy || ""
      }));
    }

    state.experience = exp;
    state.completedSteps = {
      cards: false,
      mindmap: false,
      scenario: false,
      flashcards: false,
      quiz: false
    };
    state.understoodCards = new Set();
    state.masteredFlashcards = new Set();
    state.quizIndex = 0;
    state.quizScore = 0;
    state.quizAnswered = false;

    renderExperienceHeader();
    renderCards();
    renderMindmap();
    renderScenario();
    renderFlashcards();
    renderQuiz();
    updateProgress();
    renderAddieView();
    resetTutorWelcome();
  }

  function renderExperienceHeader() {
    if (!state.experience) return;
    els.expStageTag.textContent = `المرحلة: ${state.experience.stage}`;
    els.expVarkTag.textContent = `النمط: ${VARK_LABELS[state.currentVark]}`;
    els.expBloomTag.textContent = state.experience.bloomLevel || "الفهم والتطبيق";
    els.expTitle.textContent = state.experience.title;
    els.expSummary.textContent = state.experience.summary;

    els.liveVarkSwitcher.querySelectorAll(".vark-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.vark === state.currentVark);
    });
  }

  function buildVarkExtraHtml(card, variantText) {
    if (state.currentVark === "visual") {
      return `
        <div class="vark-extra-box">
          <div class="vark-flow">
            <span class="vark-flow-node">${escapeHtml(card.title)}</span>
            <i data-lucide="arrow-left" class="icon-sm"></i>
            <span class="vark-flow-node">تصور بصري</span>
            <i data-lucide="arrow-left" class="icon-sm"></i>
            <span class="vark-flow-node">تثبيت الفهم</span>
          </div>
        </div>
      `;
    }
    if (state.currentVark === "auditory") {
      return `
        <div class="vark-extra-box">
          <button class="card-speak-btn" data-speak-card="${escapeHtml(card.id)}" type="button">
            <i data-lucide="volume-2" class="icon-sm"></i>
            <span>استمع لقصة هذه البطاقة</span>
          </button>
        </div>
      `;
    }
    if (state.currentVark === "read") {
      return `
        <div class="vark-extra-box">
          <ul class="vark-read-list">
            <li><strong>النقطة الرئيسية:</strong> ${escapeHtml(card.title)}</li>
            <li><strong>القاعدة:</strong> ${escapeHtml(variantText)}</li>
          </ul>
        </div>
      `;
    }
    return `
      <div class="vark-extra-box">
        <strong>تحدّي التنفيذ السريع:</strong> طبّق هذه الفكرة عملياً ثم اضغط "فهمت هذه النقطة" لكسب +10 XP.
      </div>
    `;
  }

  function renderCards() {
    if (!state.experience) return;
    const cards = state.experience.cards || [];
    const styleBadge = VARK_CARD_BADGES[state.currentVark] || {
      icon: "sparkles",
      label: VARK_LABELS[state.currentVark]
    };

    els.cardsContainer.innerHTML = cards
      .map((card, i) => {
        const variantText =
          (card.variants && card.variants[state.currentVark]) ||
          (card.variants && card.variants.read) ||
          "";
        const isDone = state.understoodCards.has(card.id);
        const extraHtml = buildVarkExtraHtml(card, variantText);

        return `
        <article class="micro-card vark-${escapeHtml(state.currentVark)}" style="animation-delay: ${i * 60}ms">
          <div>
            <div class="micro-top-row">
              <span class="micro-num">بطاقة ${i + 1} من ${cards.length}</span>
              <span class="vark-style-pill">
                <i data-lucide="${escapeHtml(styleBadge.icon)}" class="icon-sm"></i>
                <span>${escapeHtml(styleBadge.label)}</span>
              </span>
            </div>
            <h3>${escapeHtml(card.title)}</h3>
            <p>${escapeHtml(variantText)}</p>
            ${extraHtml}
          </div>
          <div class="micro-analogy">${escapeHtml(card.analogy || "")}</div>
          <div class="micro-footer">
            <button class="understood-btn ${isDone ? "checked" : ""}" data-card-id="${escapeHtml(card.id)}" type="button">
              <i data-lucide="${isDone ? "check-circle-2" : "check"}" class="icon-sm"></i>
              <span>${isDone ? "تم الفهم (+10 XP)" : "فهمت هذه النقطة"}</span>
            </button>
          </div>
        </article>
      `;
      })
      .join("");

    refreshIcons();

    els.cardsContainer.querySelectorAll(".card-speak-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = cards.find((c) => c.id === btn.dataset.speakCard);
        if (!card) return;
        const text = `${card.title}. ${(card.variants && card.variants[state.currentVark]) || ""}`;
        speakText(text);
      });
    });

    els.cardsContainer.querySelectorAll(".understood-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.cardId;
        if (!state.understoodCards.has(id)) {
          state.understoodCards.add(id);
          addXp(10);
        }
        if (state.understoodCards.size === cards.length) {
          markStepDone("cards");
        }
        renderCards();
      });
    });
  }

  function renderMindmap() {
    if (!state.experience || !state.experience.mindmap) return;
    const { center, nodes } = state.experience.mindmap;

    els.mindmapCanvas.innerHTML = `
      <div class="mindmap-center-node">${escapeHtml(center)}</div>
      <div class="mindmap-branches">
        ${nodes
          .map(
            (node) => `
          <button class="mindmap-node" data-node-id="${escapeHtml(node.id)}" type="button">
            ${escapeHtml(node.label)}
            <small>${escapeHtml(node.subtitle || "")}</small>
          </button>
        `
          )
          .join("")}
      </div>
    `;

    els.mindmapCanvas.querySelectorAll(".mindmap-node").forEach((btn) => {
      btn.addEventListener("click", () => {
        els.mindmapCanvas
          .querySelectorAll(".mindmap-node")
          .forEach((n) => n.classList.remove("active"));
        btn.classList.add("active");
        const node = nodes.find((n) => n.id === btn.dataset.nodeId);
        if (node) {
          els.mindmapInspector.innerHTML = `
            <h4>${escapeHtml(node.label)}</h4>
            <p><strong>المحور الفرعي:</strong> ${escapeHtml(node.subtitle || "مفهوم أساسي")}</p>
            <p>${escapeHtml(node.detail)}</p>
          `;
          markStepDone("mindmap");
        }
      });
    });
  }

  function renderScenario() {
    if (!state.experience || !state.experience.scenario) return;
    const sc = state.experience.scenario;
    els.scenarioContainer.innerHTML = `
      <span class="scenario-badge">${escapeHtml(sc.badge || "محاكاة تفاعلية")}</span>
      <h3>موقف تطبيقي لاختبار الفهم</h3>
      <p>${escapeHtml(sc.prompt)}</p>
      <div class="scenario-options">
        ${sc.choices
          .map(
            (c, idx) => `
          <button class="choice-btn" data-choice-idx="${idx}" type="button">${escapeHtml(c.text)}</button>
        `
          )
          .join("")}
      </div>
      <div id="scenarioFeedback" class="feedback-box hidden"></div>
    `;

    const feedbackBox = document.getElementById("scenarioFeedback");
    els.scenarioContainer.querySelectorAll(".choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = sc.choices[Number(btn.dataset.choiceIdx)];
        feedbackBox.className = `feedback-box ${choice.correct ? "correct" : "wrong"}`;
        feedbackBox.textContent = choice.feedback;
        if (choice.correct && !state.completedSteps.scenario) {
          addXp(25);
          markStepDone("scenario");
        }
      });
    });
  }

  function renderQuiz() {
    if (!state.experience || !state.experience.quiz) return;
    const quiz = state.experience.quiz;

    if (state.quizIndex >= quiz.length) {
      const accuracy = Math.round((state.quizScore / quiz.length) * 100);
      state.lastAccuracy = `${accuracy}%`;
      localStorage.setItem("fahhemni_last_accuracy", state.lastAccuracy);

      if (!state.completedSteps.quiz) {
        markStepDone("quiz");
        state.completedLessons += 1;
        localStorage.setItem("fahhemni_completed_lessons", String(state.completedLessons));
        launchConfetti();
      }

      els.quizContainer.innerHTML = `
        <div class="quiz-header">
          <h3>أحسنت! أتممت الاختبار الذكي</h3>
          <span class="tag tag-teal">النتيجة: ${state.quizScore} / ${quiz.length} (${accuracy}%)</span>
        </div>
        <p>تم تحديث لوحة تحليلات التعلم الخاصة بك وفق أدائك في هذا الدرس.</p>
        <div class="studio-actions">
          <button id="retryQuizBtn" class="btn btn-primary" type="button">إعادة الاختبار</button>
          <button id="goAddieFromQuiz" class="btn btn-outline" type="button">عرض تقرير ADDIE والتحليلات</button>
        </div>
      `;

      document.getElementById("retryQuizBtn").addEventListener("click", () => {
        state.quizIndex = 0;
        state.quizScore = 0;
        state.quizAnswered = false;
        renderQuiz();
      });
      document.getElementById("goAddieFromQuiz").addEventListener("click", () => switchView("addie"));
      renderAnalytics();
      return;
    }

    const q = quiz[state.quizIndex];
    state.quizAnswered = false;

    els.quizContainer.innerHTML = `
      <div class="quiz-header">
        <span class="tag">سؤال ${state.quizIndex + 1} من ${quiz.length}</span>
        <span class="tag tag-amber">النقاط الحالية: ${state.quizScore}</span>
      </div>
      <div class="quiz-question">${escapeHtml(q.question)}</div>
      <div class="quiz-options">
        ${q.options
          .map(
            (opt, idx) => `
          <button class="quiz-option" data-opt-idx="${idx}" type="button">${escapeHtml(opt)}</button>
        `
          )
          .join("")}
      </div>
      <div id="quizFeedback" class="feedback-box hidden"></div>
      <div class="studio-actions" style="margin-top: 1rem;">
        <button id="nextQuestionBtn" class="btn btn-primary hidden" type="button">
          ${state.quizIndex === quiz.length - 1 ? "عرض النتيجة النهائية" : "السؤال التالي"}
        </button>
      </div>
    `;

    const feedbackBox = document.getElementById("quizFeedback");
    const nextBtn = document.getElementById("nextQuestionBtn");
    const optionButtons = els.quizContainer.querySelectorAll(".quiz-option");

    optionButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const picked = Number(btn.dataset.optIdx);
        const isCorrect = picked === q.answerIndex;

        optionButtons.forEach((b, i) => {
          b.disabled = true;
          if (i === q.answerIndex) b.classList.add("selected-correct");
          else if (i === picked && !isCorrect) b.classList.add("selected-wrong");
        });

        if (isCorrect) {
          state.quizScore += 1;
          addXp(20);
        }

        feedbackBox.className = `feedback-box ${isCorrect ? "correct" : "wrong"}`;
        feedbackBox.innerHTML = `<strong>${isCorrect ? "إجابة صحيحة!" : "تحتاج مراجعة:"}</strong> ${escapeHtml(q.explanation)}`;
        nextBtn.classList.remove("hidden");
      });
    });

    nextBtn.addEventListener("click", () => {
      state.quizIndex += 1;
      renderQuiz();
    });
  }

  function markStepDone(stepKey) {
    state.completedSteps[stepKey] = true;
    updateProgress();
  }

  function updateProgress() {
    const keys = Object.keys(state.completedSteps);
    const doneCount = keys.filter((k) => state.completedSteps[k]).length;
    const pct = Math.round((doneCount / keys.length) * 100);

    els.progressPercent.textContent = `${pct}%`;
    els.progressFill.style.width = `${pct}%`;

    els.progressChecklist.querySelectorAll(".check-item").forEach((el) => {
      el.classList.toggle("done", Boolean(state.completedSteps[el.dataset.step]));
    });
  }

  function renderAddieView() {
    renderAnalytics();
    renderBadges();
    renderDiagnosticFeedback();
    renderSavedFeedbacks();
    renderCertificate();
    if (!state.experience || !state.experience.addie) return;
    const a = state.experience.addie;
    const stages = [
      { title: "1. التحليل (Analysis)", text: a.analysis },
      { title: "2. التصميم (Design)", text: a.design },
      { title: "3. التطوير (Development)", text: a.development },
      { title: "4. التنفيذ (Implementation)", text: a.implementation },
      { title: "5. التقويم (Evaluation)", text: a.evaluation }
    ];

    els.addieGrid.innerHTML = stages
      .map(
        (s) => `
      <div class="addie-card">
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.text)}</p>
      </div>
    `
      )
      .join("");
  }

  function renderAnalytics() {
    els.statXp.textContent = `${state.xp} XP`;
    els.statCompleted.textContent = String(state.completedLessons);
    els.statAccuracy.textContent = state.lastAccuracy;
    els.statVark.textContent = VARK_LABELS[state.currentVark];
  }

  function renderFlashcards() {
    if (!els.flashcardsGrid || !state.experience) return;
    const list = state.experience.flashcards || [];
    if (els.flashcardProgressBadge) {
      els.flashcardProgressBadge.textContent = `${state.masteredFlashcards.size} / ${list.length} متقنة`;
    }

    els.flashcardsGrid.innerHTML = list
      .map((fc, idx) => {
        const mastered = state.masteredFlashcards.has(fc.id);
        return `
        <div class="flip-card" data-fc-id="${escapeHtml(fc.id)}" tabindex="0" role="button" aria-label="بطاقة استذكار ${idx + 1}">
          <div class="flip-card-inner">
            <div class="flip-face flip-front">
              <div class="micro-top-row">
                <span class="micro-num">بطاقة استذكار ${idx + 1}</span>
                <span class="flip-hint"><i data-lucide="rotate-cw" class="icon-sm"></i> اضغط للقلب</span>
              </div>
              <p class="flip-question">${escapeHtml(fc.question)}</p>
              <span class="flip-hint">${mastered ? "تم إتقانها" : "اختبر ذاكرتك أولاً"}</span>
            </div>
            <div class="flip-face flip-back">
              <div class="micro-top-row">
                <span class="micro-num">الإجابة المبسطة</span>
                <span class="flip-hint"><i data-lucide="rotate-ccw" class="icon-sm"></i> عودة</span>
              </div>
              <p class="flip-answer">${escapeHtml(fc.answer)}</p>
              <button class="understood-btn flip-master-btn ${mastered ? "checked" : ""}" data-master-fc="${escapeHtml(fc.id)}" type="button">
                <i data-lucide="${mastered ? "check-circle-2" : "check"}" class="icon-sm"></i>
                <span>${mastered ? "متقنة (+5 XP)" : "تذكرتها!"}</span>
              </button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    els.flashcardsGrid.querySelectorAll(".flip-card").forEach((cardEl) => {
      cardEl.addEventListener("click", (e) => {
        if (e.target.closest(".flip-master-btn")) return;
        cardEl.classList.toggle("is-flipped");
      });
    });

    els.flashcardsGrid.querySelectorAll(".flip-master-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.masterFc;
        if (!state.masteredFlashcards.has(id)) {
          state.masteredFlashcards.add(id);
          addXp(5);
        }
        if (state.masteredFlashcards.size === list.length && list.length > 0) {
          markStepDone("flashcards");
          launchConfetti();
        }
        renderFlashcards();
        renderBadges();
      });
    });

    refreshIcons();
  }

  function renderBadges() {
    if (!els.badgesGrid) return;
    const badges = [
      {
        id: "explorer",
        icon: "compass",
        title: "مستكشف المفاهيم",
        desc: "اجمع 15 XP على الأقل",
        unlocked: state.xp >= 15
      },
      {
        id: "vark_master",
        icon: "sparkles",
        title: "خبير أنماط التعلم",
        desc: "جرّب أسلوبين مختلفين من VARK",
        unlocked: state.triedVarks.size >= 2
      },
      {
        id: "recall_pro",
        icon: "gallery-vertical-end",
        title: "بطل الاستذكار 3D",
        desc: "أتمّ بطاقات الاستذكار للدرس",
        unlocked: state.completedSteps.flashcards
      },
      {
        id: "quiz_star",
        icon: "trophy",
        title: "نجم الاختبار الذكي",
        desc: "أكمل اختبار درس واحد بنجاح",
        unlocked: state.completedLessons >= 1
      }
    ];

    els.badgesGrid.innerHTML = badges
      .map(
        (b) => `
      <div class="achievement-badge ${b.unlocked ? "unlocked" : ""}">
        <div class="badge-icon-wrap">
          <i data-lucide="${b.icon}" class="icon-md"></i>
        </div>
        <div>
          <strong>${escapeHtml(b.title)}</strong>
          <small>${escapeHtml(b.desc)}</small>
        </div>
      </div>
    `
      )
      .join("");

    refreshIcons();
  }

  function renderCertificate() {
    if (!els.certLearnerName) return;
    els.certLearnerName.textContent = state.learnerName || "بطل التعلّم الذكي";
    els.certLessonTitle.textContent = (state.experience && state.experience.title) || "الدرس التفاعلي";
    els.certVark.textContent = VARK_LABELS[state.currentVark];
    els.certXp.textContent = `${state.xp} XP`;
  }

  function handleFileUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.selectedPresetId = null;
      if (!els.lessonTitle.value.trim()) {
        els.lessonTitle.value = file.name.replace(/\.[^.]+$/, "");
      }
      els.lessonBody.value = String(reader.result || "").slice(0, 6000);
    };
    reader.readAsText(file, "UTF-8");
  }

  function resetTutorWelcome() {
    if (!els.tutorMessages) return;
    const title = (state.experience && state.experience.title) || "الدرس الحالي";
    if (els.tutorLessonHint) {
      els.tutorLessonHint.textContent = `الدرس النشط: ${title}`;
    }
    els.tutorMessages.innerHTML = `
      <div class="tutor-msg bot">
        أهلاً بك! أنا مرشدك الذكي في <strong>فهمني</strong>. اسألني أي شيء عن درس "<strong>${escapeHtml(title)}</strong>" أو اختر أحد الأزرار السريعة بالأعلى.
      </div>
    `;
  }

  async function sendTutorQuestion(question) {
    if (!els.tutorMessages) return;
    const userMsg = document.createElement("div");
    userMsg.className = "tutor-msg user";
    userMsg.textContent = question;
    els.tutorMessages.appendChild(userMsg);

    const botMsg = document.createElement("div");
    botMsg.className = "tutor-msg bot";
    botMsg.textContent = "جاري التفكير...";
    els.tutorMessages.appendChild(botMsg);
    els.tutorMessages.scrollTop = els.tutorMessages.scrollHeight;

    const reply = await window.FahhemniEngine.askTutor(
      question,
      state.experience,
      state.currentVark
    );
    botMsg.textContent = reply;
    els.tutorMessages.scrollTop = els.tutorMessages.scrollHeight;
  }

  function launchConfetti() {
    if (!els.confettiLayer) return;
    const colors = ["#4f46e5", "#0d9488", "#f59e0b", "#9333ea", "#16a34a"];
    for (let i = 0; i < 28; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.45}s`;
      els.confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 2700);
    }
  }

  function speakText(text) {
    if (!("speechSynthesis" in window)) {
      alert("عذراً، المتصفح الحالي لا يدعم خاصية القراءة الصوتية.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-EG";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  function speakCurrentLesson() {
    if (!state.experience) return;
    const cardsText = (state.experience.cards || [])
      .map((c) => `${c.title}. ${(c.variants && c.variants[state.currentVark]) || ""}`)
      .join(" ");
    speakText(`${state.experience.title}. ${state.experience.summary}. ${cardsText}`);
  }

  function bindFeedbackHubEvents() {
    if (els.platformRatingRow) {
      const updateStars = () => {
        els.platformRatingRow.querySelectorAll(".star-btn").forEach((btn) => {
          btn.classList.toggle("active", Number(btn.dataset.rate) <= state.feedbackRating);
        });
        if (els.ratingValueText) {
          els.ratingValueText.textContent = `${state.feedbackRating} / 5`;
        }
      };
      updateStars();

      els.platformRatingRow.querySelectorAll(".star-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.feedbackRating = Number(btn.dataset.rate) || 5;
          updateStars();
        });
      });
    }

    if (els.feedbackTagsRow) {
      els.feedbackTagsRow.querySelectorAll(".fb-tag").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tag = btn.dataset.tag;
          if (!tag) return;
          if (state.feedbackTags.has(tag)) state.feedbackTags.delete(tag);
          else state.feedbackTags.add(tag);
          btn.classList.toggle("active", state.feedbackTags.has(tag));
        });
      });
    }

    if (els.saveFeedbackBtn) {
      els.saveFeedbackBtn.addEventListener("click", () => {
        const note = (els.userFeedbackNote && els.userFeedbackNote.value.trim()) || "";
        const tags = Array.from(state.feedbackTags);
        if (!note && !tags.length) {
          alert("اختاري وسماً أو اكتبي ملاحظة لحفظ التغذية الراجعة.");
          return;
        }
        const entry = {
          id: Date.now(),
          lesson: (state.experience && state.experience.title) || "المنصة",
          rating: state.feedbackRating,
          tags,
          note: note || "تقييم سريع للتجربة التعليمية",
          date: new Date().toLocaleDateString("ar-EG")
        };
        state.savedFeedbacks.unshift(entry);
        state.savedFeedbacks = state.savedFeedbacks.slice(0, 6);
        localStorage.setItem("fahhemni_feedbacks", JSON.stringify(state.savedFeedbacks));
        if (els.userFeedbackNote) els.userFeedbackNote.value = "";
        addXp(5);
        renderSavedFeedbacks();
      });
    }
  }

  function renderDiagnosticFeedback() {
    if (!els.diagnosticFeedbackBox) return;
    const doneSteps = Object.values(state.completedSteps).filter(Boolean).length;
    const totalSteps = Object.keys(state.completedSteps).length;
    const varkCount = state.triedVarks.size;
    const pendingNames = [];
    if (!state.completedSteps.cards) pendingNames.push("بطاقات الفهم");
    if (!state.completedSteps.mindmap) pendingNames.push("الخريطة الذهنية");
    if (!state.completedSteps.scenario) pendingNames.push("مختبر المحاكاة");
    if (!state.completedSteps.flashcards) pendingNames.push("بطاقات الاستذكار 3D");
    if (!state.completedSteps.quiz) pendingNames.push("الاختبار الذكي");

    const strengthText =
      doneSteps >= 3
        ? `أداء قوي! أتممت ${doneSteps} من ${totalSteps} أنشطة تفاعلية وجمعت ${state.xp} XP.`
        : state.xp > 0
          ? `بداية موفقة برصيد ${state.xp} XP، وتجربة ${varkCount} نمط من أنماط VARK.`
          : "الدرس جاهز للبدء: كل خطوة تكملها تُحدّث مؤشر الأداء والتغذية الراجعة فوراً.";

    const improveText =
      varkCount < 2
        ? "جرّب التبديل إلى نمط تعلم آخر (مثل السمعي أو التطبيقي) لاختبار أيهما يثبت المعلومة أسرع."
        : state.lastAccuracy === "—"
          ? "لم تُكمل الاختبار الذكي بعد؛ الاختبار يقيس دقة استيعابك ويفعّل شهادة الإنجاز."
          : `دقتك المسجلة في آخر اختبار هي ${state.lastAccuracy} — يمكنك مراجعة بطاقات الاستذكار لرفع التثبيت.`;

    const nextText = pendingNames.length
      ? `الخطوة المقترحة الآن: استكشف «${pendingNames[0]}» لرفع نسبة الإنجاز في الدرس.`
      : "أحسنت! أتممت جميع مراحل الدرس ويمكنك الآن طباعة تقرير ADDIE وشهادة الإنجاز.";

    els.diagnosticFeedbackBox.innerHTML = `
      <div class="diag-item diag-strength">
        <strong>نقطة القوة الحالية</strong>
        <p>${escapeHtml(strengthText)}</p>
      </div>
      <div class="diag-item diag-improve">
        <strong>فرصة التحسين</strong>
        <p>${escapeHtml(improveText)}</p>
      </div>
      <div class="diag-item diag-next">
        <strong>التوصية التربوية التالية</strong>
        <p>${escapeHtml(nextText)}</p>
      </div>
    `;
  }

  function renderSavedFeedbacks() {
    if (!els.savedFeedbackList) return;
    if (!state.savedFeedbacks.length) {
      els.savedFeedbackList.innerHTML = "";
      return;
    }
    els.savedFeedbackList.innerHTML = state.savedFeedbacks
      .map(
        (fb) => `
      <div class="saved-fb-entry">
        <div class="saved-fb-top">
          <strong>${escapeHtml(fb.lesson)}</strong>
          <span class="saved-fb-stars">${"★".repeat(fb.rating)}${"☆".repeat(5 - fb.rating)}</span>
        </div>
        <p style="margin:0 0 0.25rem;">${escapeHtml(fb.note)}</p>
        <div class="saved-fb-meta">${escapeHtml((fb.tags || []).join(" • "))} — ${escapeHtml(fb.date)}</div>
      </div>
    `
      )
      .join("");
  }

  init();
})();
