import assert from 'node:assert/strict';
import { BOSSES, MODS, SUB_NAMES } from '../js/config/constants.js';
import { tx } from '../js/config/i18n.js';
import { GEN, makeQ } from '../js/math/generators.js';
import { standardizeScaffold } from '../js/math/gen-number-extra.js';
import { renderBarChart, renderGeometryDiagram, renderQuadrilateralFacts, renderScaffoldSVG } from '../js/ui/svg-assets.js';
import { createScaffoldSession, renderScaffoldPanel, submitScaffoldStep } from '../js/ui/scaffold-panel.js';

function assertGeometryTextFits(svg, context, viewHeight = 360) {
  const boxes = [...svg.matchAll(/<text\b([^>]*)>(.*?)<\/text>/g)].map(([, attributes, content]) => {
    const get = name => attributes.match(new RegExp(`${name}="([^"]*)"`))?.[1];
    const x = Number(get('x')), y = Number(get('y'));
    const size = Number(get('font-size')) || 11;
    const text = content.replace(/<[^>]*>/g, '');
    const width = Math.max(26, text.length * size * 0.62) + 6;
    const height = size + 10;
    const anchor = get('text-anchor');
    const baseline = get('dominant-baseline');
    return {
      left: x - (anchor === 'start' ? 0 : anchor === 'end' ? width : width / 2),
      right: x + (anchor === 'start' ? width : anchor === 'end' ? 0 : width / 2),
      top: baseline === 'hanging' ? y : y - height / 2,
      bottom: baseline === 'hanging' ? y + height : y + height / 2
    };
  });
  for (let index = 0; index < boxes.length; index++) {
    const current = boxes[index];
    assert.ok(current.left >= 0 && current.right <= 560 && current.top >= 0 && current.bottom <= viewHeight,
      `${context}: text label extends outside the measure SVG viewBox`);
    for (const other of boxes.slice(index + 1)) {
      const overlaps = current.left < other.right && current.right > other.left
        && current.top < other.bottom && current.bottom > other.top;
      assert.equal(overlaps, false, `${context}: text labels overlap`);
    }
  }
}

function assertPositiveIntegerLengths(question, modId, iteration) {
  const context = `${modId} question ${iteration} (${question.subType})`;
  const edgeLengthArrays = [];
  const collectEdgeLengths = value => {
    if (!value || typeof value !== 'object') return;
    for (const [key, nested] of Object.entries(value)) {
      if (key === 'edgeLengths' && Array.isArray(nested)) edgeLengthArrays.push(nested);
      else if (nested && typeof nested === 'object') collectEdgeLengths(nested);
    }
  };
  collectEdgeLengths(question.diagram);
  collectEdgeLengths(question.scaffold?.visual);
  for (const lengths of edgeLengthArrays) {
    for (const length of lengths) {
      assert.ok(Number.isInteger(Number(length)) && Number(length) > 0,
        `${context}: edge length must be a positive integer, got ${length}`);
    }
  }
  if (['m12', 'm13'].includes(modId)) {
    assert.ok(edgeLengthArrays.length >= 2,
      `${context}: diagram and visual scaffold must both expose edge lengths`);
  }

  if (question.subType === 'peri_poly' || question.subType === 'peri_reverse') {
    const points = question.diagram.vertices;
    const lengths = points.map((point, index) => {
      const next = points[(index + 1) % points.length];
      return (Math.abs(next[0] - point[0]) + Math.abs(next[1] - point[1])) / 10;
    });
    assert.ok(lengths.every(length => Number.isInteger(length) && length > 0),
      `${context}: polygon has a non-positive or non-integer side`);
    assert.deepEqual(lengths, question.diagram.edgeLengths,
      `${context}: polygon edge metadata does not match its vertices`);
    for (const length of lengths) {
      assert.ok(length < lengths.reduce((sum, side) => sum + side, 0) - length,
        `${context}: polygon violates the triangle inequality`);
    }
    if (question.subType === 'peri_reverse') {
      const [top, right, notchW, innerH, bottom, left] = question.diagram.edgeLengths;
      const perimeter = top + right + notchW + innerH + bottom + left;
      assert.ok(top > bottom && left > right,
        `${context}: derived L-shape dimensions must exceed their corresponding sides`);
      assert.ok([notchW, innerH, bottom, right].every(value => Number.isInteger(value) && value >= 1),
        `${context}: all L-shape segment lengths must be positive integers`);
      assert.equal(perimeter % 2, 0, `${context}: L-shape perimeter should be even`);
      assert.ok(perimeter / 2 > Math.max(top, right, notchW, innerH, bottom, left),
        `${context}: half-perimeter must exceed every known side`);
      assert.ok(left >= 1 && Number.isInteger(left), `${context}: unknown side must be positive`);
    }
  }

  if (question.subType === 'area_split') {
    const { totalW, totalH, wA, wB, hTop, hBottom } = question.diagram.dimensions;
    assert.ok(totalW > wA && totalH > hTop,
      `${context}: L-shape total dimensions must exceed their split segments`);
    assert.ok(totalW > wB && totalH > hBottom,
      `${context}: L-shape totals must exceed the other split segments`);
    assert.ok([wA, wB, hTop, hBottom].every(value => Number.isInteger(value) && value >= 1),
      `${context}: all four L-shape segments must be positive integers`);
    assert.equal(totalW, wA + wB, `${context}: total width does not equal its positive segments`);
    assert.equal(totalH, hTop + hBottom, `${context}: total height does not equal its positive segments`);
  }

  if (question.subType === 'area_cutout') {
    const { W, H, cutW, cutH, remainingArea } = question.diagram.dimensions;
    assert.ok(W > cutW && H > cutH,
      `${context}: cut-out dimensions must be smaller than the outer rectangle`);
    assert.ok(Number.isInteger(W - cutW) && W - cutW > 0
      && Number.isInteger(H - cutH) && H - cutH > 0
      && Number.isInteger(remainingArea) && remainingArea > 0,
    `${context}: remaining dimensions and area must be positive integers`);
  }

  if (['m12', 'm13'].includes(modId)) {
    for (const mode of ['base', 'scaffold']) {
      const rendered = renderGeometryDiagram(question.diagram, 'en', mode, question.scaffold?.visual);
      assert.doesNotMatch(rendered, /(?:^|[> ])-\d+(?:\.\d+)?\s*(?:cm|m)\b/,
        `${context} ${mode}: rendered a negative edge length`);
      assert.doesNotMatch(rendered, />0(?:\.0+)?\s*(?:cm|m)</,
        `${context} ${mode}: rendered a zero edge length`);
      assert.doesNotMatch(rendered, />[^<]*\d+\.\d+\s*(?:cm|m)</,
        `${context} ${mode}: rendered a fractional edge length`);
    }
  }
}

