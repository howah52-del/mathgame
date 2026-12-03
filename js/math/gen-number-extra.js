import { pick, randInt as rnd, shuffle } from './random-tools.js';

function options(answer, distractors) {
  const values = [String(answer)];
  for (const candidate of distractors) {
    const value = String(candidate);
    if (!values.includes(value) && values.length < 4) values.push(value);
  }
  for (let offset = 1; values.length < 4; offset++) {
    const candidate = String(Number(answer) + offset);
    if (!values.includes(candidate)) values.push(candidate);
  }
  const opts = shuffle(values).map(value => ({ zh: value, en: value, v: value }));
  return { opts, ansIdx: opts.findIndex(option => option.v === String(answer)), answer: String(answer), numAns: String(answer) };
}

const translated = (zh, en) => ({ zh, en });
const step = (zh, en, answer) => ({ prompt: translated(zh, en), answer: String(answer) });
const greatestCommonDivisor = (a, b) => b ? greatestCommonDivisor(b, a % b) : a;

function mixedQuestion({ subType, zh, en, answer, distractors, keywords, visual, subSteps, exp }) {
  const firstStepHints = {
    m8_mix_mul_add: translated('先找出算式中的乘法部分，乘法要先於加減法計算。', 'Find the multiplication part first; multiplication comes before addition or subtraction.'),
    m8_mix_div_sub: translated('先找出除法部分，除法要先於加減法計算。', 'Find the division part first; division comes before addition or subtraction.'),
    m8_mix_bracket: translated('先看小括號，括號內的運算要先完成。', 'Look at the brackets first and complete the operation inside them.'),
    m8_mix_word: translated('圈出題目中的數量，判斷第一步要用乘法還是除法。', 'Identify the quantities and decide whether to multiply or divide first.')
  };
  return {
    subType, q: translated(zh, en), keywords, ...options(answer, distractors), numAns: null, exp: translated(exp.zh, exp.en),
    scaffold: {
      step1Hint: firstStepHints[subType] || translated('先看清小數點和題目要求的位值。', 'Check the decimal point and the place value requested.'),
      visual,
      subSteps
    }
  };
}

