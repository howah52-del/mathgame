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
const numberModules = new Set(['m1', 'm2', 'm6', 'm7', 'm8', 'm10', 'm11']);

function numberValues(text) {
  return (String(text || '').match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
}

function groupedBar(label, total, groupSize, groupCount, remainder = 0) {
  return {
    type: 'bar-model',
    model: 'groups',
    bars: [{ label: String(label), total, groupSize, groupCount, remainder }],
    caption: translated('每一格代表相同數量；餘數另列。', 'Each section is an equal-sized group; any remainder is shown separately.')
  };
}

function partsBar(parts, total, caption) {
  return {
    type: 'bar-model',
    model: 'part-whole',
    bars: [{ label: '', total, segments: parts.map(value => ({ label: String(value), value: Math.abs(Number(value)) })) }],
    caption: translated(caption[0], caption[1])
  };
}

function factorBar(number) {
  const factors = Array.from({ length: Math.max(0, Math.floor(number)) }, (_, index) => index + 1)
    .filter(factor => number % factor === 0);
  return {
    type: 'bar-model',
    model: 'factor-list',
    bars: [{ label: String(number), values: factors }],
    caption: translated('每格列出一個因數；配對因數的乘積等於整體。', 'Each section is a factor; paired factors multiply to make the whole.')
  };
}

function numberBarModel(question, modId, answer) {
  const stem = String(question.q?.zh || '');
  const values = numberValues(stem);
  const subtype = question.subType || '';
  const answerNumber = Number(answer);
  const options = (question.opts || []).map(option => Number(option.v)).filter(Number.isFinite);

  if (modId === 'm1' && values.length >= 2) {
    if (subtype === 'm1_est') {
      const first = Math.round(values[0] / 10) * 10;
      const second = Math.round(values[1] / 10) * 10;
      return groupedBar(`${first} × ${second}`, first * second, first, second, 0);
    }
    if (subtype === 'm1_smart') {
      const split = question.exp?.zh?.match(/拆成\s*(\d+)\s*×\s*(\d+)/);
      if (split) {
        const groupSize = values[0] * Number(split[1]);
        const groupCount = Number(split[2]);
        return {
          ...groupedBar(`(${values[0]} × ${split[1]}) × ${groupCount}`, answerNumber, groupSize, groupCount),
          caption: translated('先把一個因數配成整十或整百，再計算相同大小的組。', 'Pair one factor to make tens or hundreds, then count equal groups.')
        };
      }
    }
    if (subtype === 'm1_assoc' && values.length >= 3) {
      const groupSize = values[0] * values[2];
      return groupedBar(`${values[0]} × ${values[1]} × ${values[2]}`, answerNumber, groupSize, values[1]);
    }
    return groupedBar(`${values[0]} × ${values[1]}`, answerNumber, values[0], values[1]);
  }

  if (modId === 'm2') {
    if (['m2_div2510', 'm2_div3', 'm2_divrange'].includes(subtype) && options.length) {
      const divisibilityHint = subtype === 'm2_div3'
        ? translated('判斷 3 的倍數：把各位數字相加，再檢查總和。', 'For divisibility by 3, add the digits and check the digit sum.')
        : subtype === 'm2_div2510'
          ? translated('比較各選項的數值，留意個位數所提供的整除線索。', 'Compare the values and use the final digit as a divisibility clue.')
          : translated('把各選項放在同一數值尺度上比較。', 'Compare each choice on the same number scale.');
      return {
        type: 'bar-model',
        model: 'compare',
        bars: options.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
        caption: divisibilityHint
      };
    }

    let total, groupSize, groupCount, remainder = 0;
    if (subtype === 'm2_inv' && values.length >= 3) {
      [groupSize, groupCount, remainder] = values;
      total = Number(answer);
    } else if (subtype === 'm2_bus' && values.length >= 2) {
      [total, groupSize] = values;
      groupCount = Math.floor(total / groupSize);
      remainder = total % groupSize;
    } else if (subtype === 'm2_crayon' && values.length >= 2) {
      [groupSize, total] = values;
      groupCount = Math.floor(total / groupSize);
      remainder = total % groupSize;
    } else if (values.length >= 2) {
      [total, groupSize] = values;
      const remainderMatch = String(answer).match(/(\d+)\D+(\d+)/);
      groupCount = remainderMatch ? Number(remainderMatch[1]) : answerNumber;
      remainder = remainderMatch ? Number(remainderMatch[2]) : total % groupSize;
    }
    if (Number.isFinite(total) && Number.isFinite(groupSize) && groupSize > 0 && Number.isFinite(groupCount)) {
      return {
        ...groupedBar(`${total} ÷ ${groupSize}`, total, groupSize, groupCount, remainder),
        caption: subtype === 'm2_bus'
          ? translated('每輛車載相同人數；未滿一車的人仍需另一輛車。', 'Each bus carries an equal group; any remaining people need another bus.')
          : subtype === 'm2_crayon'
            ? translated('把總金額分成每盒相同價錢的組，剩餘金額不足以再買一盒。', 'Split the money into equal-price boxes; the remainder is not enough for another box.')
            : translated('把被除數分成相同大小的組，餘數小於除數。', 'Partition the dividend into equal groups; the remainder is smaller than the divisor.')
      };
    }
  }

  if (modId === 'm6' && values.length) {
    const number = subtype === 'm6_revfac' ? Math.max(...values) : values[0];
    if (subtype === 'm6_faccount' || subtype === 'm6_revfac') return factorBar(number);
    if (subtype === 'm6_nthmul' && values.length >= 2) {
      return groupedBar(`${values[1]} × ${values[0]}`, answerNumber, values[0], values[1]);
    }
    if (subtype === 'm6_isfac' && answerNumber > 0 && number % answerNumber === 0) {
      return groupedBar(String(number), number, answerNumber, number / answerNumber);
    }
    if (subtype === 'm6_dual' && answerNumber > 0
      && answerNumber % values[0] === 0 && values[1] % answerNumber === 0) {
      return {
        type: 'bar-model',
        model: 'groups',
        bars: [
          { label: String(answerNumber), total: answerNumber, groupSize: values[0], groupCount: answerNumber / values[0] },
          { label: String(values[1]), total: values[1], groupSize: answerNumber, groupCount: values[1] / answerNumber }
        ],
        caption: translated('答案先是第一個數的倍數，再是第二個數的因數。', 'The answer is a multiple of the first number and a factor of the second.')
      };
    }
    if (subtype === 'm6_self') return groupedBar(String(number), number, number, 1);
    return factorBar(number);
  }

  if (modId === 'm7' && values.length >= 2) {
    const [first, second] = subtype === 'm7_range_cm' ? values.slice(2, 4) : values;
    const answerValue = Number(answer);
    if (subtype === 'm7_hcf' || subtype === 'm7_cfcount' || (subtype === 'm7_word' && question.exp?.en?.includes('H.C.F.'))) {
      const hcf = greatestCommonDivisor(first, second);
      if (subtype === 'm7_cfcount') {
        const commonFactors = Array.from({ length: hcf }, (_, index) => index + 1).filter(value => hcf % value === 0);
        return {
          type: 'bar-model',
          model: 'factor-list',
          bars: [
            { label: String(first), values: Array.from({ length: first }, (_, index) => index + 1).filter(value => first % value === 0), commonValues: commonFactors },
            { label: String(second), values: Array.from({ length: second }, (_, index) => index + 1).filter(value => second % value === 0), commonValues: commonFactors }
          ],
          caption: translated('找出兩行都有的因數，再數共有多少個。', 'Find the factors present in both rows, then count them.')
        };
      }
      return {
        type: 'bar-model',
        model: 'groups',
        bars: [
          { label: String(first), total: first, groupSize: hcf, groupCount: first / hcf },
          { label: String(second), total: second, groupSize: hcf, groupCount: second / hcf }
        ],
        caption: translated('兩條棒都能分成同樣大小的最大組；每組大小是最大公因數。', 'Both bars split into the same largest equal groups; the group size is the HCF.')
      };
    }
    const commonMultiple = Number.isFinite(answerValue) && answerValue > 0 ? answerValue : first * second;
    return {
      type: 'bar-model',
      model: 'groups',
      bars: [
        { label: String(first), total: commonMultiple, groupSize: first, groupCount: commonMultiple / first },
        { label: String(second), total: commonMultiple, groupSize: second, groupCount: commonMultiple / second }
      ],
      caption: subtype === 'm7_nthcm'
        ? translated('兩條棒的共同終點按公倍數次序排列；所求是指定的第幾個共同終點。', 'The shared endpoints are common multiples; identify the requested one in order.')
        : subtype === 'm7_range_cm'
          ? translated('兩條棒的共同終點代表公倍數，再檢查它是否落在指定範圍內。', 'Shared endpoints are common multiples; check which one lies in the given range.')
          : translated('兩條棒從同一長度開始；第一個共同終點是最小公倍數。', 'Both bars end at the same length; the first shared endpoint is the LCM.')
    };
  }

  if (modId === 'm8' && subtype === 'm8_mix_bracket' && values.length >= 3) {
    const intermediate = Number(question.scaffold?.subSteps?.[0]?.answer);
    if (stem.includes('×')) {
      const groupSize = stem.includes('+') ? values[0] + values[1] : values[1] - values[2];
      const groupCount = stem.includes('+') ? values[2] : values[0];
      if (groupSize > 0 && groupCount > 0) {
        return groupedBar(`${groupSize} × ${groupCount}`, answerNumber, groupSize, groupCount);
      }
    }
    if (stem.includes('÷') && Number.isFinite(intermediate) && values.at(-1) > 0) {
      return groupedBar(`${intermediate} ÷ ${values.at(-1)}`, intermediate, answerNumber, values.at(-1));
    }
  }

  if (modId === 'm8' && subtype === 'm8_mix_word' && values.length >= 3) {
    const [first, second, third] = values;
    if (stem.includes('每盒')) {
      const boxedItems = first * second;
      return partsBar([boxedItems, third], answerNumber, ['盒內物品和額外物品合成總數。', 'Items in the boxes and the extra items make the total.']);
    }
    const each = Math.floor(first / second);
    return partsBar([answerNumber, third], each, ['每人的份量再分成送出的和剩下的。', 'Each person’s share is split into the amount given away and the amount left.']);
  }

  if (modId === 'm8' && Array.isArray(question.scaffold?.subSteps)) {
    const intermediate = Number(question.scaffold.subSteps[0]?.answer);
    const operation = stem.match(/\s([+\-])\s/);
    const lastValue = values.at(-1);
    if (Number.isFinite(intermediate) && Number.isFinite(lastValue) && operation) {
      if (operation[1] === '+') {
        return partsBar([intermediate, lastValue], answerNumber, ['先完成的運算和剩餘部分合成整體。', 'The first result and the remaining part make the whole.']);
      }
      return partsBar([answerNumber, lastValue], intermediate, ['從整體扣去部分，剩下的就是答案。', 'Subtract the known part from the whole to find the remainder.']);
    }
  }

  if (modId === 'm10' && values.length) {
    if (subtype === 'm10_change' && stem.includes('糖果') && values.length >= 3) {
      const each = Math.floor(values[0] / values[1]);
      return partsBar([answerNumber, values[2]], each, ['每人的份量再分成吃掉的和剩下的。', 'Each person’s share is split into the amount eaten and the amount left.']);
    }
    if (subtype === 'm10_change' && values.length >= 3) {
      const spent = values[0] * values[1];
      return partsBar([spent, answerNumber], values[2], ['付出的金額由購物總額和找續組成。', 'The amount paid is made up of the purchase cost and the change.']);
    }
    if (subtype === 'm10_twoprod' && values.length >= 4) {
      const firstProduct = values[0] * values[1];
      const secondProduct = values[2] * values[3];
      const subtract = stem.includes(' - ');
      return subtract
        ? partsBar([answerNumber, secondProduct], firstProduct, ['從第一個乘積扣去第二個乘積。', 'Subtract the second product from the first product.'])
        : partsBar([firstProduct, secondProduct], answerNumber, ['兩個乘積合成整體。', 'The two products combine to make the whole.']);
    }
    if (subtype === 'm10_paren' && values.length >= 3) {
      const bracket = stem.match(/\((\d+)\s*([+\-])\s*(\d+)\)\s*([×÷])\s*(\d+)/);
      const leftProduct = stem.match(/(\d+)\s*×\s*\((\d+)\s*-\s*(\d+)\)/);
      if (bracket) {
        const [, first, operation, second, outerOperation, finalValue] = bracket;
        const a = Number(first), b = Number(second), c = Number(finalValue);
        const inside = operation === '+' ? a + b : a - b;
        if (outerOperation === '×') return groupedBar(`${inside} × ${c}`, answerNumber, inside, c);
        return groupedBar(`${inside} ÷ ${c}`, inside, answerNumber, c);
      }
      if (leftProduct) {
        const [, multiplier, minuend, subtrahend] = leftProduct;
        return groupedBar(`${Number(minuend) - Number(subtrahend)} × ${multiplier}`, answerNumber, Number(minuend) - Number(subtrahend), Number(multiplier));
      }
    }
    if (subtype === 'm10_muldiv' && values.length >= 3) {
      const quotient = values[0] / values[1];
      return groupedBar(`${quotient} × ${values[2]}`, answerNumber, quotient, values[2]);
    }
    if (subtype === 'm10_order' && values.length >= 3) {
      const expression = stem.match(/(\d+)\s*([+\-])\s*(\d+)\s*([×÷])\s*(\d+)/)
        || stem.match(/(\d+)\s*([×÷])\s*(\d+)\s*([+\-])\s*(\d+)/);
      if (expression) {
        const [, first, firstOp, second, secondOp, third] = expression;
        const a = Number(first), b = Number(second), c = Number(third);
        if (/[×÷]/.test(firstOp)) {
          const firstResult = firstOp === '×' ? a * b : a / b;
          if (secondOp === '+') return partsBar([firstResult, c], answerNumber, ['先完成乘除，再把兩部分合成整體。', 'Complete multiplication or division first, then combine the parts.']);
          return partsBar([answerNumber, c], firstResult, ['先完成除法，再從整體扣去另一部分。', 'Complete division first, then subtract the other part from the whole.']);
        }
        const product = secondOp === '×' ? b * c : b / c;
        if (firstOp === '+') return partsBar([a, product], answerNumber, ['乘除部分和另一部分合成整體。', 'The multiplication or division result and the other part make the whole.']);
        return partsBar([answerNumber, product], a, ['從整體扣去乘除部分，找出剩餘部分。', 'Subtract the multiplication or division part from the whole.']);
      }
    }
    if (values.length >= 3 && /[×÷]/.test(stem)) {
      const match = stem.match(/(\d+)\s*([×÷+\-])\s*(\d+)\s*([×÷+\-])\s*(\d+)/);
      if (match) {
        const [, first, firstOp, second, secondOp, third] = match;
        const a = Number(first), b = Number(second), c = Number(third);
        const intermediate = firstOp === '×' ? a * b : firstOp === '÷' ? a / b : firstOp === '+' ? a + b : a - b;
        if (secondOp === '+') return partsBar([intermediate, c], answerNumber, ['先算的一部分和另一部分合成整體。', 'The first calculated part and the remaining part make the whole.']);
        if (secondOp === '-') return partsBar([answerNumber, c], intermediate, ['從先算出的整體扣去已知部分。', 'Subtract the known part from the first calculated whole.']);
        if (secondOp === '×') return groupedBar(`${intermediate} × ${c}`, answerNumber, intermediate, c);
        if (secondOp === '÷' && c > 0) return groupedBar(`${intermediate} ÷ ${c}`, intermediate, answerNumber, c);
      }
    }
  }

  if (modId === 'm11') {
    if (subtype === 'm11_dec_place') {
      const value = stem.match(/\d+\.\d+/)?.[0] || '0.00';
      const [ones, decimal = ''] = value.split('.');
      return {
        type: 'bar-model',
        model: 'place-value',
        bars: [
          { label: ones, place: translated('個位', 'ones') },
          { label: decimal[0] || '0', place: translated('十分位', 'tenths') },
          { label: decimal[1] || '0', place: translated('百分位', 'hundredths') }
        ],
        caption: translated('小數點左邊是個位，右邊依次是十分位和百分位。', 'To the right of the decimal point are tenths, then hundredths.')
      };
    }
    if (subtype === 'm11_dec_convert') {
      const fraction = stem.match(/(\d+)\s*\/\s*(\d+)/);
      const decimal = stem.match(/\d+\.\d+/);
      let numerator = fraction ? Number(fraction[1]) : 0;
      let denominator = fraction ? Number(fraction[2]) : 100;
      if (!fraction && decimal) {
        const digits = decimal[0].split('.')[1].length;
        denominator = 10 ** digits;
        numerator = Math.round(Number(decimal[0]) * denominator);
      }
      return {
        type: 'bar-model',
        model: 'fraction',
        numerator: Math.max(0, numerator),
        denominator: Math.max(1, denominator),
        caption: translated('整條棒代表 1；等分後，著色部分表示分子。', 'The whole bar is 1; equal sections show the denominator and the shaded part shows the numerator.')
      };
    }
    if (subtype === 'm11_dec_compare' && options.length) {
      return {
        type: 'bar-model',
        model: 'compare',
        bars: options.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
        caption: translated('把小數放在相同刻度上，棒越長代表數值越大。', 'Place decimals on the same scale; a longer bar represents a greater value.')
      };
    }
  }

  const fallback = options.length ? options : values.slice(0, 4);
  return {
    type: 'bar-model',
    model: 'compare',
    bars: fallback.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
    caption: translated('比較各數量的大小和關係，再按題目要求作答。', 'Compare the quantities and their relationships before answering.')
  };
}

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
  let customSteps = null;
  const isHcfQuestion = modId === 'm7' && (
    question.subType === 'm7_hcf'
    || question.subType === 'm7_cfcount'
    || (question.subType === 'm7_word' && question.exp?.en?.includes('H.C.F.'))
  );
  if (isHcfQuestion) {
    const [first, second] = (stem.match(/\d+/g) || []).slice(0, 2).map(Number);
    if (Number.isInteger(first) && Number.isInteger(second)) {
      const factorsOf = value => Array.from({ length: value }, (_, index) => index + 1)
        .filter(factor => value % factor === 0);
      const firstFactors = factorsOf(first);
      const secondFactors = factorsOf(second);
      const commonFactors = firstFactors.filter(factor => secondFactors.includes(factor));
      visual = {
        type: 'factor-lists',
        numbers: [
          { value: first, factors: firstFactors },
          { value: second, factors: secondFactors }
        ],
        commonFactors
      };
      const commonFactorList = commonFactors.join(', ');
      const hcf = commonFactors.at(-1);
      const steps = [
        step(`列出 ${first} 的所有因數（用逗號分隔）。`, `List all factors of ${first} (comma-separated).`, firstFactors.join(', ')),
        step(`哪些因數同時整除 ${first} 和 ${second}？（用逗號分隔。）`, `Which factors divide both ${first} and ${second}? (Comma-separated.)`, commonFactorList)
      ];
      if (question.subType === 'm7_cfcount') {
        steps.push(step(`共有多少個共同因數？`, `How many common factors are there?`, commonFactors.length));
      } else if (question.subType === 'm7_word') {
        steps.push(step(`最多可分成多少個禮袋？`, `What is the greatest number of gift bags?`, hcf));
      } else {
        steps.push(step(`最大的共同因數是多少？`, `What is the greatest common factor?`, hcf));
      }
      customSteps = steps;
    }
  }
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
  const subSteps = customSteps || (Array.isArray(existing.subSteps) && existing.subSteps.length
    ? existing.subSteps
    : [{ prompt: translated('完成這道題目，答案是多少？', 'Solve the question. What is the answer?'), answer: String(answer) }]);
  const scaffoldVisual = numberModules.has(modId)
    ? numberBarModel(question, modId, answer)
    : customSteps ? visual : existing.visual || visual;
  return {
    ...question,
    keywords: Array.isArray(question.keywords) && question.keywords.length
      ? question.keywords
      : (question.keywords && (question.keywords.zh || question.keywords.en)
        ? [question.keywords]
        : keywordsFor(question)),
    scaffold: {
      step1Hint: existing.step1Hint || firstStepHint || translated('先圈出題目中的數字和關鍵字，想一想應先做哪一步。', 'Identify the numbers and key words, then decide what to do first.'),
      visual: scaffoldVisual,
      subSteps
    }
  };
}

export { GEN_EXTRA };