function polygonSideLengths(points) {
  const vertices = points.split(/\s+/).map(point => point.split(',').map(Number));
  return vertices.map((point, index) => {
    const next = vertices[(index + 1) % vertices.length];
    return Math.hypot(next[0] - point[0], next[1] - point[1]);
  });
}

function gcdForTest(a, b) {
  return b ? gcdForTest(b, a % b) : a;
}

const generatorIds = MODS.map(mod => mod.id);
const generatedSubTypes = new Set();
const conversionDirections = new Set();
const chartOrientations = new Set();
const chartScaleSteps = new Set();

for (const modId of generatorIds) {
  const generate = GEN[modId];
  assert.equal(typeof generate, 'function', `Missing generator ${modId}`);

  const sampleCount = ['m3', 'm4', 'm12', 'm13', 'm14'].includes(modId) ? 1000 : 500;
  for (let i = 0; i < sampleCount; i++) {
    const question = generate();
    generatedSubTypes.add(question.subType);
    assert.ok(Array.isArray(question.keywords) && question.keywords.length > 0,
      `${modId} question ${i}: missing keywords`);
    assert.ok(question.scaffold && question.scaffold.step1Hint?.zh && question.scaffold.step1Hint?.en,
      `${modId} question ${i}: missing bilingual first-step hint`);
    assert.ok(question.scaffold.visual && Array.isArray(question.scaffold.subSteps) && question.scaffold.subSteps.length > 0,
      `${modId} question ${i}: incomplete scaffold`);
    assert.ok(question.scaffold.subSteps.every(step => step.prompt?.zh && step.prompt?.en && step.answer !== undefined),
      `${modId} question ${i}: incomplete scaffold sub-step`);
    for (const level of [1, 2, 3]) {
      const session = { ...createScaffoldSession(), level };
      const html = renderScaffoldPanel(
        question,
        session,
        'zh',
        key => tx(key, 'zh'),
        value => typeof value === 'string' ? value : value?.zh || value?.en || ''
      );
      assert.match(html, level === 1 ? /第 1 層/ : level === 2 ? /第 2 層/ : /第 3 層/,
        `${modId} question ${i}: scaffold level ${level} did not render`);
    }
    assert.equal(question.opts.length, 4, `${modId} question ${i}: expected four options`);
    const optionValues = question.opts.map(option => String(option.v ?? option.zh ?? option.en));
    assert.equal(new Set(optionValues).size, 4, `${modId} question ${i}: duplicate options`);
    assert.ok(Number.isInteger(question.ansIdx) && question.ansIdx >= 0 && question.ansIdx < 4,
      `${modId} question ${i}: invalid answer index`);
    if (['m3', 'm4', 'm12', 'm13'].includes(modId)) {
      assertPositiveIntegerLengths(question, modId, i);
    }
    if (['m5', 'm12', 'm13', 'm14'].includes(modId)) {
      assert.ok(question.diagram && typeof question.diagram.type === 'string',
        `${modId} question ${i}: missing diagram specification`);
      assert.ok(question.diagram.type.startsWith(
        modId === 'm5' ? 'compass-' : modId === 'm12' ? 'perimeter-' : modId === 'm13' ? 'area-' : 'barChart'
      ),
        `${modId} question ${i}: unexpected diagram type`);
      const expectedVisual = modId === 'm5' ? 'compass-overlay' : modId === 'm12' ? 'perimeter-overlay' : modId === 'm13' ? 'area-overlay' : 'bar-chart-overlay';
      assert.equal(question.scaffold.visual.type, expectedVisual,
        `${modId} question ${i}: missing the unit-specific visual scaffold`);
      if (modId === 'm14') {
        const chart = question.diagram;
        chartOrientations.add(chart.orientation);
        chartScaleSteps.add(chart.scaleStep);
        assert.ok(['vertical', 'horizontal'].includes(chart.orientation), `m14 question ${i}: invalid chart orientation`);
        assert.ok(Array.isArray(chart.categories) && chart.categories.length >= 4 && chart.categories.length <= 5,
          `m14 question ${i}: expected four or five categories`);
        assert.equal(new Set(chart.categories.map(item => item.zh)).size, chart.categories.length,
          `m14 question ${i}: duplicate chart categories`);
        assert.equal(chart.values.length, chart.categories.length, `m14 question ${i}: category/value count mismatch`);
        assert.ok(chart.targetIndices.length >= 1
          && chart.targetIndices.every(index => Number.isInteger(index) && index >= 0 && index < chart.categories.length),
        `m14 question ${i}: invalid target category indices`);
        assert.ok(chart.values.every(value => Number.isInteger(value) && value > 0 && value <= chart.axisMax),
          `m14 question ${i}: chart values must be positive integers within the axis`);
        const chartResolution = chart.scaleStep % 2 === 0 ? chart.scaleStep / 2 : chart.scaleStep;
        assert.ok(chart.values.every(value => value % chartResolution === 0),
          `m14 question ${i}: values must align to a major or half-grid interval`);
        assert.equal(renderBarChart(chart, 'base', 'en'), renderGeometryDiagram(chart, 'en', 'base'),
          `m14 question ${i}: chart diagrams should use the shared renderer`);
      }
      assert.match(renderGeometryDiagram(question.diagram, 'zh', 'base'), /<svg/,
        `${modId} question ${i}: base diagram did not render`);
      const baseSvg = renderGeometryDiagram(question.diagram, 'zh', 'base', question.scaffold.visual);
      if (['m12', 'm13'].includes(modId)) {
        const shapeTags = [...baseSvg.matchAll(/<(?:rect|polygon|path)\b[^>]*>/g)];
        assert.ok(shapeTags.length > 0 && shapeTags.every(match => /fill="none"/.test(match[0])),
          `${modId} question ${i}: composite base diagram must use outlines only`);
      }
      const scaffoldSvg = renderGeometryDiagram(question.diagram, 'en', 'scaffold');
      if (['m12', 'm13', 'm14'].includes(modId)) {
        const viewHeight = modId === 'm14' ? 340 : 360;
        assertGeometryTextFits(baseSvg, `${modId} question ${i} base`, viewHeight);
        assertGeometryTextFits(scaffoldSvg, `${modId} question ${i} scaffold`, viewHeight);
      }
      assert.match(scaffoldSvg, modId === 'm5' ? /<svg viewBox="-80 -80 440 360"/ :
        modId === 'm14' ? /<svg viewBox="0 0 560 340"/ : /<svg viewBox="0 0 560 360"/,
        `${modId} question ${i}: missing diagram safety margin`);
      assert.match(scaffoldSvg, /<svg/,
        `${modId} question ${i}: scaffold diagram did not render`);
      for (const textTag of scaffoldSvg.matchAll(/<text\b[^>]*>/g)) {
        assert.match(textTag[0], /stroke="#0b132b".*paint-order: stroke fill;/,
          `${modId} question ${i}: diagram text is missing its contrast outline`);
      }
      const lastShapeIndex = Math.max(...[...scaffoldSvg.matchAll(/<(?:rect|polygon|path|line|circle)\b/g)].map(match => match.index));
      assert.ok(scaffoldSvg.indexOf('<text') > lastShapeIndex,
        `${modId} question ${i}: diagram text must render over all shapes and guide lines`);
      if (modId === 'm14') {
        assert.match(scaffoldSvg, /stroke-dasharray="7 5"/, `m14 question ${i}: scaffold omitted the scale guide`);
        assert.match(scaffoldSvg, /1 interval =|每 1 格 =/, `m14 question ${i}: scaffold omitted the scale note`);
        assert.doesNotMatch(baseSvg, /stroke-dasharray="7 5"/, `m14 question ${i}: base chart should not show scaffold guides`);
        assert.doesNotMatch(scaffoldSvg, /NaN|undefined|-\d+(?:\.\d+)?/,
          `m14 question ${i}: rendered invalid chart data`);
        assert.doesNotMatch(baseSvg, /NaN|undefined|-\d+(?:\.\d+)?/,
          `m14 question ${i}: base chart contains invalid data`);
      }
      if (question.diagram.type === 'area-split-l') {
        const baseSplit = baseSvg.match(/<path d="([^"]+)" fill="none" stroke="#e2e8f0"/)?.[1];
        const scaffoldSplit = scaffoldSvg.match(/<path d="([^"]+)" fill="none" stroke="#ef4444"/)?.[1];
        assert.ok(baseSplit,
          `m13 question ${i}: base diagram should show a neutral split line`);
        assert.equal(scaffoldSplit, baseSplit,
          `m13 question ${i}: base and scaffold should share split-line coordinates`);
        assert.match(baseSvg, /stroke="#e2e8f0" stroke-width="2"/);
        assert.match(scaffoldSvg, /stroke="#ef4444" stroke-width="3"/,
          `m13 question ${i}: scaffold should highlight the shared split line`);
        assert.doesNotMatch(baseSvg, /stroke-dasharray/,
          `m13 question ${i}: base split line should be solid`);
        assert.match(baseSvg, />B<\/text>/);
        assert.match(baseSvg, />A<\/text>/);
        assert.doesNotMatch(baseSvg, /\(\d+×\d+\)/,
          `m13 question ${i}: base diagram must not reveal dimension products`);
        assert.match(scaffoldSvg, /Shape A \(\d+×\d+\) \+ Shape B \(\d+×\d+\)/,
          `m13 question ${i}: scaffold should show the area expression guidance`);
        assert.match(baseSvg, /M\d+(?:\.\d+)? \d+(?:\.\d+)? L\d+(?:\.\d+)? \d+(?:\.\d+)?/);
        assert.match(scaffoldSvg, /M\d+(?:\.\d+)? \d+(?:\.\d+)? L\d+(?:\.\d+)? \d+(?:\.\d+)?/);
      }
      if (question.diagram.type === 'area-cutout') {
        assert.doesNotMatch(baseSvg, />(?:subtract|減去)<\/text>/,
          `m13 question ${i}: base diagram must not reveal the subtraction prompt`);
        assert.match(baseSvg, /stroke="#e2e8f0" stroke-width="2" stroke-dasharray="6 4"/,
          `m13 question ${i}: base cut-out should be an outline`);
        const baseHole = [...baseSvg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)][1];
        const scaffoldHole = [...scaffoldSvg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)][1];
        assert.deepEqual(baseHole?.slice(1, 5), scaffoldHole?.slice(1, 5),
          `m13 question ${i}: base and scaffold should share cut-out coordinates`);
      }
    }

    const selected = question.opts[question.ansIdx];
    if (modId === 'm8') {
      const answer = Number(selected.v ?? selected.zh);
      assert.ok(Number.isInteger(answer) && answer >= 0, `m8 question ${i}: expected a non-negative integer result`);
      assert.ok(question.scaffold.subSteps.every(step => Number.isInteger(Number(step.answer))),
        `m8 question ${i}: expected integer intermediate steps`);
    }
    if (question.subType === 'm11_dec_convert') {
      conversionDirections.add(question.q.zh.includes('把分數') ? 'fraction-to-decimal' : 'decimal-to-fraction');
      if (question.q.zh.includes('把小數')) {
        const decimal = Number(question.q.zh.match(/小數 (\d+\.\d+)/)?.[1]);
        const [numerator, denominator] = question.answer.split('/').map(Number);
        assert.ok(Number.isFinite(decimal) && Number.isInteger(numerator) && Number.isInteger(denominator),
          `m11 question ${i}: malformed decimal-to-fraction question or answer`);
        assert.equal(numerator / denominator, decimal,
          `m11 question ${i}: fraction answer does not equal the decimal`);
        assert.equal(gcdForTest(numerator, denominator), 1,
          `m11 question ${i}: fraction answer is not in simplest form`);
        for (const option of question.opts) {
          if (option.v === question.answer) continue;
          const [optionNumerator, optionDenominator] = option.v.split('/').map(Number);
          assert.notEqual(optionNumerator * denominator, numerator * optionDenominator,
            `m11 question ${i}: a distractor is equivalent to the correct fraction`);
        }
      } else {
        const [, numerator, denominator] = question.q.zh.match(/分數 (\d+)\/(\d+)/) || [];
        assert.equal(Number(question.answer), Number(numerator) / Number(denominator),
          `m11 question ${i}: decimal answer does not equal the fraction`);
      }
    }
    if (question.numAns !== undefined && question.numAns !== null) {
      assert.equal(String(selected.v ?? selected.zh), String(question.numAns),
        `${modId} question ${i}: answer index does not match numAns`);
    } else {
      assert.ok(question.answer, `${modId} question ${i}: missing answer metadata`);
      if (typeof question.answer === 'string' || typeof question.answer === 'number') {
        assert.equal(String(selected.v ?? selected.zh), String(question.answer),
          `${modId} question ${i}: answer index does not match answer metadata`);
      } else {
        assert.deepEqual(selected, question.answer,
          `${modId} question ${i}: answer index does not match answer metadata`);
      }
    }
  }
}