const GEN_EXTRA = {
  m8() {
    const mode = rnd(0, 3);
    if (mode === 0) {
      const a = rnd(12, 38), b = rnd(3, 9), add = Math.random() < 0.5;
      const c = add ? rnd(12, 45) : rnd(2, Math.max(2, a * b - 1));
      const product = a * b, answer = add ? product + c : product - c;
      const sign = add ? '+' : '-';
      return mixedQuestion({
        subType: 'm8_mix_mul_add',
        zh: `計算：${a} × ${b} ${sign} ${c} = ?`,
        en: `Calculate: ${a} × ${b} ${sign} ${c} = ?`,
        answer, distractors: [a * (b + c), product, answer + b],
        keywords: translated(`${a} × ${b}`, add ? `乘法後加 ${c}` : `乘法後減 ${c}`,),
        visual: { type: 'equation-skeleton', expression: `${a} × ${b} ${sign} ${c} → □ ${sign} ${c}` },
        subSteps: [
          step(`先算乘法：${a} × ${b} = ?`, `Multiply first: ${a} × ${b} = ?`, product),
          step(`再算 ${product} ${sign} ${c} = ?`, `Then calculate ${product} ${sign} ${c} = ?`, answer)
        ],
        exp: { zh: `先算 ${a}×${b}=${product}，再${add ? '加' : '減'} ${c}，答案是 ${answer}。`, en: `First ${a}×${b}=${product}, then ${add ? 'add' : 'subtract'} ${c}: ${answer}.` }
      });
    }
    if (mode === 1) {
      const divisor = rnd(3, 9), quotient = rnd(5, 24), dividend = divisor * quotient;
      const add = Math.random() < 0.5;
      const extra = add ? rnd(2, 35) : rnd(1, quotient - 1);
      const answer = add ? quotient + extra : quotient - extra;
      const sign = add ? '+' : '-';
      return mixedQuestion({
        subType: 'm8_mix_div_sub',
        zh: `計算：${dividend} ÷ ${divisor} ${sign} ${extra} = ?`,
        en: `Calculate: ${dividend} ÷ ${divisor} ${sign} ${extra} = ?`,
        answer, distractors: [dividend / (divisor + extra), quotient, answer + divisor],
        keywords: translated(`${dividend} ÷ ${divisor}`, add ? `除法後加 ${extra}` : `除法後減 ${extra}`),
        visual: { type: 'equation-skeleton', expression: `${dividend} ÷ ${divisor} ${sign} ${extra} → □ ${sign} ${extra}` },
        subSteps: [
          step(`先算除法：${dividend} ÷ ${divisor} = ?`, `Divide first: ${dividend} ÷ ${divisor} = ?`, quotient),
          step(`再算 ${quotient} ${sign} ${extra} = ?`, `Then calculate ${quotient} ${sign} ${extra} = ?`, answer)
        ],
        exp: { zh: `先算 ${dividend}÷${divisor}=${quotient}，再${add ? '加' : '減'} ${extra}，答案是 ${answer}。`, en: `First ${dividend}÷${divisor}=${quotient}, then ${add ? 'add' : 'subtract'} ${extra}: ${answer}.` }
      });
    }
    if (mode === 2) {
      const multiply = Math.random() < 0.5;
      if (multiply) {
        const a = rnd(8, 26), b = rnd(2, 9), c = rnd(2, 6), product = (a + b) * c;
        return mixedQuestion({
          subType: 'm8_mix_bracket',
          zh: `計算：(${a} + ${b}) × ${c} = ?`,
          en: `Calculate: (${a} + ${b}) × ${c} = ?`,
          answer: product, distractors: [a + b * c, product + c, product - c],
          keywords: translated(`小括號 ${a} + ${b}`, `brackets ${a} + ${b}`),
          visual: { type: 'equation-skeleton', expression: `(${a} + ${b}) × ${c} → □ × ${c}` },
          subSteps: [
            step(`先算括號：${a} + ${b} = ?`, `Brackets first: ${a} + ${b} = ?`, a + b),
            step(`再算 ${a + b} × ${c} = ?`, `Then calculate ${a + b} × ${c} = ?`, product)
          ],
          exp: { zh: `先算括號 ${a}+${b}=${a + b}，再乘 ${c} 得 ${product}。`, en: `First ${a}+${b}=${a + b}, then multiply by ${c}: ${product}.` }
        });
      }
      const divisor = rnd(2, 8), quotient = rnd(4, 14), subtrahend = rnd(1, quotient - 1);
      const dividend = quotient * divisor, answer = quotient - subtrahend;
      return mixedQuestion({
        subType: 'm8_mix_bracket',
        zh: `計算：(${dividend} - ${subtrahend * divisor}) ÷ ${divisor} = ?`,
        en: `Calculate: (${dividend} - ${subtrahend * divisor}) ÷ ${divisor} = ?`,
        answer, distractors: [quotient, answer + 1, dividend / divisor],
        keywords: translated(`小括號 ${dividend} - ${subtrahend * divisor}`, `brackets ${dividend} - ${subtrahend * divisor}`),
        visual: { type: 'equation-skeleton', expression: `(${dividend} - ${subtrahend * divisor}) ÷ ${divisor} → □ ÷ ${divisor}` },
        subSteps: [
          step(`先算括號：${dividend} - ${subtrahend * divisor} = ?`, `Brackets first: ${dividend} - ${subtrahend * divisor} = ?`, dividend - subtrahend * divisor),
          step(`再算 ${dividend - subtrahend * divisor} ÷ ${divisor} = ?`, `Then calculate ${dividend - subtrahend * divisor} ÷ ${divisor} = ?`, answer)
        ],
        exp: { zh: `先算括號 ${dividend}-${subtrahend * divisor}=${dividend - subtrahend * divisor}，再除以 ${divisor} 得 ${answer}。`, en: `First ${dividend}-${subtrahend * divisor}=${dividend - subtrahend * divisor}, then divide by ${divisor}: ${answer}.` }
      });
    }
    if (Math.random() < 0.5) {
      const divisor = rnd(2, 8), each = rnd(5, 18);
      const share = divisor * each, extra = rnd(2, 20), answer = share + extra;
      return mixedQuestion({
        subType: 'm8_mix_word',
        zh: `每盒有 ${divisor} 枝筆，買了 ${each} 盒後再多買 ${extra} 枝，共有多少枝筆？`,
        en: `There are ${divisor} pens in each box. ${each} boxes and ${extra} extra pens make how many pens?`,
        answer, distractors: [divisor + each + extra, share, answer + divisor],
        keywords: translated(`每盒 ${divisor} 枝`, `each box ${divisor}`,),
        visual: { type: 'bar-model', labels: [`${each} × ${divisor}`, `+ ${extra}`, '□'] },
        subSteps: [
          step(`先算 ${each} 盒共有多少枝：${each} × ${divisor} = ?`, `Find pens in ${each} boxes: ${each} × ${divisor} = ?`, share),
          step(`再加上 ${extra} 枝：${share} + ${extra} = ?`, `Add ${extra} extra pens: ${share} + ${extra} = ?`, answer)
        ],
        exp: { zh: `先算 ${each}×${divisor}=${share} 枝，再加 ${extra} 枝，共 ${answer} 枝。`, en: `First ${each}×${divisor}=${share}, then add ${extra}: ${answer} pens.` }
      });
    }
    const divisor = rnd(2, 8), groups = rnd(4, 12), total = divisor * groups, taken = rnd(1, groups - 1);
    const answer = groups - taken;
    return mixedQuestion({
      subType: 'm8_mix_word',
      zh: `${total} 張貼紙平均分給 ${divisor} 位同學，其中一人送出 ${taken} 張，他還有多少張？`,
      en: `${total} stickers are shared equally among ${divisor} students. One gives away ${taken}. How many remain?`,
      answer, distractors: [total - taken, groups, answer + divisor],
      keywords: translated(`平均分給 ${divisor} 位`, `shared equally among ${divisor}`),
      visual: { type: 'bar-model', labels: [`${total} ÷ ${divisor}`, `− ${taken}`, '□'] },
      subSteps: [
        step(`先算每人分得多少張：${total} ÷ ${divisor} = ?`, `Find stickers per student: ${total} ÷ ${divisor} = ?`, groups),
        step(`再減去送出的 ${taken} 張：${groups} - ${taken} = ?`, `Subtract the ${taken} given away: ${groups} - ${taken} = ?`, answer)
      ],
      exp: { zh: `先算 ${total}÷${divisor}=${groups} 張，再減 ${taken} 張，餘下 ${answer} 張。`, en: `First ${total}÷${divisor}=${groups}, then subtract ${taken}: ${answer} stickers remain.` }
    });
  },

  m11() {
    const mode = rnd(0, 2);
    if (mode === 0) {
      const whole = rnd(1, 8), tenths = rnd(0, 9), hundredths = rnd(0, 9);
      const value = `${whole}.${tenths}${hundredths}`;
      const askTenths = Math.random() < 0.5;
      const digit = askTenths ? tenths : hundredths;
      const place = askTenths ? '十分位' : '百分位';
      const placeEn = askTenths ? 'tenths' : 'hundredths';
      const answer = String(digit);
      return mixedQuestion({
        subType: 'm11_dec_place',
        zh: `小數 ${value} 中，${place}上的數字是多少？`,
        en: `In ${value}, what digit is in the ${placeEn} place?`,
        answer, distractors: [String((digit + 1) % 10), String((digit + 3) % 10), String((digit + 7) % 10)],
        keywords: translated(`${value} ${place}`, `${value} ${placeEn} place`),
        visual: { type: 'place-value-chart', values: [String(whole), String(tenths), String(hundredths)] },
        subSteps: [
          step(`先看小數點右邊第 1 位是十分位；${value} 的十分位數字是？`, `The 1st digit after the decimal point is tenths. In ${value}, which digit is it?`, tenths),
          step(`再看第 2 位是百分位；${value} 的百分位數字是？`, `The 2nd digit after the decimal point is hundredths. Which digit is it?`, hundredths)
        ],
        exp: { zh: `${value} 的十分位是 ${tenths}，百分位是 ${hundredths}。`, en: `In ${value}, the tenths digit is ${tenths} and the hundredths digit is ${hundredths}.` }
      });
    }
    if (mode === 1) {
      const denominator = pick([10, 100]);
      const numerator = rnd(1, denominator - 1);
      const decimal = denominator === 10 ? `0.${numerator}` : `0.${String(numerator).padStart(2, '0')}`;
      const fractionFirst = Math.random() < 0.5;
      const divisor = greatestCommonDivisor(numerator, denominator);
      const simplifiedNumerator = numerator / divisor;
      const simplifiedDenominator = denominator / divisor;
      const answer = `${simplifiedNumerator}/${simplifiedDenominator}`;
      if (fractionFirst) {
        const fraction = `${numerator}/${denominator}`;
        const decimalAnswer = Number(numerator / denominator).toFixed(denominator === 10 ? 1 : 2);
        const decimalOptions = options(decimalAnswer, [
          Number(decimalAnswer) + (denominator === 10 ? 0.1 : 0.01),
          Math.max(0, Number(decimalAnswer) - (denominator === 10 ? 0.1 : 0.01)),
          Number(decimalAnswer) + (denominator === 10 ? 0.2 : 0.02)
        ]);
        return {
          subType: 'm11_dec_convert',
          q: translated(`把分數 ${fraction} 化成小數。`, `Convert the fraction ${fraction} to a decimal.`),
          keywords: translated(`${fraction} 小數`, `${fraction} decimal`),
          ...decimalOptions, numAns: null,
          exp: translated(`${fraction} 表示 ${numerator} ÷ ${denominator} = ${decimalAnswer}。`, `${fraction} means ${numerator} ÷ ${denominator} = ${decimalAnswer}.`),
          scaffold: {
            step1Hint: translated('分母是 10 或 100；想一想小數點後要有幾位。', 'The denominator is 10 or 100; decide how many decimal places are needed.'),
            visual: { type: 'fraction-bar', parts: denominator, filled: numerator },
            subSteps: [
              step(`分數 ${fraction} 的分母是 ${denominator}，小數點後有幾位？`, `The denominator of ${fraction} is ${denominator}. How many decimal places?`, denominator === 10 ? 1 : 2),
              step(`把 ${fraction} 化成小數。`, `Write ${fraction} as a decimal.`, decimalAnswer)
            ]
          }
        };
      }
      const wrongValues = [
        `${numerator}/${denominator * 10}`,
        `${numerator + 1}/${denominator}`,
        `${numerator * 10}/${denominator}`
      ];
      const opts = shuffle([answer, ...wrongValues])
        .map(value => ({ zh: value, en: value, v: value }));
      const ansIdx = opts.findIndex(option => option.v === answer);
      return {
        subType: 'm11_dec_convert',
        q: translated(`把小數 ${decimal} 化成最簡分數。`, `Convert ${decimal} to a fraction in simplest form.`),
        keywords: translated(`${decimal} 分數 最簡`, `${decimal} fraction simplest form`),
        opts, ansIdx, answer: answer, numAns: null,
        exp: translated(`${decimal} = ${numerator}/${denominator}${answer !== `${numerator}/${denominator}` ? ` = ${answer}` : ''}。`, `${decimal} = ${numerator}/${denominator}${answer !== `${numerator}/${denominator}` ? ` = ${answer}` : ''}.`),
        scaffold: {
          step1Hint: translated('小數點後有幾位，就先看分母是 10 還是 100。', 'Use 10 or 100 as the denominator, based on the number of decimal places.'),
          visual: { type: 'fraction-bar', parts: denominator, filled: numerator },
          subSteps: [
            step(`把 ${decimal} 寫成分母 ${denominator} 的分數：分子是多少？`, `Write ${decimal} over ${denominator}: what is the numerator?`, numerator),
            step(`把 ${numerator}/${denominator} 約成最簡分數。`, `Simplify ${numerator}/${denominator} to its simplest form.`, answer)
          ]
        }
      };
    }
    const numbers = shuffle([
      `0.${rnd(1, 9)}${rnd(0, 9)}`,
      `0.${rnd(1, 9)}${rnd(0, 9)}`,
      `0.${rnd(1, 9)}${rnd(0, 9)}`,
      `0.${rnd(1, 9)}${rnd(0, 9)}`
    ]);
    const uniqueNumbers = [...new Set(numbers)];
    while (uniqueNumbers.length < 4) {
      const candidate = `0.${rnd(1, 9)}${rnd(0, 9)}`;
      if (!uniqueNumbers.includes(candidate)) uniqueNumbers.push(candidate);
    }
    const sorted = uniqueNumbers.slice().sort((a, b) => Number(a) - Number(b));
    const askLargest = Math.random() < 0.5;
    const ordered = askLargest ? sorted : sorted.slice().reverse();
    const opts = ordered.map(value => ({ zh: value, en: value, v: value }));
    const answer = askLargest ? sorted[3] : sorted[0];
    return {
      subType: 'm11_dec_compare',
      q: translated(`以下哪個小數${askLargest ? '最大' : '最小'}？`, `Which decimal is the ${askLargest ? 'largest' : 'smallest'}?`),
      keywords: translated(`小數 ${askLargest ? '最大' : '最小'} 比較`, `decimal ${askLargest ? 'largest' : 'smallest'} compare`),
      opts, ansIdx: opts.findIndex(option => option.v === answer), answer, numAns: null,
      exp: translated(`先比較十分位，再比較百分位；${answer} 是${askLargest ? '最大' : '最小'}的小數。`, `Compare tenths first, then hundredths. ${answer} is the ${askLargest ? 'largest' : 'smallest'} decimal.`),
      scaffold: {
        step1Hint: translated('先把小數點對齊，比較十分位；相同時再比較百分位。', 'Line up the decimal points and compare tenths first, then hundredths.'),
        visual: { type: 'place-value-chart', values: [null, '□', '□'] },
        subSteps: [
          step(`比較選項的十分位，${askLargest ? '最大' : '最小'}的十分位數字是多少？`, `Compare the tenths digits. What is the ${askLargest ? 'largest' : 'smallest'} tenths digit?`, String(Math[askLargest ? 'max' : 'min'](...uniqueNumbers.map(value => Number(value[2]))))),
          step(`十分位相同時比較百分位；正確小數是？`, `If tenths are equal, compare hundredths. Which decimal is correct?`, answer)
        ]
      }
    };
  }
};

