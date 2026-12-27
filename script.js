(function () {
  const errorBox = document.getElementById("error-box");

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = "Erreur d'affichage : " + msg;
    errorBox.classList.remove("hidden");
  }

  try {
    const IMAGE_SRC = "./image25.jpg";

    const questions = [
      {
        level: "Question 1",
        text: "Quel est le 8eme mois de l'année ?",
        options: ["Juillet", "Août", "Septembre"],
        answer: 1,
        explanation: "Le 8e mois est bien le mois d'Août."
      },
      {
        level: "Question 2",
        text: "Comment s'appelle le fait d'ajouter des nombres entre eux ?",
        options: ["La soustraction", "L'addition", "La division"],
        answer: 1,
        explanation: "Ajouter des nombres entre eux s'appelle l'addition."
      },
      {
        level: "Question 3",
        text: 'Quel est le synonyme de "pousser" pour une plante?',
        options: ["Grandir", "Fondre", "Sécher"],
        answer: 0,
        explanation: "Pour une plante, « grandir » (ou « croître ») est un synonyme de pousser."
      },
      {
        level: "Question 4",
        text: "Quel indice annonce le printemps sur les arbres?",
        options: ["Les bourgeons", "Les feuilles mortes", "Le givre"],
        answer: 0,
        explanation: "Les bourgeons annoncent le printemps sur les arbres."
      },
      {
        level: "Question 5",
        text: "Dans quel appareil se cuit une brioche ?",
        options: ["Au congélateur", "Au four", "Au micro-ondes"],
        answer: 1,
        explanation: "Une brioche se fait cuire au four."
      }
    ];

    // [largeurPixels, luminosité] pour chaque palier de bonnes réponses (0 à 5)
    const pixelStages = [
      [6, 0.14],
      [12, 0.30],
      [22, 0.50],
      [40, 0.72],
      [80, 0.88],
      [900, 1.0]
    ];

    const REVEAL_DURATION_MS = 2800;

    let selectedLevel = "CE1";
    let currentIndex = 0;
    let correctCount = 0;
    let validated = false;
    let lastAnswerWasCorrect = false;
    let revealTimer = null;
    let countdownInterval = null;
    let animFrameId = null;

    const introView = document.getElementById("intro-view");
    const quizView = document.getElementById("quiz-view");
    const revealView = document.getElementById("reveal-view");
    const finalView = document.getElementById("final-view");

    const levelCards = document.querySelectorAll(".level-card");
    const changeLevelBtn = document.getElementById("change-level-btn");

    const stepLabel = document.getElementById("step-label");
    const progressFill = document.getElementById("progress-fill");
    const questionTitle = document.getElementById("question-title");
    const questionText = document.getElementById("question-text");
    const choicesEl = document.getElementById("choices");
    const feedbackEl = document.getElementById("feedback");
    const nextBtn = document.getElementById("next-btn");

    const revealTitle = document.getElementById("reveal-title");
    const revealCaption = document.getElementById("reveal-caption");
    const revealCanvas = document.getElementById("reveal-canvas");
    const countdownText = document.getElementById("countdown-text");
    const skipRevealBtn = document.getElementById("skip-reveal-btn");

    const finalScore = document.getElementById("final-score");
    const finalHint = document.getElementById("final-hint");
    const finalCanvas = document.getElementById("final-canvas");

    const sourceImg = new Image();
    sourceImg.src = IMAGE_SRC;

    function drawPixelated(canvas, widthPx, brightness) {
      if (!canvas || !sourceImg.complete || sourceImg.naturalWidth === 0) return;

      const ratio = sourceImg.naturalHeight / sourceImg.naturalWidth;
      const targetW = 620;
      const targetH = Math.round(targetW * ratio);

      const temp = document.createElement("canvas");
      temp.width = Math.max(1, Math.round(widthPx));
      temp.height = Math.max(1, Math.round(widthPx * ratio));

      const tctx = temp.getContext("2d");
      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(sourceImg, 0, 0, temp.width, temp.height);

      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = false;
      try {
        ctx.filter = "brightness(" + brightness + ")";
      } catch (e) {
        ctx.filter = "none";
      }
      ctx.drawImage(temp, 0, 0, targetW, targetH);
      ctx.filter = "none";
    }

    sourceImg.addEventListener("load", function () {
      const [w, b] = pixelStages[Math.min(correctCount, pixelStages.length - 1)];
      if (revealView && !revealView.classList.contains("hidden")) {
        drawPixelated(revealCanvas, w, b);
      }
      if (finalView && !finalView.classList.contains("hidden")) {
        drawPixelated(finalCanvas, w, b);
      }
    });

    sourceImg.addEventListener("error", function () {
      showError("Impossible de charger " + IMAGE_SRC + " à la racine du dépôt.");
    });

    function animatePixelReveal(canvas, fromScore, toScore, durationMs) {
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }

      const [w0, b0] = pixelStages[Math.min(fromScore, pixelStages.length - 1)];
      const [w1, b1] = pixelStages[Math.min(toScore, pixelStages.length - 1)];
      const start = performance.now();

      function frame(now) {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const w = Math.round(w0 * Math.pow(w1 / w0, eased));
        const b = b0 + (b1 - b0) * eased;

        drawPixelated(canvas, w, b);
        if (t < 1) {
          animFrameId = requestAnimationFrame(frame);
        }
      }

      drawPixelated(canvas, w0, b0);
      animFrameId = requestAnimationFrame(frame);
    }

    function clearRevealTimers() {
      if (revealTimer) {
        clearTimeout(revealTimer);
        revealTimer = null;
      }
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
    }

    function goAfterReveal() {
      clearRevealTimers();
      revealView.classList.add("hidden");

      if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        quizView.classList.remove("hidden");
        renderQuestion();
      } else {
        showFinalView();
      }
    }

    function showRevealInterlude(previousScore, newScore) {
      quizView.classList.add("hidden");
      revealView.classList.remove("hidden");

      const isFinalWin = currentIndex === questions.length - 1 && newScore === questions.length;
      revealTitle.textContent = isFinalWin
        ? "5e bonne réponse ! Image révélée"
        : "Bonne réponse ! L'image s'éclaircit...";
      revealCaption.textContent =
        "Niveau " + selectedLevel + " · Clarté : " + newScore + " / 5 bonnes réponses";

      animatePixelReveal(revealCanvas, previousScore, newScore, 1400);

      let remainingSec = Math.ceil(REVEAL_DURATION_MS / 1000);
      countdownText.textContent = "Reprise dans " + remainingSec + " s...";

      clearRevealTimers();
      countdownInterval = setInterval(function () {
        remainingSec -= 1;
        if (remainingSec > 0) {
          countdownText.textContent = "Reprise dans " + remainingSec + " s...";
        }
      }, 1000);

      revealTimer = setTimeout(goAfterReveal, REVEAL_DURATION_MS);
    }

    function showFinalView() {
      progressFill.style.width = "100%";
      quizView.classList.add("hidden");
      revealView.classList.add("hidden");
      finalView.classList.remove("hidden");

      const [finalW, finalB] = pixelStages[Math.min(correctCount, pixelStages.length - 1)];
      drawPixelated(finalCanvas, finalW, finalB);

      finalScore.textContent =
        "Niveau " + selectedLevel + " · Score final : " + correctCount + " / 5 bonnes réponses.";
      finalHint.textContent =
        correctCount === 5
          ? "Bravo ! L'image est 100 % nette et lumineuse."
          : "L'image correspond à votre score (" +
            correctCount +
            "/5). Réussissez les 5 questions pour la voir nette.";
    }

    function handleAnswerClick(chosenIdx) {
      if (validated) return;
      validated = true;

      const q = questions[currentIndex];
      const buttons = choicesEl.querySelectorAll(".choice-btn");

      buttons.forEach(function (btn, idx) {
        btn.disabled = true;
        if (idx === q.answer) {
          btn.classList.add("correct");
        } else if (idx === chosenIdx) {
          btn.classList.add("incorrect");
        }
      });

      lastAnswerWasCorrect = chosenIdx === q.answer;
      if (lastAnswerWasCorrect) {
        feedbackEl.textContent = "Bravo ! " + q.explanation;
        nextBtn.textContent =
          currentIndex < questions.length - 1
            ? "Question suivante"
            : "Et d'ailleurs, voici notre petite brioche !";
      } else {
        feedbackEl.textContent = "Pas tout à fait. " + q.explanation;
        nextBtn.textContent =
          currentIndex < questions.length - 1 ? "Question suivante" : "Voir le résultat";
      }

      nextBtn.classList.remove("hidden");
    }

    function renderQuestion() {
      validated = false;
      lastAnswerWasCorrect = false;
      const q = questions[currentIndex];

      stepLabel.textContent =
        "Niveau " + selectedLevel + " · Question " + (currentIndex + 1) + " / " + questions.length;
      progressFill.style.width = (currentIndex / questions.length) * 100 + "%";
      questionTitle.textContent = q.level;
      questionText.textContent = q.text;
      feedbackEl.textContent = "";
      nextBtn.classList.add("hidden");

      choicesEl.innerHTML = "";
      q.options.forEach(function (opt, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = opt;
        btn.addEventListener("click", function () {
          handleAnswerClick(idx);
        });
        choicesEl.appendChild(btn);
      });
    }

   function startQuizWithLevel(level) {
      selectedLevel = level;
      clearRevealTimers();
      currentIndex = 0;
      correctCount = 0;
      if (introView) introView.classList.add("hidden");
      if (revealView) revealView.classList.add("hidden");
      if (finalView) finalView.classList.add("hidden");
      if (quizView) quizView.classList.remove("hidden");
      renderQuestion();
    }

    levelCards.forEach(function (card) {
      card.addEventListener("click", function () {
        startQuizWithLevel(card.dataset.level || "CE1");
      });
    });

    if (changeLevelBtn) {
      changeLevelBtn.addEventListener("click", function () {
        clearRevealTimers();
        if (quizView) quizView.classList.add("hidden");
        if (revealView) revealView.classList.add("hidden");
        if (finalView) finalView.classList.add("hidden");
        if (introView) introView.classList.remove("hidden");
      });
    }

    nextBtn.addEventListener("click", function () {
      if (lastAnswerWasCorrect) {
        const previousScore = correctCount;
        correctCount += 1;
        showRevealInterlude(previousScore, correctCount);
      } else if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        renderQuestion();
      } else {
        showFinalView();
      }
    });

    skipRevealBtn.addEventListener("click", goAfterReveal);

    document.getElementById("restart-btn").addEventListener("click", function () {
      clearRevealTimers();
      currentIndex = 0;
      correctCount = 0;
      finalView.classList.add("hidden");
      revealView.classList.add("hidden");
      quizView.classList.remove("hidden");
      renderQuestion();
    });
  } catch (err) {
    showError(err && err.message ? err.message : String(err));
  }
})();