const rectangleLabels = renderGeometryDiagram({
  type: 'perimeter-polygon',
  vertices: [[60, 60], [180, 60], [180, 120], [60, 120]],
  sideLabels: ['10', '6', '10', '6'],
  unit: 'cm'
});
assert.match(rectangleLabels, /x="486" y="180"[^>]*text-anchor="start" dominant-baseline="middle"/,
  'right-side label should sit outside its edge with start alignment');
assert.match(rectangleLabels, /x="74" y="180"[^>]*text-anchor="end" dominant-baseline="middle"/,
  'left-side label should sit outside its edge with end alignment');
assert.match(rectangleLabels, /x="280" y="64"[^>]*text-anchor="middle"/,
  'top-side label should sit above its edge');
assert.match(rectangleLabels, /x="280" y="296"[^>]*text-anchor="middle" dominant-baseline="hanging"/,
  'bottom-side label should sit below its edge');
const rectangleSide = renderGeometryDiagram({
  type: 'perimeter-rectangle',
  width: 10,
  height: 6,
  unit: 'cm'
});
assert.match(rectangleSide, /x="486" y="180"[^>]*text-anchor="start" dominant-baseline="middle"/,
  'rectangle right-side label should start outside the edge with middle alignment');
assert.match(rectangleSide, /viewBox="0 0 560 360"/,
  'rectangle diagram should provide at least 50px safety margin around labels');