const keywordPatterns = {
  zh: /計算|小數|分數|十分位|百分位|括號|乘法|除法|平均|最多|最少|最大|最小|比較|位|每|共|相差|加|減|乘|除|整除|多少|多少張|多少枝|數字|(?:\d+(?:\.\d+)?(?:\s*[×÷+\-=]\s*\d+(?:\.\d+)?)?)/g,
  en: /\b(?:calculate|decimal|fraction|tenths|hundredths|brackets|multiply|multiplication|divide|division|average|largest|smallest|compare|each|total|difference|how many|how much|equal|share|pens|stickers|books|students|apples|oranges|(?:\d+(?:\.\d+)?(?:\s*[×÷+\-=]\s*\d+(?:\.\d+)?)?))\b/gi
};

function keywordsFor(question) {
  const result = [];
  for (const lang of ['zh', 'en']) {
    const stem = String(question.q?.[lang] || '');
    result.push([...new Set(stem.match(keywordPatterns[lang]) || [])]);
  }
  if (!result[0].length && question.q?.zh) result[0].push(String(question.q.zh).slice(0, 4));
  if (!result[1].length && question.q?.en) result[1].push(String(question.q.en).split(/\s+/).slice(0, 3).join(' '));
  const count = Math.max(result[0].length, result[1].length);
  return Array.from({ length: count }, (_, index) => ({
    zh: result[0][index] || '',
    en: result[1][index] || ''
  })).filter(item => item.zh || item.en);
}

