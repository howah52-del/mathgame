import { renderBarChart, renderGeometryDiagram, renderQuadrilateralFacts, renderScaffoldSVG, renderShapeSplitScaffold } from './svg-assets.js';

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function createScaffoldSession() {
  return { level: 0, wrongAttempts: 0, stepIndex: 0, timer: null, stepFeedback: '' };
}

export function startScaffoldTimer(session, onIdle) {
  clearScaffoldTimer(session);
  session.timer = setTimeout(() => {
    session.timer = null;
    if (session.level === 0) onIdle();
  }, 15000);
}

export function clearScaffoldTimer(session) {
  if (session?.timer) clearTimeout(session.timer);
  if (session) session.timer = null;
}

export function advanceScaffold(session, targetLevel = session.level + 1) {
  clearScaffoldTimer(session);
  session.level = Math.max(session.level, Math.min(3, targetLevel));
  return session.level;
}

function getKeywords(q, lang) {
  return (Array.isArray(q?.keywords) ? q.keywords : [])
    .map(keyword => typeof keyword === 'string' ? keyword : keyword?.[lang])
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
}

export function highlightQuestion(q, lang, level) {
  const text = String(q?.q?.[lang] ?? q?.q?.zh ?? '');
  if (level < 1) return escapeHtml(text);
  const keywords = getKeywords(q, lang);
  if (!keywords.length) return escapeHtml(text);
  const pattern = new RegExp(`(${keywords.map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(pattern).map(part => {
    const matched = keywords.some(keyword => keyword.toLocaleLowerCase() === part.toLocaleLowerCase());
    return matched
      ? `<mark class="rounded bg-amber-300/25 px-0.5 text-amber-200">${escapeHtml(part)}</mark>`
      : escapeHtml(part);
  }).join('');
}

function normalizeAnswer(value) {
  return String(value ?? '').trim().replace(/\s+/g, '').replace(/，/g, ',').replace(/／/g, '/').toLowerCase();
}

export function submitScaffoldStep(session, q, value) {
  const steps = q?.scaffold?.subSteps || [];
  const current = steps[session.stepIndex];
  if (!current) return { correct: false, complete: session.stepIndex >= steps.length };
  const accepted = [current.answer, ...(Array.isArray(current.acceptedAnswers) ? current.acceptedAnswers : [])]
    .filter(answer => answer !== undefined && answer !== null)
    .map(normalizeAnswer);
  const correct = accepted.includes(normalizeAnswer(value));
  if (correct) {
    session.stepIndex++;
    session.stepFeedback = '';
  } else {
    session.stepFeedback = 'wrong';
  }
  return { correct, complete: session.stepIndex >= steps.length };
}

export function renderScaffoldPanel(q, session, lang, tx, bi, { hideUnlockButton = false } = {}) {
  const level = session.level;
  const largeGeometry = ['m9', 'm12', 'm13', 'm14'].includes(q?.modId);
  const text = value => {
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object') return String(value[lang] ?? value.zh ?? value.en ?? '');
    return '';
  };
  const scaffold = q?.scaffold && typeof q.scaffold === 'object' ? q.scaffold : {};
  const answer = q?.numAns ?? q?.opts?.[q?.ansIdx]?.v ?? q?.opts?.[q?.ansIdx]?.zh ?? q?.answer ?? '';
  const steps = Array.isArray(scaffold.subSteps) && scaffold.subSteps.length
    ? scaffold.subSteps
    : [{
        prompt: { zh: '完成這道題目，答案是多少？', en: 'Solve the question. What is the answer?' },
        answer: String(answer)
      }];
  const activeStep = steps[session.stepIndex];
  let content = `<p class="text-xs text-slate-400">${tx('scaffoldWait')}</p>`;
  if (level >= 1) {
    const hint = text(scaffold.step1Hint) || (lang === 'en'
      ? 'Identify the numbers and key words, then decide what to do first.'
      : '先圈出題目中的數字和關鍵字，想一想應先做哪一步。');
    content = `<div class="space-y-2"><h3 class="font-black text-amber-200">${tx('scaffoldTier1')}</h3><p class="text-sm text-amber-100">${escapeHtml(hint)}</p></div>`;
  }
  if (level >= 2) {
    const isGeometry = ['m5', 'm12', 'm13', 'm14'].includes(q?.modId) && q?.diagram;
    const isShapeSplit = q?.modId === 'm4' && scaffold.visual?.type === 'shape-split';
    const isQuadrilateral = q?.modId === 'm3' && scaffold.visual?.type === 'quadrilateral-analysis';
    const isQuadrilateralFacts = q?.modId === 'm3' && scaffold.visual?.type === 'quadrilateral-facts';
    const isBarChart = q?.modId === 'm9' && scaffold.visual?.type === 'bar-chart-overlay';
    const hasFigureCaption = isShapeSplit || isQuadrilateral || isBarChart;
    const visual = isGeometry
      ? renderGeometryDiagram(q.diagram, lang, 'scaffold', scaffold.visual)
      : isShapeSplit || isQuadrilateral
        ? renderShapeSplitScaffold(q, scaffold.visual, lang)
        : isQuadrilateralFacts
          ? renderQuadrilateralFacts(scaffold.visual, lang)
          : isBarChart
            ? renderBarChart(scaffold.visual.chart, 'scaffold', lang, scaffold.visual)
      : renderScaffoldSVG(scaffold.visual, lang);
    const skeleton = scaffold.visual?.expression;
    const fallback = lang === 'en'
      ? 'Break the problem into smaller numbers or steps, then check the operation.'
      : '先把題目拆成較小的數字或步驟，再確認要用的運算。';
    content += `<div class="mt-3 space-y-2"><h3 class="font-black text-sky-200">${tx('scaffoldTier2')}</h3>${visual ? `<div class="rounded-xl bg-slate-950/60 ${largeGeometry ? 'p-1' : 'p-2'}">${visual}</div>` : ''}${hasFigureCaption ? `<p class="text-sm text-sky-100">${escapeHtml(text(scaffold.visual.caption))}</p>` : ''}${!visual && skeleton ? `<p class="font-mono text-lg text-sky-100">${escapeHtml(skeleton)}</p>` : ''}${!visual && !skeleton ? `<p class="text-sm text-sky-100">${escapeHtml(fallback)}</p>` : ''}</div>`;
  }
  if (level >= 3) {
    const priorSteps = steps.slice(0, session.stepIndex).map(item =>
      `<li class="text-emerald-200">✓ ${escapeHtml(text(item.prompt) || text(item.prompt?.[lang]))} <strong>${escapeHtml(item.answer)}</strong></li>`
    ).join('');
    const stepContent = activeStep
      ? `<p class="mb-2 text-sm text-violet-100">${escapeHtml(text(activeStep.prompt) || (lang === 'en' ? 'Enter the answer for this step.' : '請輸入這一步的答案。'))}</p>
        <form data-scaffold-form class="flex flex-wrap gap-2">
          <label class="sr-only" for="scaffold-answer">${tx('scaffoldStepPrompt')}</label>
          <input id="scaffold-answer" data-scaffold-input autocomplete="off" inputmode="decimal" class="min-w-0 flex-1 rounded-xl border border-violet-300/50 bg-slate-950 px-3 py-2 text-white" placeholder="${tx('scaffoldStepPrompt')}" required>
          <button class="rounded-xl bg-violet-500 px-4 py-2 font-bold text-white" type="submit">${tx('scaffoldNext')}</button>
        </form>
        ${session.stepFeedback ? `<p class="mt-2 text-xs text-rose-200">${tx('scaffoldStepWrong')}</p>` : ''}`
      : `<p class="text-sm font-bold text-emerald-200">${tx('scaffoldStepsDone')}</p>`;
    content += `<div class="mt-3 space-y-2"><h3 class="font-black text-violet-200">${tx('scaffoldTier3')}</h3>${priorSteps ? `<ol class="space-y-1 text-xs">${priorSteps}</ol>` : ''}${stepContent}</div>`;
  }
  const tierLabels = [tx('scaffoldTier1'), tx('scaffoldTier2'), tx('scaffoldTier3')];
  const nextLevel = Math.min(3, level + 1);
  const unlockButton = hideUnlockButton ? '' : `<button type="button" data-scaffold-unlock ${level >= 3 ? 'disabled' : ''} class="sky-btn rounded-xl px-3 py-1.5 text-xs font-extrabold text-amber-200 disabled:opacity-50">${tx('scaffoldBtn')}${level ? ` · ${tierLabels[nextLevel - 1]}` : ''}</button>`;
  return `<section class="mb-4 rounded-2xl border border-amber-300/35 bg-slate-900/75 p-4" aria-live="polite">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <strong class="text-amber-200">${tx('scaffoldTitle')} · ${level}/3</strong>
      ${unlockButton}
    </div>${session.wrongMessage ? `<p class="mb-3 text-sm font-bold text-rose-200">${escapeHtml(session.wrongMessage)}</p>` : ''}${content}
  </section>`;
}