for (const visual of [
  { type: 'fraction-bar', parts: 10, filled: 5 },
  { type: 'place-value-chart', values: ['1', '2', '3'] },
  { type: 'factor-lists', numbers: [
    { value: 14, factors: [1, 2, 7, 14] },
    { value: 21, factors: [1, 3, 7, 21] }
  ], commonFactors: [1, 7] },
  { type: 'bar-model', labels: ['A', 'B'] },
  { type: 'bar-model', model: 'groups', bars: [
    { label: '14', total: 14, groupSize: 7, groupCount: 2 },
    { label: '21', total: 21, groupSize: 7, groupCount: 3 }
  ], caption: { zh: '相同大小的組', en: 'Equal-sized groups' } },
  { type: 'bar-model', model: 'part-whole', bars: [
    { total: 18, segments: [{ label: '12', value: 12 }, { label: '6', value: 6 }] }
  ], caption: { zh: '部分合成整體', en: 'Parts make a whole' } },
  { type: 'bar-model', model: 'compare', bars: [{ label: 'A', value: 0.3 }, { label: 'B', value: 0.5 }] },
  { type: 'bar-model', model: 'factor-list', bars: [{ label: '12', values: [1, 2, 3, 4, 6, 12] }] },
  { type: 'bar-model', model: 'place-value', bars: [
    { label: '2', place: { zh: '個位', en: 'ones' } },
    { label: '5', place: { zh: '十分位', en: 'tenths' } },
    { label: '0', place: { zh: '百分位', en: 'hundredths' } }
  ] },
  { type: 'bar-model', model: 'fraction', numerator: 3, denominator: 8 },
  { type: 'equation-skeleton', expression: '1 + 2' }
]) {
  const scaffoldSvg = renderScaffoldSVG(visual, 'en');
  const lastShapeIndex = Math.max(...[...scaffoldSvg.matchAll(/<(?:rect|polygon|path|line|circle)\b/g)].map(match => match.index));
  assert.ok(scaffoldSvg.indexOf('<text') > lastShapeIndex,
    `${visual.type}: text must render above the visual shapes`);
  assert.ok([...scaffoldSvg.matchAll(/<text\b[^>]*>/g)].every(match => /stroke="#0b132b"/.test(match[0])),
    `${visual.type}: text must have a contrast outline`);
}