export function standardizeScaffold(question, modId, firstStepHint) {
  const answer = question.numAns ?? question.opts?.[question.ansIdx]?.v ?? question.opts?.[question.ansIdx]?.zh ?? question.answer?.v ?? question.answer?.zh ?? question.answer ?? '';
  const stem = String(question.q?.zh || '');
  const arithmetic = stem.match(/(\d+(?:\.\d+)?)\s*([×÷+\-])\s*(\d+(?:\.\d+)?)/);
  let visual = { type: 'equation-skeleton', expression: arithmetic ? `${arithmetic[0]} → □` : '□' };
  if (modId === 'm9') visual = {
    type: 'bar-model',
    labels: [
      { zh: '項目數量', en: 'Item amount' },
      { zh: '每格數值', en: 'Value per unit' },
      { zh: '總數', en: 'Total' }
    ]
  };
  if (modId === 'm11' && question.subType === 'm11_dec_place') {
    const value = stem.match(/\d+\.\d+/)?.[0] || '0.00';
    visual = { type: 'place-value-chart', values: [value.split('.')[0], value.split('.')[1]?.[0], value.split('.')[1]?.[1]] };
  }
  const existing = question.scaffold || {};
  const subSteps = Array.isArray(existing.subSteps) && existing.subSteps.length
    ? existing.subSteps
    : [{ prompt: translated('完成這道題目，答案是多少？', 'Solve the question. What is the answer?'), answer: String(answer) }];
  return {
    ...question,
    keywords: Array.isArray(question.keywords) && question.keywords.length
      ? question.keywords
      : (question.keywords && (question.keywords.zh || question.keywords.en)
        ? [question.keywords]
        : keywordsFor(question)),
    scaffold: {
      step1Hint: existing.step1Hint || firstStepHint || translated('先圈出題目中的數字和關鍵字，想一想應先做哪一步。', 'Identify the numbers and key words, then decide what to do first.'),
      visual: existing.visual || visual,
      subSteps
    }
  };
}

export { GEN_EXTRA };