const hcfExample = standardizeScaffold({
  subType: 'm7_hcf',
  q: { zh: '14 和 21 的最大公因數（H.C.F.）是多少？', en: 'What is the H.C.F. of 14 and 21?' },
  numAns: '7'
}, 'm7', { zh: '先列出因數。', en: 'List the factors first.' });
assert.equal(hcfExample.scaffold.visual.type, 'bar-model');
assert.equal(hcfExample.scaffold.visual.model, 'groups');
assert.deepEqual(hcfExample.scaffold.visual.bars.map(({ total, groupSize, groupCount }) => ({ total, groupSize, groupCount })), [
  { total: 14, groupSize: 7, groupCount: 2 },
  { total: 21, groupSize: 7, groupCount: 3 }
]);
assert.equal(hcfExample.scaffold.subSteps.at(-1).answer, '7');
assert.match(renderScaffoldSVG(hcfExample.scaffold.visual, 'en'), /aria-label="Number bar model"/);

for (const subType of ['m7_hcf', 'm7_cfcount']) {
  const question = makeQ('m7', subType);
  assert.equal(question.scaffold.visual.type, 'bar-model',
    `${subType}: expected a bar model instead of a generic equation placeholder`);
  assert.equal(question.scaffold.subSteps.length, 3,
    `${subType}: expected guided factor-list, common-factor and answer steps`);
  const levelTwo = renderScaffoldPanel(
    question,
    { ...createScaffoldSession(), level: 2 },
    'en',
    key => tx(key, 'en'),
    value => typeof value === 'string' ? value : value?.en || value?.zh || ''
  );
  assert.match(levelTwo, /aria-label="Number bar model"/,
    `${subType}: tier 2 should render a number bar model`);
  assert.doesNotMatch(levelTwo, /aria-label="Equation structure"/,
    `${subType}: tier 2 should not render the generic equation visual`);
  const session = { ...createScaffoldSession(), level: 3 };
  for (const step of question.scaffold.subSteps) {
    assert.equal(submitScaffoldStep(session, question, step.answer).correct, true,
      `${subType}: scaffold step answer should be accepted`);
  }
}

const crayonBar = standardizeScaffold({
  subType: 'm2_crayon',
  q: { zh: '每盒彩筆售 $18，志明有 $177，最多可買多少盒彩筆？', en: 'Each box costs $18; Tom has $177.' },
  opts: [{ v: '9' }, { v: '8' }, { v: '10' }, { v: '7' }],
  ansIdx: 0
}, 'm2', { zh: '用除法分組。', en: 'Divide into equal groups.' }).scaffold.visual;
assert.deepEqual(crayonBar.bars[0], {
  label: '177 ÷ 18', total: 177, groupSize: 18, groupCount: 9, remainder: 15
});

const numberSubTypes = {
  m1: ['m1_2x2', 'm1_3x2', 'm1_smart', 'm1_assoc', 'm1_est', 'm1_word'],
  m2: ['m2_exact', 'm2_rem', 'm2_div2510', 'm2_div3', 'm2_bus', 'm2_crayon', 'm2_divrange', 'm2_midzero', 'm2_inv'],
  m6: ['m6_isfac', 'm6_nthmul', 'm6_faccount', 'm6_dual', 'm6_revfac', 'm6_self'],
  m7: ['m7_hcf', 'm7_lcm', 'm7_nthcm', 'm7_range_cm', 'm7_cfcount', 'm7_word'],
  m8: ['m8_mix_mul_add', 'm8_mix_div_sub', 'm8_mix_bracket', 'm8_mix_word'],
  m10: ['m10_order', 'm10_paren', 'm10_muldiv', 'm10_twoprod', 'm10_change'],
  m11: ['m11_dec_place', 'm11_dec_convert', 'm11_dec_compare']
};
for (const [modId, subTypes] of Object.entries(numberSubTypes)) {
  for (const subType of subTypes) {
    let question;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      question = makeQ(modId, subType);
      if (question.subType === subType) break;
    }
    assert.equal(question.subType, subType, `${modId}: generator should provide ${subType}`);
    assert.equal(question.scaffold.visual.type, 'bar-model',
      `${modId} (${question.subType}): expected a number-specific bar model`);
    const visualSvg = renderScaffoldSVG(question.scaffold.visual, 'en');
    assert.match(visualSvg, /aria-label="Number bar model"/,
      `${modId} (${question.subType}): rendered model should be accessible`);
    assert.ok(question.scaffold.visual.caption?.zh && question.scaffold.visual.caption?.en,
      `${modId} (${question.subType}): bar model should explain the relationship bilingually`);
  }
}

const associativeBar = standardizeScaffold({
  subType: 'm1_assoc',
  q: { zh: '運用乘法結合律巧算：25 × 17 × 4 = ?', en: 'Calculate 25 × 17 × 4.' },
  numAns: '1700',
  exp: { zh: '把 17 拆成 4 × 4。', en: 'Pair 25 and 4.' }
}, 'm1', { zh: '先配成整百。', en: 'Make a hundred first.' }).scaffold.visual;
assert.deepEqual(
  (({ groupSize, groupCount }) => ({ groupSize, groupCount }))(associativeBar.bars[0]),
  { groupSize: 100, groupCount: 17 }
);

const dualFactorBar = standardizeScaffold({
  subType: 'm6_dual',
  q: { zh: '以下哪個數既是 4 的倍數，又是 24 的因數？', en: 'Which number is both a multiple of 4 and factor of 24?' },
  opts: [{ v: '12' }, { v: '6' }, { v: '8' }, { v: '4' }],
  ansIdx: 0
}, 'm6', {}).scaffold.visual;
assert.deepEqual(dualFactorBar.bars.map(({ total, groupSize }) => ({ total, groupSize })), [
  { total: 12, groupSize: 4 },
  { total: 24, groupSize: 12 }
]);

const busBar = standardizeScaffold({
  subType: 'm2_bus',
  q: { zh: '113 位同學去旅行，每輛巴士最多載 20 人，最少要租多少輛巴士？', en: '113 students, 20 per bus.' },
  opts: [{ v: '6' }, { v: '5' }, { v: '7' }, { v: '4' }],
  ansIdx: 0
}, 'm2', {}).scaffold.visual;
assert.deepEqual(busBar.bars[0], {
  label: '113 ÷ 20', total: 113, groupSize: 20, groupCount: 5, remainder: 13
});

const rangeMultipleBar = standardizeScaffold({
  subType: 'm7_range_cm',
  q: { zh: '在 20 至 30 之間，4 和 6 的公倍數是多少？', en: 'Between 20 and 30, which is a common multiple of 4 and 6?' },
  opts: [{ v: '24' }, { v: '20' }, { v: '26' }, { v: '28' }],
  ansIdx: 0
}, 'm7', {}).scaffold.visual;
assert.deepEqual(rangeMultipleBar.bars.map(({ label, total, groupSize, groupCount }) => ({ label, total, groupSize, groupCount })), [
  { label: '4', total: 24, groupSize: 4, groupCount: 6 },
  { label: '6', total: 24, groupSize: 6, groupCount: 4 }
]);

const bracketDivisionBar = standardizeScaffold({
  subType: 'm8_mix_bracket',
  q: { zh: '計算：(18 - 6) ÷ 3 = ?', en: 'Calculate (18 - 6) ÷ 3.' },
  opts: [{ v: '4' }, { v: '3' }, { v: '6' }, { v: '12' }],
  ansIdx: 0,
  scaffold: { subSteps: [{ answer: '12' }] }
}, 'm8', {}).scaffold.visual;
assert.deepEqual(bracketDivisionBar.bars[0], {
  label: '12 ÷ 3', total: 12, groupSize: 4, groupCount: 3, remainder: 0
});

const placeValueBar = standardizeScaffold({
  subType: 'm11_dec_place',
  q: { zh: '小數 2.50 中，百分位上的數字是多少？', en: 'In 2.50, what digit is in the hundredths place?' },
  numAns: '0'
}, 'm11', {}).scaffold.visual;
assert.deepEqual(placeValueBar.bars.map(({ label }) => label), ['2', '5', '0']);

for (const subType of [
  'm4_sq_diag', 'm4_para_vert', 'm4_trap_para', 'm4_eqtri_join', 'm4_rect_corner',
  'm4_rtrap_join', 'm4_para_diag', 'm4_rect_mid', 'm4_tangram_2', 'm4_trap_mid'
]) {
  const question = makeQ('m4', subType);
  assert.equal(question.scaffold.visual.type, 'shape-split',
    `${subType}: expected a shape-specific visual scaffold`);
  assert.equal(question.scaffold.subSteps.at(-1).answer, question.answer.zh,
    `${subType}: final scaffold step should match the question answer`);
  const polygons = [...question.svgBi.en.matchAll(/<polygon points="([^"]+)"/g)].map(([, points]) => polygonSideLengths(points));
  if (subType === 'm4_eqtri_join') {
    assert.equal(polygons.length, 2);
    for (const triangle of polygons) {
      assert.ok(Math.max(...triangle) - Math.min(...triangle) < 0.001,
        'm4_eqtri_join: diagram triangles must be equilateral as stated');
    }
  }
  if (subType === 'm4_rtrap_join') {
    assert.equal(polygons.length, 2);
    const [first, second] = polygons.map(sides => sides.map(value => Math.round(value * 1000)).sort((a, b) => a - b));
    assert.deepEqual(second, first, 'm4_rtrap_join: diagram trapeziums must be congruent');
  }

  const levelTwo = renderScaffoldPanel(
    question,
    { ...createScaffoldSession(), level: 2 },
    'zh',
    key => tx(key, 'zh'),
    value => typeof value === 'string' ? value : value?.zh || value?.en || ''
  );
  assert.match(levelTwo, /<svg role="img" aria-label=/,
    `${subType}: level 2 should reuse the actual question diagram`);
  assert.match(levelTwo, />A<\/text>/, `${subType}: level 2 should identify piece A`);
  if (subType !== 'm4_rect_corner') {
    assert.match(levelTwo, />B<\/text>/, `${subType}: level 2 should identify piece B`);
  }

  const session = { ...createScaffoldSession(), level: 3 };
  for (const step of question.scaffold.subSteps) {
    assert.equal(submitScaffoldStep(session, question, step.answer).correct, true,
      `${subType}: scaffold step answer should be accepted`);
  }
}

for (const subType of ['m3_shape', 'm3_rel']) {
  const question = makeQ('m3', subType);
  assert.ok(['quadrilateral-analysis', 'quadrilateral-facts'].includes(question.scaffold.visual.type),
    `${subType}: expected a quadrilateral-specific visual scaffold`);
  const levelTwo = renderScaffoldPanel(
    question,
    { ...createScaffoldSession(), level: 2 },
    'zh',
    key => tx(key, 'zh'),
    value => typeof value === 'string' ? value : value?.zh || value?.en || ''
  );
  assert.match(levelTwo, /<svg/,
    `${subType}: level 2 should render a shape diagram or property comparison`);
  if (subType === 'm3_rel') {
    assertGeometryTextFits(renderQuadrilateralFacts(question.scaffold.visual, 'en'), 'm3 relation facts', 120);
    if (question.q.en.includes('maximum number of right angles')) {
      assert.equal(question.answer.en, '2 right angles',
        'a trapezium with exactly one parallel pair can have at most 2 right angles');
      assert.match(question.exp.en, /Three right angles force the fourth to be right/);
    }
  }
  assert.doesNotMatch(levelTwo, /算式結構|Equation structure|>□</,
    `${subType}: level 2 should not show a generic equation placeholder`);
  const session = { ...createScaffoldSession(), level: 3 };
  for (const step of question.scaffold.subSteps) {
    assert.equal(submitScaffoldStep(session, question, step.answer).correct, true,
      `${subType}: scaffold step answer should be accepted`);
  }
}

for (const subType of ['m9_read', 'm9_diff', 'm9_sum', 'm9_ext']) {
  const question = makeQ('m9', subType);
  assert.equal(question.scaffold.visual.type, 'bar-chart-overlay',
    `${subType}: expected a chart-specific visual scaffold`);
  assert.equal(question.scaffold.visual.chart.scaleStep, Number(question.scaffold.step1Hint.zh.match(/\d+/)?.[0]),
    `${subType}: scaffold chart should retain the question scale`);
  const levelTwo = renderScaffoldPanel(
    question,
    { ...createScaffoldSession(), level: 2 },
    'zh',
    key => tx(key, 'zh'),
    value => typeof value === 'string' ? value : value?.zh || value?.en || ''
  );
  assert.match(levelTwo, /aria-label="棒形圖"/, `${subType}: level 2 should render the actual chart`);
  assert.doesNotMatch(levelTwo, /算式結構|Equation structure|>□</,
    `${subType}: level 2 should not show a generic equation placeholder`);
  const session = { ...createScaffoldSession(), level: 3 };
  for (const step of question.scaffold.subSteps) {
    assert.equal(submitScaffoldStep(session, question, step.answer).correct, true,
      `${subType}: scaffold step answer should be accepted`);
  }
}

for (const subType of ['m8_mix_mul_add', 'm8_mix_div_sub', 'm8_mix_bracket', 'm8_mix_word',
  'm11_dec_place', 'm11_dec_convert', 'm11_dec_compare', 'dir_basic', 'dir_relative', 'dir_turn',
  'peri_poly', 'peri_rect_sq', 'peri_reverse', 'area_rect_sq', 'area_split', 'area_cutout',
  'bar_read', 'bar_compare', 'bar_total']) {
  assert.ok(SUB_NAMES[subType], `Missing subtype label ${subType}`);
  assert.ok(generatedSubTypes.has(subType), `No generated questions for ${subType}`);
}
  assert.deepEqual([...conversionDirections].sort(), ['decimal-to-fraction', 'fraction-to-decimal']);
  assert.deepEqual([...chartOrientations].sort(), ['horizontal', 'vertical']);
  assert.deepEqual([...chartScaleSteps].sort((a, b) => a - b), [1, 2, 5, 10, 50, 100]);
  assert.equal(makeQ('m14').modId, 'm14');
  assert.ok(BOSSES.filter(boss => boss.id >= 9).every(boss => boss.mods.includes('m14')),
    'endgame Boss challenges should include M14');

  console.log(`Passed 1,000 generated questions each for m3, m4, m12, m13 and m14, plus 500 each for the other ${generatorIds.length - 5} active modules.`);
