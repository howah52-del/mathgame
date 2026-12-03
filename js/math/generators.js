/* =========================================================================
 * 7. HK P4 8-MODULE QUESTION GENERATORS + SUBTYPE MATCHING + HINTS
 * ========================================================================= */
import { GEN_EXTRA, standardizeScaffold } from './gen-number-extra.js';
import { GEN_SPACE } from './gen-space-measure.js';
import { GEN_DATA } from './gen-data.js';
import { pick, randInt, shuffle } from './random-tools.js';

export { pick, randInt, shuffle };
export const rnd = randInt;
export const shuf = shuffle;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);
const bi = (zh, en) => ({ zh, en });

function scaffoldStep(zh, en, answer, acceptedAnswers = []) {
  return {
    prompt: bi(zh, en),
    answer: String(answer),
    ...(acceptedAnswers.length ? { acceptedAnswers } : {})
  };
}

function m4Scaffold(subType, answer) {
  const guides = {
    m4_sq_diag: {
      hint: bi('沿紅色對角線看兩邊；先數一數剪開後每一塊的邊數。', 'Follow the red diagonal and count the sides in each piece.'),
      caption: bi('A、B 是剪開後的兩塊；留意每塊的直角和兩條相等的邊。', 'A and B are the two pieces. Check each piece for a right angle and two equal sides.'),
      parts: [{ label: 'A', x: 86, y: 70 }, { label: 'B', x: 114, y: 42 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 3],
        ['三角形有一個直角，另外兩條邊相等；「相等」用英文怎樣說？', 'A triangle has a right angle and two equal sides. What is the key property?', '相等', ['equal']]
      ],
      final: bi('兩塊各是甚麼三角形？', 'What type of triangle is each piece?')
    },
    m4_para_vert: {
      hint: bi('由紅線分左右兩塊，先數左邊的邊，再檢查右邊四邊形的平行邊和直角。', 'The red line makes a left and a right piece. Count the left piece sides, then check the right quadrilateral for parallel sides and right angles.'),
      caption: bi('A 是左邊三角形；B 是右邊四邊形。', 'A is the left triangle; B is the right quadrilateral.'),
      parts: [{ label: 'A', x: 49, y: 60 }, { label: 'B', x: 112, y: 53 }],
      steps: [
        ['左邊 A 有幾條邊？', 'How many sides does piece A have?', 3],
        ['右邊 B 有一組平行對邊和直角，叫甚麼梯形？', 'Piece B has one pair of parallel sides and right angles. What type of trapezium is it?', '直角梯形', ['right trapezium']]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?'),
      finalAccepted: ['直角梯形和直角三角形', 'Right trapezium & right triangle']
    },
    m4_trap_para: {
      hint: bi('沿紅線把梯形分成左右兩塊；先看右邊四邊形有幾組平行邊。', 'The red line divides the trapezium into left and right pieces. First check how many pairs of parallel sides the right quadrilateral has.'),
      caption: bi('A 是左邊三角形；B 的切線與右腰平行。', 'A is the left triangle; the cut line is parallel to the right sloping side of B.'),
      parts: [{ label: 'A', x: 59, y: 57 }, { label: 'B', x: 130, y: 54 }],
      steps: [
        ['左邊 A 有幾條邊？', 'How many sides does piece A have?', 3],
        ['B 的上下底平行，切線又與右腰平行；B 有幾組平行對邊？', 'B has parallel top and bottom edges, and its cut is parallel to the other side. How many pairs of parallel sides?', 2]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?'),
      finalAccepted: ['平行四邊形和三角形', 'Parallelogram & triangle']
    },
    m4_eqtri_join: {
      hint: bi('兩個等邊三角形沿一條邊拼合；先只看拼合後的外框。', 'Join the equilateral triangles along one side. Focus on the outside boundary.'),
      caption: bi('A、B 是兩塊三角形；中間共用的邊不屬於外框。', 'A and B are the two triangles. Their shared side is inside, not part of the outside boundary.'),
      parts: [{ label: 'A', x: 78, y: 56 }, { label: 'B', x: 122, y: 56 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['四條外邊都相等，但沒有直角；這種四邊形叫甚麼？', 'All four outside sides are equal, but there are no right angles. What is this quadrilateral called?', '菱形', ['rhombus']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_rect_corner: {
      hint: bi('只數剪去角後剩下的外框；新剪口會成為一條新邊。', 'Count the outside boundary after the corner is cut off. The cut creates a new side.'),
      caption: bi('A 標示剪角後剩下的圖形。', 'A marks the shape that remains after the corner is cut off.'),
      parts: [{ label: 'A', x: 89, y: 59 }],
      steps: [
        ['原本長方形有幾條邊？', 'How many sides did the rectangle have originally?', 4],
        ['剪去一個角後，外框比原來多幾條邊？', 'After one corner is cut off, how many extra sides are on the outline?', 1]
      ],
      final: bi('剩下的圖形共有幾條邊？', 'How many sides does the remaining shape have?')
    },
    m4_rtrap_join: {
      hint: bi('沿斜邊把兩個直角梯形拼合；先數拼合後外框的邊和角。', 'Join the two right trapeziums along their sloping sides. Count the outside edges and check the corners.'),
      caption: bi('A、B 是兩塊直角梯形；紅線是拼合後藏在內部的共用邊。', 'A and B are the two right trapeziums; the red shared side becomes an interior edge.'),
      parts: [{ label: 'A', x: 62, y: 51 }, { label: 'B', x: 140, y: 51 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['外框四個角都是直角；這種四邊形叫甚麼？', 'All four outside corners are right angles. What is this quadrilateral called?', '長方形', ['rectangle']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_para_diag: {
      hint: bi('找出平行四邊形的對角線，再觀察它把圖形分成幾塊。', 'Find the parallelogram diagonal and observe how many pieces it makes.'),
      caption: bi('A、B 是對角線兩旁的三角形；比較它們的形狀和大小。', 'A and B are the triangles on either side of the diagonal. Compare their shape and size.'),
      parts: [{ label: 'A', x: 80, y: 42 }, { label: 'B', x: 120, y: 70 }],
      steps: [
        ['對角線把平行四邊形分成幾個三角形？', 'How many triangles does the diagonal make?', 2],
        ['這兩個三角形的形狀和大小是否完全相同？', 'Are the two triangles exactly the same shape and size?', '相同', ['全等', 'yes', 'congruent']]
      ],
      final: bi('兩個三角形是甚麼關係？', 'What is the relationship between the two triangles?'),
      finalAccepted: ['兩個全等三角形', '兩個相同的三角形', 'Congruent triangles']
    },
    m4_rect_mid: {
      hint: bi('連接兩條長邊的中點後，沿紅線觀察左右兩塊；每塊有四條邊。', 'Join the midpoints of the longer sides. Follow the red line and inspect the left and right pieces.'),
      caption: bi('A、B 是左右兩塊；檢查每塊是否有四個直角。', 'A and B are the left and right pieces. Check whether each has four right angles.'),
      parts: [{ label: 'A', x: 64, y: 56 }, { label: 'B', x: 136, y: 56 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 4],
        ['每一塊的四個角都是直角；這種圖形叫甚麼？', 'Each piece has four right angles. What is this shape called?', '長方形', ['rectangle']]
      ],
      final: bi('兩塊各是甚麼圖形？', 'What shape is each piece?')
    },
    m4_tangram_2: {
      hint: bi('兩塊等腰直角三角形沿最長邊拼合；留意拼合後的外框。', 'Join the two right isosceles triangles along their longest sides and inspect the outside boundary.'),
      caption: bi('A、B 是兩塊三角形；拼合的最長邊變成內部邊。', 'A and B are the two triangles; their joined longest sides become an interior edge.'),
      parts: [{ label: 'A', x: 80, y: 54 }, { label: 'B', x: 120, y: 54 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['外框四邊相等，而且有四個直角；這是甚麼圖形？', 'The four outside sides are equal and there are four right angles. What shape is it?', '正方形', ['square']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_trap_mid: {
      hint: bi('紅色切線垂直連接上下底的中點；分別檢查左、右兩塊的邊和角。', 'The red cut joins the midpoints of the parallel bases at a right angle. Check the sides and angles of both pieces.'),
      caption: bi('A、B 是切線左右兩塊；各自有四條邊、兩個直角和一組平行邊。', 'A and B are the pieces on either side of the cut. Each has four sides, two right angles and one pair of parallel sides.'),
      parts: [{ label: 'A', x: 79, y: 57 }, { label: 'B', x: 121, y: 57 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 4],
        ['每一塊有兩個直角和一組平行邊，叫甚麼梯形？', 'Each piece has two right angles and one pair of parallel sides. What type of trapezium is it?', '直角梯形', ['right trapezium']]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?')
    }
  };
  const guide = guides[subType] || guides.m4_sq_diag;
  return {
    step1Hint: guide.hint,
    visual: { type: 'shape-split', caption: guide.caption, parts: guide.parts },
    subSteps: [
      ...guide.steps.map(([zh, en, value, accepted = []]) => scaffoldStep(zh, en, value, accepted)),
      scaffoldStep(guide.final.zh, guide.final.en, answer.zh, [answer.en, ...(guide.finalAccepted || [])])
    ]
  };
}

function m3ShapeScaffold(shape) {
  const guides = {
    sq: ['2', '四邊等長及四個直角', ['four equal sides and four right angles']],
    sq_tilt: ['2', '四邊等長及四個直角', ['four equal sides and four right angles']],
    rc: ['2', '四個直角和兩組相等的對邊', ['four right angles and equal opposite sides']],
    rh: ['2', '四邊等長', ['four equal sides']],
    pa: ['2', '兩組對邊分別平行及相等', ['two pairs of parallel and equal opposite sides']],
    tr: ['1', '只有一組對邊平行', ['only one pair of parallel sides']]
  };
  const [parallelPairs, clue, accepted] = guides[shape.id];
  return {
    step1Hint: bi(
      '先看每一組記號：相同箭嘴表示平行，相同短線表示邊長相等，小方格表示直角。',
      'Read the marks first: matching arrows show parallel sides, matching ticks show equal lengths, and small squares show right angles.'
    ),
    visual: {
      type: 'quadrilateral-analysis',
      svg: { zh: shape.svg, en: shape.svg },
      caption: shape.d,
      parallelPairs
    },
    subSteps: [
      scaffoldStep('圖中有幾組對邊平行？', 'How many pairs of opposite sides are parallel?', parallelPairs),
      scaffoldStep('這個圖形還有哪些重要特徵？', 'What other important properties does this shape have?', clue, accepted),
      scaffoldStep('根據以上特徵，這是哪一種四邊形？', 'Which quadrilateral has these properties?', shape.n.zh, [shape.n.en])
    ]
  };
}

function m3RelationScaffold(guide, answer) {
  return {
    step1Hint: guide.hint,
    visual: { type: 'quadrilateral-facts', facts: guide.facts },
    subSteps: [
      ...guide.steps.map(([zh, en, value, accepted = []]) => scaffoldStep(zh, en, value, accepted)),
      scaffoldStep(guide.final.zh, guide.final.en, answer.zh, [answer.en])
    ]
  };
}

function numOpts(ans, traps = []) {
  const set = new Set([ans]);
  for (const v of traps) { if (Number.isInteger(v) && v > 0 && v !== ans) set.add(v); if (set.size === 4) break; }
  let g = 0;
  while (set.size < 4 && g++ < 50) {
    const v = ans + pick(ans > 80 ? [-20, -10, 10, 20, -12, 12] : [-5, -3, -2, -1, 1, 2, 3, 5]);
    if (v > 0) set.add(v);
  }
  const opts = shuf([...set]).map(v => ({ zh: String(v), en: String(v), v: String(v) }));
  return { opts, ansIdx: opts.findIndex(o => o.v === String(ans)), numAns: String(ans), answer: String(ans) };
}

export function inferSubType(q) {
  const s = q?.q?.zh || '', id = q?.modId || '';
  if (id === 'm1') {
    if (s.includes('三位數')) return 'm1_3x2';
    if (s.includes('結合律')) return 'm1_assoc';
    if (s.includes('巧算')) return 'm1_smart';
    if (s.includes('估算')) return 'm1_est';
    if (s.includes('共有多少本')) return 'm1_word';
    return 'm1_2x2';
  }
  if (id === 'm2') {
    if (q?.subType === 'm2_midzero' || (s.startsWith('計算：') && /^[1-9]0[1-9]$/.test(String(q?.numAns || '')))) return 'm2_midzero';
    if (s.includes('餘數') && s.includes('除以')) return 'm2_inv';
    if (s.includes('餘數')) return 'm2_rem';
    if (s.includes('之間，哪個數')) return 'm2_divrange';
    if (s.includes('2、5 和 10')) return 'm2_div2510';
    if (s.includes('3 整除')) return 'm2_div3';
    if (s.includes('租多少輛')) return 'm2_bus';
    if (s.includes('最多可買')) return 'm2_crayon';
    return 'm2_exact';
  }
  if (id === 'm3') return (s.includes('敘述') || s.includes('不屬於') || s.includes('變成甚麼') || s.includes('最多可以有多少個直角')) ? 'm3_rel' : 'm3_shape';
  if (id === 'm4') {
    if (s.includes('剪開正方形')) return 'm4_sq_diag';
    if (s.includes('垂直虛線剪開平行四邊形')) return 'm4_para_vert';
    if (s.includes('與右邊腰平行')) return 'm4_trap_para';
    if (s.includes('等邊三角形拼合')) return 'm4_eqtri_join';
    if (s.includes('剪去長方形的一隻角')) return 'm4_rect_corner';
    if (s.includes('直角梯形')) return 'm4_rtrap_join';
    if (s.includes('對角線）剪開平行四邊形')) return 'm4_para_diag';
    if (s.includes('兩條長邊的中點')) return 'm4_rect_mid';
    if (s.includes('七巧板')) return 'm4_tangram_2';
    if (s.includes('上下底的中點')) return 'm4_trap_mid';
    return 'm4_sq_diag';
  }
  if (id === 'm6') {
    if (s.includes('既是')) return 'm6_dual';
    if (s.includes('所有因數是')) return 'm6_revfac';
    if (s.includes('的因數？')) return 'm6_isfac';
    if (s.includes('倍數是多少')) return 'm6_nthmul';
    if (s.includes('多少個因數')) return 'm6_faccount';
    return 'm6_self';
  }
  if (id === 'm7') {
    if (s.includes('最大公因數')) return 'm7_hcf';
    if (s.includes('最小公倍數')) return 'm7_lcm';
    if (s.includes('之間')) return 'm7_range_cm';
    if (s.includes('公倍數是多少')) return 'm7_nthcm';
    if (s.includes('多少個公因數')) return 'm7_cfcount';
    return 'm7_word';
  }
  if (id === 'm9') return s.includes('相差') ? 'm9_diff' : s.includes('合共') ? 'm9_sum' : (s.includes('最多？') || s.includes('最少？')) ? 'm9_ext' : 'm9_read';
  if (id === 'm10') {
    if (s.includes('(') || s.includes('（')) return 'm10_paren';
    if (s.includes('×') && s.includes('÷')) return 'm10_muldiv';
    if ((s.match(/×/g) || []).length >= 2) return 'm10_twoprod';
    if (s.includes('$') || s.includes('糖果')) return 'm10_change';
    return 'm10_order';
  }
  if (id === 'm8') {
    if (s.includes('小括號') || s.includes('(')) return 'm8_mix_bracket';
    if (s.includes('每盒') || s.includes('平均分給')) return 'm8_mix_word';
    if (s.includes('÷')) return 'm8_mix_div_sub';
    return 'm8_mix_mul_add';
  }
  if (id === 'm11') {
    if (s.includes('分數')) return 'm11_dec_convert';
    if (s.includes('位上的數字')) return 'm11_dec_place';
    return 'm11_dec_compare';
  }
  if (id === 'm14') return q?.subType || 'bar_read';
  return '';
}

export function getFirstStepHint(q) {
  const s = q?.q?.zh || '', id = q?.modId || '';
  if (id === 'm1') {
    if (s.includes('估算')) return { zh: '先把兩個乘數分別四捨五入取最接近的「整十數」（個位 1–4 捨去，5–9 進一），再相乘！', en: 'Round both 2-digit numbers to the nearest ten first, then multiply!' };
    if (s.includes('結合律')) return { zh: '先找能湊成 100 或 1000 的一對數（25×4=100、50×2=100、125×8=1000）先相乘，再乘第三個數！', en: 'Pair the two numbers that make 100 or 1000 first (25×4, 50×2, 125×8), then multiply the third!' };
    if (s.includes('巧算')) return { zh: '想想 25×4=100、50×2=100、125×8=1000，把另一個數拆成 4、2 或 8 的倍數再相乘！', en: 'Pair 25×4=100, 50×2=100, or 125×8=1000 by splitting the other factor first!' };
    if (s.includes('共有多少本')) return { zh: '找出「每箱數量 × 箱數」，用兩位數乘法列直式計算總數。', en: 'Multiply (books per box) × (number of boxes) using column multiplication.' };
    return { zh: '先把乘數拆成「十位」和「個位」分別相乘，再把兩個積加起來（注意十位要對齊）。', en: 'Split the multiplier into tens and ones, multiply each part, then add the two partial products.' };
  }
  if (id === 'm2') {
    if (q?.subType === 'm2_midzero' || (s.startsWith('計算：') && /^[1-9]0[1-9]$/.test(String(q?.numAns || '')))) return { zh: '列直式計算時，百位除完後十位不夠除，必須在商的十位寫「0」佔位，再把個位數字拉下來繼續除！', en: 'When the tens place is smaller than the divisor, remember to write "0" in the tens place of the quotient before bringing down the ones digit!' };
    if (s.includes('某數除以')) return { zh: '逆向思考：「被除數 ＝ 除數 × 商 ＋ 餘數」，先用除數乘以商，再加上餘數！', en: 'Work backwards: Dividend = Divisor × Quotient + Remainder!' };
    if (s.includes('餘數')) return { zh: '先估商（試商），用「除數 × 商」盡量接近被除數，再用「被除數 − 積」求出餘數（餘數必須小於除數）。', en: 'Estimate the quotient so divisor × quotient is just below the dividend, then subtract to find the remainder (< divisor).' };
    if (s.includes('2、5 和 10')) return { zh: '同時被 2、5、10 整除的數，個位數字一定係「0」！', en: 'A number divisible by 2, 5, and 10 MUST end with the digit 0!' };
    if (s.includes('3 整除')) return { zh: '把每個數的「各位數字加起來」，看看總和是不是 3 的倍數！', en: 'Add all digits of the number together—if the digit sum is a multiple of 3, it is divisible by 3!' };
    if (s.includes('被 5 整除')) return { zh: '能被 5 整除的數，個位數字一定是「0」或「5」！', en: 'Numbers divisible by 5 always end in 0 or 5!' };
    if (s.includes('租多少輛')) return { zh: '先計算「總人數 ÷ 每輛載客量」，如果有餘數，餘下同學都要搭車，記得「商 + 1」（進一法）！', en: 'Divide total students by bus capacity. If there is any remainder, add 1 extra bus!' };
    if (s.includes('最多可買')) return { zh: '先計算「總金額 ÷ 每盒價錢」，餘下的錢不夠再買 1 盒，直接取「商」（去尾法）！', en: 'Divide total money by price per box. Leftover money cannot buy another box, so ignore the remainder!' };
    return { zh: '用兩位數除數試商：先看被除數前兩位夠不夠除，再逐位求商。', en: 'Check the first two digits of the dividend against the 2-digit divisor to estimate the quotient.' };
  }
  if (id === 'm3') return { zh: '觀察「有幾多組對邊平行」、「四邊是否等長」同「有冇直角記號」三大特徵（斜擺的正方形依然是正方形）！', en: 'Check 3 clues: pairs of parallel sides, equal side lengths, and right-angle marks (a tilted square is still a square)!' };
  if (id === 'm4') return { zh: '想像沿虛線剪開或拼合後，新圖形有幾條邊、有冇直角或平行邊！', en: 'Picture the pieces after cutting or joining: count the sides, right angles, and parallel edges!' };
  if (id === 'm6') {
    if (s.includes('所有因數是')) return { zh: '任何正整數「最大的因數」就是它自己，直接看因數列表中最大的那個數！', en: 'The largest factor of any positive integer is the number itself—just look at the largest factor in the list!' };
    if (s.includes('既是')) return { zh: '先列出第一個數在範圍內的倍數，再逐一檢查邊個可以整除第二個數！', en: 'List multiples of the first number, then check which one divides evenly into the second number!' };
    if (s.includes('倍數')) return { zh: '第 N 個倍數就是把原數乘以 N（最小倍數等於它自己）。', en: 'The Nth multiple is the number multiplied by N (its smallest multiple is itself).' };
    return { zh: '由 1 開始一對一對找出能整除該數的整數（例如 1×N、2×...），注意不要遺漏！', en: 'Find factor pairs starting from 1 × N, 2 × ..., checking which integers divide evenly!' };
  }
  if (id === 'm7') {
    if (s.includes('公因數') || s.includes('禮袋')) return { zh: '先分別列出兩個數的所有因數，找出「共同出現的因數」，最大嗰個就係 H.C.F.！', en: 'List factors of both numbers and circle the common ones—the largest is the H.C.F.!' };
    return { zh: '先找出兩個數的最小公倍數（L.C.M.），再列出它的倍數找出符合題目要求的數！', en: 'Find the L.C.M. of both numbers first, then list its multiples to match the condition!' };
  }
  if (id === 'm9') return { zh: '第一步先看清楚「1 格代表幾多」，數清楚棒形佔了幾格再乘以每格數值！', en: 'First check the scale ("1 grid = ?"), count the grids of the bar, and multiply!' };
  if (id === 'm10') {
    if (s.includes('(') || s.includes('（')) return { zh: '有括號要先算「括號入面」的算式，然後再算括號外面的乘除或加減！', en: 'Always calculate inside the brackets first, then perform the operation outside!' };
    if (s.includes('×') && s.includes('÷')) return { zh: '只有乘和除的算式，要「由左至右」依序計算，千萬不要先乘後除！', en: 'When only × and ÷ appear, calculate strictly from LEFT to RIGHT!' };
    if (s.includes('$')) return { zh: '先用乘法計出買物品總共要幾多錢，再用「付出的錢 − 總價錢」計出找續！', en: 'First multiply price × quantity for total cost, then subtract from the amount paid!' };
    if (s.includes('糖果')) return { zh: '先用除法計出每人分得幾多粒糖果，再減去小明吃掉的數量！', en: 'First divide to find how many candies each student gets, then subtract the ones eaten!' };
    return { zh: '謹記「先乘除，後加減」：先算出乘法或除法部分，最後先做加法或減法！', en: 'Follow order of operations: do multiplication or division first, then addition or subtraction!' };
  }
  if (id === 'm8') return { zh: '先留意小括號，以及乘除和加減的先後次序；按規則完成第一步。', en: 'Check the brackets and operation order, then carry out the first step.' };
  if (id === 'm11') return { zh: '先看清小數點的位置，再按題目要求比較位值或分數。', en: 'Check the decimal point, then focus on the place value or fraction requested.' };
  if (id === 'm14') return { zh: '先找出刻度中每一格代表多少，再鎖定題目提到的棒形項目。', en: 'Check how much each grid interval represents, then locate the named bar.' };
  return { zh: '細心閱讀題目數字與單位，在草稿紙寫出算式逐步計算！', en: 'Read the numbers and units carefully, and write the equation step by step on the scratchpad!' };
}

const BASE_GEN = {
  m1() {
    const tp = rnd(1, 6);
    if (tp === 1) {
      const a = rnd(14, 68), b = rnd(12, 38), ans = a * b;
      return {
        subType: 'm1_2x2',
        q: { zh: `計算：${a} × ${b} = ?`, en: `Calculate: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 10, ans - 10, a * (b + 1), a * (b - 1)]),
        exp: { zh: `拆開 ${b} = ${Math.floor(b / 10) * 10} + ${b % 10}，${a}×${Math.floor(b / 10) * 10} + ${a}×${b % 10} = ${ans}。`, en: `Split ${b} = ${Math.floor(b / 10) * 10} + ${b % 10}: ${a}×${Math.floor(b / 10) * 10} + ${a}×${b % 10} = ${ans}.` }
      };

    }
    if (tp === 2) {
      const a = rnd(112, 245), b = rnd(12, 24), ans = a * b;
      return {
        subType: 'm1_3x2',
        q: { zh: `三位數乘兩位數：${a} × ${b} = ?`, en: `3-digit × 2-digit: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, a * (b + 1), a * (b - 1)]),
        exp: { zh: `直式計算：${a} × ${b % 10} = ${a * (b % 10)}，加上 ${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}，總和為 ${ans}。`, en: `${a} × ${b % 10} = ${a * (b % 10)}, plus ${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}, giving ${ans}.` }
      };
    }
    if (tp === 3) {
      const [a, b, base, k] = pick([
        [25, 16, 4, 4], [25, 24, 4, 6], [25, 36, 4, 9],
        [50, 18, 2, 9], [50, 26, 2, 13], [125, 16, 8, 2], [125, 24, 8, 3]
      ]);
      const ans = a * b, prod = a * base;
      return {
        subType: 'm1_smart',
        q: { zh: `運用巧算：${a} × ${b} = ?`, en: `Smart calculation: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, Math.round(ans / 2), ans + 50]),
        exp: {
          zh: `把 ${b} 拆成 ${base} × ${k}：${a} × ${b} = (${a} × ${base}) × ${k} = ${prod} × ${k} = ${ans}。`,
          en: `Split ${b} = ${base} × ${k}: ${a} × ${b} = (${a} × ${base}) × ${k} = ${prod} × ${k} = ${ans}.`
        }
      };
    }
    if (tp === 4) {
      const [a, c, m] = pick([[25, 4, 17], [25, 4, 23], [50, 2, 19], [50, 2, 34], [125, 8, 7], [125, 8, 9]]);
      const ans = a * m * c, prod = a * c;
      return {
        subType: 'm1_assoc',
        q: { zh: `運用乘法結合律巧算：${a} × ${m} × ${c} = ?`, en: `Smart associative calculation: ${a} × ${m} × ${c} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, prod * (m + 1), prod + m]),
        exp: {
          zh: `先算 ${a} × ${c} = ${prod}，再乘 ${m}：${prod} × ${m} = ${ans}。`,
          en: `Multiply ${a} × ${c} = ${prod} first, then × ${m}: ${prod} × ${m} = ${ans}.`
        }
      };
    }
    if (tp === 5) {
      const t1 = rnd(2, 8);
      let t2 = rnd(2, 7);
      if (t2 === t1) t2 = t1 < 7 ? t1 + 1 : t1 - 1;
      const o1 = pick([1, 2, 8, 9]), o2 = pick([1, 2, 8, 9]);
      const a = t1 * 10 + o1, b = t2 * 10 + o2;
      const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10;
      const ans = ra * rb;
      return {
        subType: 'm1_est',
        q: { zh: `估算 ${a} × ${b} 的結果大約是多少？（取最接近的整十數估算）`, en: `Estimate ${a} × ${b} by rounding both numbers to the nearest ten:` },
        ...numOpts(ans, [ans + 100, Math.max(100, ans - 100), Math.max(100, (ra - 10) * rb)]),
        exp: { zh: `${a} ≈ ${ra}，${b} ≈ ${rb}，所以 ${a} × ${b} ≈ ${ra} × ${rb} = ${ans}。`, en: `${a} ≈ ${ra} and ${b} ≈ ${rb}, so ${a} × ${b} ≈ ${ra} × ${rb} = ${ans}.` }
      };
    }
    const per = rnd(14, 32), box = rnd(12, 24), ans = per * box;
    return {
      subType: 'm1_word',
      q: { zh: `每箱星願書有 ${per} 本，圖書館買了 ${box} 箱，共有多少本？`, en: `Each box holds ${per} books. A library bought ${box} boxes. How many books in total?` },
      ...numOpts(ans, [ans + per, ans - per, per + box, ans + 10]),
      exp: { zh: `${per} × ${box} = ${ans}（本）。`, en: `${per} × ${box} = ${ans} books.` }
    };
  },

  m2() {
    const tp = rnd(1, 9);
    if (tp === 1) {
      const d = rnd(12, 26), q = rnd(11, 28), n = d * q;
      return {
        subType: 'm2_exact',
        q: { zh: `計算：${n} ÷ ${d} = ?`, en: `Calculate: ${n} ÷ ${d} = ?` },
        ...numOpts(q, [q + 1, q - 1, q + 2, q + 10]),
        exp: { zh: `因為 ${d} × ${q} = ${n}，所以商是 ${q}。`, en: `Since ${d} × ${q} = ${n}, the quotient is ${q}.` }
      };
    }
    if (tp === 2) {
      const d = rnd(11, 24), q = rnd(7, 22), r = rnd(1, d - 1), n = d * q + r;
      const ans = `${q} ... ${r}`;
      const set = new Set([ans]);
      [`${q + 1} ... ${r}`, `${Math.max(1, q - 1)} ... ${r}`, `${q} ... ${r === 1 ? 2 : r - 1}`, `${q} ... ${r + 1 < d ? r + 1 : 1}`].forEach(s => { if (set.size < 4) set.add(s); });
      const opts = shuf([...set]).map(s => ({ zh: s, en: s, v: s }));
      return {
        subType: 'm2_rem',
        q: { zh: `計算（以「商 ... 餘數」表示）：${n} ÷ ${d} = ?`, en: `Calculate (quotient ... remainder): ${n} ÷ ${d} = ?` },
        opts, ansIdx: opts.findIndex(o => o.v === ans), numAns: ans,
        exp: { zh: `${d} × ${q} = ${d * q}，餘下 ${n} - ${d * q} = ${r}，答案是 ${ans}。`, en: `${d} × ${q} = ${d * q}, remainder ${n} - ${d * q} = ${r}. Answer: ${ans}.` }
      };
    }
    if (tp === 3) {
      const ans = rnd(12, 88) * 10;
      return {
        subType: 'm2_div2510',
        q: { zh: '以下哪個數可以同時被 2、5 和 10 整除？', en: 'Which number is divisible by 2, 5, and 10?' },
        ...numOpts(ans, [ans + 5, ans + 2, ans + 4]),
        numAns: null,
        exp: { zh: `同時被 2、5、10 整除的數個位必須是 0，答案是 ${ans}。`, en: `Numbers divisible by 2, 5, and 10 must end in 0: ${ans}.` }
      };
    }
    if (tp === 4) {
      const ans = rnd(35, 290) * 3;
      const digSum = String(ans).split('').reduce((s, d) => s + Number(d), 0);
      return {
        subType: 'm2_div3',
        q: { zh: '以下哪個數可以被 3 整除？', en: 'Which number is divisible by 3?' },
        ...numOpts(ans, [ans + 1, ans + 2, ans + 4]),
        numAns: null,
        exp: { zh: `${ans} 的各位數字之和為 ${digSum}，是 3 的倍數，所以可被 3 整除。`, en: `Sum of digits of ${ans} is ${digSum}, which is divisible by 3.` }
      };
    }
    if (tp === 5) {
      const cap = pick([16, 20, 24]), full = rnd(5, 9), rem = rnd(3, cap - 2), tot = cap * full + rem, ans = full + 1;
      return {
        subType: 'm2_bus',
        q: { zh: `${tot} 位同學去旅行，每輛巴士最多載 ${cap} 人，最少要租多少輛巴士？`, en: `${tot} students go on a trip. Each bus fits at most ${cap}. At least how many buses are needed?` },
        ...numOpts(ans, [full, full + 2, Math.max(1, full - 1)]),
        exp: { zh: `${tot} ÷ ${cap} = ${full} ... ${rem}，餘下 ${rem} 人需多租 1 輛，共 ${ans} 輛。`, en: `${tot} ÷ ${cap} = ${full} ... ${rem}. Extra 1 bus needed for the ${rem} students: ${ans} buses.` }
      };
    }
    if (tp === 6) {
      const price = pick([14, 16, 18, 22, 24]), ans = rnd(5, 11), rem = rnd(3, price - 2), money = price * ans + rem;
      return {
        subType: 'm2_crayon',
        q: { zh: `每盒彩筆售 $${price}，志明有 $${money}，最多可買多少盒彩筆？`, en: `Each crayon box costs $${price}. Tom has $${money}. At most how many boxes can he buy?` },
        ...numOpts(ans, [ans + 1, ans + 2, Math.max(1, ans - 1)]),
        exp: { zh: `${money} ÷ ${price} = ${ans} ... ${rem}，餘下 $${rem} 不夠再買 1 盒，所以最多可買 ${ans} 盒。`, en: `${money} ÷ ${price} = ${ans} ... ${rem}. Remaining $${rem} is not enough for another box, so ${ans} boxes.` }
      };
    }
    if (tp === 7) {
      const mode = rnd(1, 3);
      if (mode === 1) {
        const ans = rnd(2, 9) * 10;
        return {
          subType: 'm2_divrange',
          q: { zh: `在 ${ans - 4} 至 ${ans + 4} 之間，哪個數可以同時被 2、5 和 10 整除？`, en: `Between ${ans - 4} and ${ans + 4}, which number is divisible by 2, 5, and 10?` },
          ...numOpts(ans, [ans - 2, ans + 2, ans + 4]),
          exp: { zh: `同時被 2、5、10 整除的數個位必須是 0，在 ${ans - 4} 至 ${ans + 4} 之間只有 ${ans}。`, en: `A number divisible by 2, 5, and 10 must end in 0; between ${ans - 4} and ${ans + 4}, it is ${ans}.` }
        };
      }
      if (mode === 2) {
        const ans = rnd(12, 32) * 3;
        const lo = ans - rnd(1, 2), hi = lo + 2;
        return {
          subType: 'm2_divrange',
          q: { zh: `在 ${lo} 至 ${hi} 之間，哪個數可以被 3 整除？`, en: `Between ${lo} and ${hi}, which number is divisible by 3?` },
          ...numOpts(ans, [ans - 1, ans + 1, ans + 2]),
          exp: { zh: `在 ${lo} 至 ${hi} 之間，只有 ${ans} 可以被 3 整除。`, en: `Between ${lo} and ${hi}, only ${ans} is divisible by 3.` }
        };
      }
      const ans = rnd(7, 19) * 5;
      return {
        subType: 'm2_divrange',
        q: { zh: `在 ${ans - 2} 至 ${ans + 2} 之間，哪個數可以被 5 整除？`, en: `Between ${ans - 2} and ${ans + 2}, which number is divisible by 5?` },
        ...numOpts(ans, [ans - 2, ans - 1, ans + 1]),
        exp: { zh: `被 5 整除的數個位是 0 或 5，在 ${ans - 2} 至 ${ans + 2} 之間只有 ${ans}。`, en: `Numbers divisible by 5 end in 0 or 5; between ${ans - 2} and ${ans + 2}, it is ${ans}.` }
      };
    }
    if (tp === 8) {
      const d = rnd(12, 24), h = rnd(1, 3), u = rnd(2, 8);
      const q = h * 100 + u, n = d * q, trap = h * 10 + u;
      return {
        subType: 'm2_midzero',
        q: { zh: `計算：${n} ÷ ${d} = ?`, en: `Calculate: ${n} ÷ ${d} = ?` },
        ...numOpts(q, [trap, q + 10, Math.max(101, q - 10), q + 1]),
        exp: {
          zh: `直式計算：百位 ${d * h} ÷ ${d} = ${h}，十位不夠除必須在商的十位補「0」佔位，再算 ${d * u} ÷ ${d} = ${u}，所以商是 ${q}（切勿漏寫中間的 0 變成 ${trap}）。`,
          en: `Hundreds: ${d * h} ÷ ${d} = ${h}; tens place is < ${d}, so write "0" as placeholder, then ${d * u} ÷ ${d} = ${u}. Quotient = ${q} (not ${trap}).`
        }
      };
    }
    const d = rnd(12, 22), q = rnd(6, 14), r = rnd(2, d - 2), ans = d * q + r;
    return {
      subType: 'm2_inv',
      q: { zh: `某數除以 ${d}，商是 ${q}，餘數是 ${r}，這個數是多少？`, en: `A number divided by ${d} gives quotient ${q} and remainder ${r}. What is this number?` },
      ...numOpts(ans, [d * q, d * q - r, (d + 1) * q + r]),
      exp: { zh: `被除數 ＝ 除數 × 商 ＋ 餘數 ＝ ${d} × ${q} + ${r} = ${d * q} + ${r} = ${ans}。`, en: `Dividend = ${d} × ${q} + ${r} = ${d * q} + ${r} = ${ans}.` }
    };
  },

  m3() {
    if (Math.random() < 0.42) {
      const relBank = [
        { guide: {
            hint: bi('先比較長方形和正方形的條件，逐項檢查正方形是否符合長方形的定義。', 'Compare the properties of rectangles and squares. Check each rectangle condition against a square.'),
            facts: [
              { label: bi('長方形', 'Rectangle'), detail: bi('4 個直角、兩組對邊平行', '4 right angles, 2 parallel pairs') },
              { label: bi('正方形', 'Square'), detail: bi('符合長方形條件，另有四邊等長', 'Meets rectangle rules and has 4 equal sides') }
            ],
            steps: [
              ['長方形必須有幾個直角？', 'How many right angles must a rectangle have?', 4],
              ['正方形有四個直角，符合長方形的條件嗎？', 'A square has 4 right angles. Does it meet this rectangle condition?', '符合', ['是', 'yes']]
            ],
            final: bi('哪項敘述正確？', 'Which statement is true?')
          },
          q: { zh: '以下哪項關於四邊形的敘述是正確的？', en: 'Which statement about quadrilaterals is TRUE?' },
          a: { zh: '所有正方形都是長方形', en: 'All squares are rectangles' },
          w: [{ zh: '所有長方形都是正方形', en: 'All rectangles are squares' }, { zh: '所有平行四邊形都有直角', en: 'All parallelograms have right angles' }, { zh: '梯形有兩組對邊平行', en: 'Trapeziums have 2 pairs of parallel sides' }],
          e: { zh: '正方形具備長方形「兩組對邊平行且相等、四個直角」的全部條件，所以所有正方形都是長方形。', en: 'Squares satisfy every requirement of a rectangle (2 parallel pairs & 4 right angles).' } },
        { guide: {
            hint: bi('平行四邊形有兩組對邊平行；找出只有一組平行對邊的圖形。', 'A parallelogram has 2 pairs of parallel opposite sides. Find the shape with only 1 pair.'),
            facts: [
              { label: bi('梯形', 'Trapezium'), detail: bi('1 組對邊平行', '1 parallel pair') },
              { label: bi('平行四邊形', 'Parallelogram'), detail: bi('2 組對邊平行', '2 parallel pairs') }
            ],
            steps: [
              ['梯形有幾組對邊平行？', 'How many pairs of opposite sides are parallel in a trapezium?', 1],
              ['平行四邊形有幾組對邊平行？', 'How many pairs of opposite sides are parallel in a parallelogram?', 2]
            ],
            final: bi('哪種圖形不屬於平行四邊形？', 'Which shape is not a type of parallelogram?')
          },
          q: { zh: '以下哪種四邊形「不屬於」平行四邊形的一種？', en: 'Which quadrilateral is NOT a type of parallelogram?' },
          a: { zh: '梯形', en: 'Trapezium' },
          w: [{ zh: '正方形', en: 'Square' }, { zh: '長方形', en: 'Rectangle' }, { zh: '菱形', en: 'Rhombus' }],
          e: { zh: '梯形只有一組對邊平行，而正方形、長方形和菱形都有兩組對邊平行。', en: 'A trapezium only has ONE pair of parallel sides, whereas squares, rectangles, and rhombuses have two.' } },
        { guide: {
            hint: bi('四邊相等是重要線索；再留意題目說明角已不是直角。', 'Equal sides are the key clue. Also note that the angles are no longer right angles.'),
            facts: [
              { label: bi('四邊相等', '4 equal sides'), detail: bi('可能是正方形或菱形', 'Could be a square or rhombus') },
              { label: bi('沒有直角', 'No right angles'), detail: bi('排除正方形', 'Rules out a square') }
            ],
            steps: [
              ['四邊一樣長，代表四邊有甚麼關係？', 'If all four sides have the same length, what is their relationship?', '相等', ['equal']],
              ['四邊相等但沒有直角，符合哪種四邊形的特徵？', 'Which quadrilateral has 4 equal sides but no right angles?', '菱形', ['rhombus']]
            ],
            final: bi('這個圖形會變成甚麼？', 'What shape does it become?')
          },
          q: { zh: '把一個長方形的四條邊改成一樣長，但四個角不再是直角，它會變成甚麼？', en: 'If a rectangle’s 4 sides become equal, but its angles are no longer 90°, what shape is it?' },
          a: { zh: '菱形', en: 'Rhombus' },
          w: [{ zh: '梯形', en: 'Trapezium' }, { zh: '正方形', en: 'Square' }, { zh: '三角形', en: 'Triangle' }],
          e: { zh: '四邊相等且對邊平行但沒有直角，這正是菱形的特徵。', en: 'Four equal sides with parallel opposite sides and non-right angles defines a rhombus.' } },
        { guide: {
            hint: bi('梯形的上、下底平行；一條腰垂直於底邊時，會在兩端各形成一個直角。', 'The parallel bases of a trapezium can meet a perpendicular side at both ends, creating 2 right angles.'),
            facts: [
              { label: bi('直角梯形', 'Right trapezium'), detail: bi('最多 2 個直角', 'At most 2 right angles') },
              { label: bi('3 個直角', '3 right angles'), detail: bi('必有第 4 個，成為長方形', 'Forces 4: a rectangle') }
            ],
            steps: [
              ['一條腰垂直於平行底邊時，會形成幾個直角？', 'If a side is perpendicular to the parallel bases, how many right angles form?', 2],
              ['若有三個直角，圖形會變成甚麼？', 'If a quadrilateral has 3 right angles, what does it become?', '長方形', ['rectangle']]
            ],
            final: bi('梯形最多可以有多少個直角？', 'What is the maximum number of right angles in a trapezium?')
          },
          q: { zh: '按「只有一組對邊平行」的定義，一個梯形最多可以有多少個直角？', en: 'Using the definition that a trapezium has exactly one pair of parallel sides, what is the maximum number of right angles it can have?' },
          a: { zh: '2 個直角', en: '2 right angles' },
          w: [{ zh: '1 個直角', en: '1 right angle' }, { zh: '3 個直角', en: '3 right angles' }, { zh: '4 個直角', en: '4 right angles' }],
          e: { zh: '直角梯形有一條腰垂直於上下底，因此最多有 2 個直角。四邊形若有 3 個直角，第四個也必定是直角，會成為長方形，不符合只有一組對邊平行的定義。', en: 'A right trapezium can have at most 2 right angles. Three right angles force the fourth to be right, making a rectangle, which has 2 pairs of parallel sides.' } },
        { guide: {
            hint: bi('菱形的定義是四邊等長；檢查正方形是否也符合這項條件。', 'A rhombus has 4 equal sides. Check whether a square meets that condition.'),
            facts: [
              { label: bi('菱形', 'Rhombus'), detail: bi('四邊相等、對邊平行', '4 equal sides, opposite sides parallel') },
              { label: bi('正方形', 'Square'), detail: bi('四邊相等，並有四個直角', '4 equal sides and 4 right angles') }
            ],
            steps: [
              ['正方形的四條邊有甚麼關係？', 'What is the relationship between the four sides of a square?', '相等', ['equal']],
              ['正方形符合菱形「四邊相等」的條件嗎？', 'Does a square meet the rhombus condition of 4 equal sides?', '符合', ['是', 'yes']]
            ],
            final: bi('哪項敘述正確？', 'Which statement is true?')
          },
          q: { zh: '以下哪項關於「正方形」和「菱形」的敘述是正確的？', en: 'Which statement about squares and rhombuses is TRUE?' },
          a: { zh: '所有正方形都是菱形', en: 'All squares are rhombuses' },
          w: [{ zh: '所有菱形都是正方形', en: 'All rhombuses are squares' }, { zh: '菱形一定有四個直角', en: 'Rhombuses always have 4 right angles' }, { zh: '正方形只有一組對邊平行', en: 'Squares have only 1 pair of parallel sides' }],
          e: { zh: '菱形要求「四邊相等且對邊平行」，正方形完全符合這條件，所以所有正方形都是菱形。', en: 'A rhombus requires 4 equal sides and parallel opposite sides, which every square satisfies.' } }
      ];
      const it = pick(relBank), opts = shuf([it.a, ...it.w]);
      return {
        subType: 'm3_rel',
        q: it.q,
        opts,
        ansIdx: opts.indexOf(it.a),
        answer: it.a,
        exp: it.e,
        scaffold: m3RelationScaffold(it.guide, it.a)
      };
    }

    const shapes = [
      { id: 'sq', n: { zh: '正方形', en: 'Square' }, d: { zh: '四邊等長、四個直角、對邊平行', en: '4 equal sides, 4 right angles, parallel opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><rect x="60" y="18" width="80" height="80" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><path d="M60,30 L72,30 L72,18 M128,18 L128,30 L140,30 M60,86 L72,86 L72,98 M128,98 L128,86 L140,86" fill="none" stroke="#fbbf24" stroke-width="2"/><path d="M100,12 v12 M100,92 v12 M54,58 h12 M134,58 h12" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'sq_tilt', n: { zh: '正方形', en: 'Square' }, d: { zh: '雖然斜擺著，但四邊等長且四角都是直角', en: 'Tilted 45°, yet has 4 equal sides & 4 right angles' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="100,14 144,58 100,102 56,58" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><polyline points="93,21 100,28 107,21" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="137,51 130,58 137,65" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="93,95 100,88 107,95" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="63,51 70,58 63,65" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="74" y1="32" x2="82" y2="40" stroke="#f472b6" stroke-width="2.2"/><line x1="118" y1="40" x2="126" y2="32" stroke="#f472b6" stroke-width="2.2"/><line x1="118" y1="76" x2="126" y2="84" stroke="#f472b6" stroke-width="2.2"/><line x1="74" y1="84" x2="82" y2="76" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'rc', n: { zh: '長方形', en: 'Rectangle' }, d: { zh: '兩組對邊平行且相等，並有四個直角', en: 'Opposite sides parallel & equal, 4 right angles' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><rect x="30" y="24" width="140" height="68" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><path d="M30,36 L42,36 L42,24 M158,24 L158,36 L170,36 M30,80 L42,80 L42,92 M158,92 L158,80 L170,80" fill="none" stroke="#fbbf24" stroke-width="2"/><path d="M100,18 v12 M100,86 v12" stroke="#f472b6" stroke-width="2.2"/><path d="M24,55 h12 M24,61 h12 M164,55 h12 M164,61 h12" stroke="#34d399" stroke-width="2"/></svg>` },
      { id: 'rh', n: { zh: '菱形', en: 'Rhombus' }, d: { zh: '四邊等長且對邊平行，不必有直角', en: '4 equal sides & 2 parallel pairs (no right angle needed)' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="100,12 162,58 100,104 38,58" fill="rgba(192,132,252,0.18)" stroke="#c084fc" stroke-width="3"/><path d="M66,31 L73,39 M134,31 L127,39 M66,85 L73,77 M134,85 L127,77" stroke="#fbbf24" stroke-width="2.4"/></svg>` },
      { id: 'pa', n: { zh: '平行四邊形', en: 'Parallelogram' }, d: { zh: '兩組對邊分別平行且相等', en: '2 pairs of parallel & equal opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="56,24 168,24 144,92 32,92" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="3"/><path d="M108,19 L116,24 L108,29 M86,87 L94,92 L86,97" fill="none" stroke="#fbbf24" stroke-width="2.3"/><path d="M40,61 L46,54 L50,63 M152,61 L158,54 L162,63" fill="none" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'tr', n: { zh: '梯形', en: 'Trapezium' }, d: { zh: '只有一組對邊平行', en: 'Has ONLY one pair of parallel opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="66,24 134,24 166,92 34,92" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><path d="M96,19 L104,24 L96,29 M96,87 L104,92 L96,97" fill="none" stroke="#38bdf8" stroke-width="2.3"/></svg>` }
    ];
    const tgt = pick(shapes);
    const uniqueNames = [
      { zh: '正方形', en: 'Square' },
      { zh: '長方形', en: 'Rectangle' },
      { zh: '菱形', en: 'Rhombus' },
      { zh: '平行四邊形', en: 'Parallelogram' },
      { zh: '梯形', en: 'Trapezium' }
    ];
    const wrongOpts = shuf(uniqueNames.filter(x => x.zh !== tgt.n.zh)).slice(0, 3);
    const opts = shuf([tgt.n, ...wrongOpts]);
    const bySvg = tgt.id === 'sq_tilt' || Math.random() < 0.7;
    return {
      subType: 'm3_shape',
      q: bySvg ? { zh: '根據圖中的記號，這是哪一種四邊形？', en: 'Based on the markings, which quadrilateral is this?' }
        : { zh: `哪種四邊形符合：「${tgt.d.zh}」？`, en: `Which quadrilateral has: "${tgt.d.en}"?` },
      svgBi: bySvg ? { zh: tgt.svg, en: tgt.svg } : null,
      opts, ansIdx: opts.indexOf(tgt.n), answer: tgt.n,
      exp: { zh: `${tgt.n.zh}的特徵是：${tgt.d.zh}。`, en: `A ${tgt.n.en} has: ${tgt.d.en}.` },
      scaffold: m3ShapeScaffold(tgt)
    };
  },

  m4() {
    const bank = [
      { sub: 'm4_sq_diag',
        q: { zh: '沿紅色虛線（對角線）剪開正方形，會得到兩個甚麼圖形？', en: 'Cut the square along the red dashed diagonal. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="60" y="16" width="80" height="80" fill="rgba(244,114,182,0.16)" stroke="#f472b6" stroke-width="3"/><line x1="60" y1="16" x2="140" y2="96" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個等腰直角三角形', en: '2 right-angled isosceles triangles' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '正方形沿對角線剪開得到兩個全等的等腰直角三角形。', en: 'Cutting a square diagonally yields 2 identical right-angled isosceles triangles.' } },
      { sub: 'm4_para_vert',
        q: { zh: '沿紅色垂直虛線剪開平行四邊形，會分割成哪兩個圖形？', en: 'Cut the parallelogram along the red vertical line. What 2 shapes do you get?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="62,20 168,20 142,92 36,92" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><line x1="62" y1="20" x2="62" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/><path d="M62,81 L73,81 L73,92" fill="none" stroke="#fbbf24" stroke-width="2"/></svg>`,
        a: { zh: '直角三角形和直角梯形', en: 'Right triangle & right trapezium' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個正方形', en: '2 squares' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '左邊是直角三角形，右邊留下一組平行邊與直角，是直角梯形。', en: 'Left piece is a right triangle; right piece is a right-angled trapezium.' } },
      { sub: 'm4_trap_para',
        q: { zh: '沿紅色虛線（與右邊腰平行）剪開梯形，會得到哪兩個圖形？', en: 'Cut the trapezium parallel to its right side. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="68,22 136,22 164,92 40,92" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><line x1="68" y1="22" x2="96" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '三角形和平行四邊形', en: 'Triangle & parallelogram' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個正方形', en: '2 squares' }, { zh: '兩個三角形', en: '2 triangles' }],
        e: { zh: '紅線與右斜邊平行且上下底平行，右邊是平行四邊形，左邊是三角形。', en: 'The cut creates a parallelogram on the right and a triangle on the left.' } },
      { sub: 'm4_eqtri_join',
        q: { zh: '把兩個完全相同的等邊三角形拼合其中一條邊，會拼成甚麼？', en: 'Join 2 identical equilateral triangles along one side. What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="34.183,56 100,18 100,94" fill="rgba(163,230,53,0.18)" stroke="#a3e635" stroke-width="2.5"/><polygon points="165.817,56 100,18 100,94" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="2.5"/><line x1="100" y1="18" x2="100" y2="94" stroke="#f87171" stroke-width="2.2" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '菱形', en: 'Rhombus' },
        w: [{ zh: '長方形', en: 'Rectangle' }, { zh: '正方形', en: 'Square' }, { zh: '梯形', en: 'Trapezium' }],
        e: { zh: '外圍四條邊相等但沒有直角，所以拼成菱形。', en: 'All 4 outer sides are equal with 60°/120° angles, forming a rhombus.' } },
      { sub: 'm4_rect_corner',
        q: { zh: '沿紅色虛線剪去長方形的一隻角，剩下的圖形有多少條邊？', en: 'Cut off one corner of the rectangle along the red dashed line. How many sides remain?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="36" y="20" width="128" height="72" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><line x1="126" y1="20" x2="164" y2="54" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '5 條邊（五邊形）', en: '5 sides (Pentagon)' },
        w: [{ zh: '4 條邊（四邊形）', en: '4 sides (Quadrilateral)' }, { zh: '3 條邊（三角形）', en: '3 sides (Triangle)' }, { zh: '6 條邊（六邊形）', en: '6 sides (Hexagon)' }],
        e: { zh: '剪去一隻角後，原本的直角變成一條斜邊，圖形共有 5 條邊（五邊形）。', en: 'Cutting one corner replaces 1 vertex with a new edge, leaving 5 sides (a pentagon).' } },
      { sub: 'm4_rtrap_join',
        q: { zh: '把兩個完全相同的直角梯形（如圖）拼合斜邊，可以拼成甚麼圖形？', en: 'Join 2 identical right trapeziums along their slanted edge (as shown). What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="36,24 88,24 116,88 36,88" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="2.5"/><polygon points="88,24 168,24 168,88 116,88" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2.5"/><line x1="88" y1="24" x2="116" y2="88" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '長方形', en: 'Rectangle' },
        w: [{ zh: '三角形', en: 'Triangle' }, { zh: '五邊形', en: 'Pentagon' }, { zh: '菱形', en: 'Rhombus' }],
        e: { zh: '兩個相同直角梯形顛倒拼合斜邊後，四角都是直角，拼成一個長方形。', en: 'Rotating and joining two identical right trapeziums along the slanted side forms a rectangle.' } },
      { sub: 'm4_para_diag',
        q: { zh: '沿紅色虛線（對角線）剪開平行四邊形，會得到兩個甚麼圖形？', en: 'Cut the parallelogram along the red dashed diagonal. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="58,20 168,20 142,92 32,92" fill="rgba(192,132,252,0.16)" stroke="#c084fc" stroke-width="3"/><line x1="58" y1="20" x2="142" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個全等三角形', en: '2 identical triangles' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個正方形', en: '2 squares' }],
        e: { zh: '平行四邊形沿對角線剪開，會分成兩個大小和形狀完全相同的三角形。', en: 'Cutting any parallelogram along a diagonal splits it into 2 congruent triangles.' } },
      { sub: 'm4_rect_mid',
        q: { zh: '沿紅色虛線連接長方形兩條長邊的中點剪開，會得到兩個甚麼圖形？', en: 'Cut the rectangle between the midpoints of its two longer sides. What 2 shapes form?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="30" y="26" width="140" height="60" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="3"/><line x1="100" y1="26" x2="100" y2="86" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個長方形', en: '2 rectangles' },
        w: [{ zh: '兩個三角形', en: '2 triangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '剪開後兩邊仍有四個直角和兩組對邊平行，所以得到兩個較小的長方形。', en: 'Both halves still have 4 right angles and parallel opposite sides, forming 2 rectangles.' } },
      { sub: 'm4_tangram_2',
        q: { zh: '用七巧板中兩塊完全相同的等腰直角三角形，拼合最長邊，可以拼成甚麼圖形？', en: 'Join 2 identical tangram right isosceles triangles along their longest edge. What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="62,18 138,18 62,94" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="2.5"/><polygon points="138,18 138,94 62,94" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="2.5"/><line x1="62" y1="94" x2="138" y2="18" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '正方形', en: 'Square' },
        w: [{ zh: '梯形', en: 'Trapezium' }, { zh: '五邊形', en: 'Pentagon' }, { zh: '六邊形', en: 'Hexagon' }],
        e: { zh: '兩塊相同的等腰直角三角形拼合斜邊，四邊相等且四角為直角，拼成正方形。', en: 'Joining two identical right isosceles triangles along the hypotenuse forms a square.' } },
      { sub: 'm4_trap_mid',
        q: { zh: '沿紅色虛線（連接等腰梯形上下底的中點）剪開，會分割成兩個甚麼圖形？', en: 'Cut the isosceles trapezium along the line joining the midpoints of its parallel sides. What 2 shapes form?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="64,22 136,22 164,90 36,90" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><line x1="100" y1="22" x2="100" y2="90" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/><path d="M100,33 L111,33 L111,22 M100,79 L111,79 L111,90" fill="none" stroke="#38bdf8" stroke-width="2"/></svg>`,
        a: { zh: '兩個直角梯形', en: '2 right trapeziums' },
        w: [{ zh: '兩個三角形', en: '2 triangles' }, { zh: '兩個平行四邊形', en: '2 parallelograms' }, { zh: '兩個長方形', en: '2 rectangles' }],
        e: { zh: '中間垂直切線與上下底形成直角，左右兩邊各有一組平行邊和兩個直角，是兩個直角梯形。', en: 'The perpendicular cut creates 2 right angles on each half, forming 2 right trapeziums.' } }
    ];
    const it = pick(bank), opts = shuf([it.a, ...it.w]);
    return {
      subType: it.sub,
      q: it.q,
      svgBi: { zh: it.svg, en: it.svg },
      opts,
      ansIdx: opts.indexOf(it.a),
      answer: it.a,
      exp: it.e,
      scaffold: m4Scaffold(it.sub, it.a)
    };
  },

  m6() {
    const tp = rnd(1, 6);
    if (tp === 1) {
      const N = pick([24, 28, 32, 36, 42, 48, 54]);
      const facs = []; for (let i = 2; i < N; i++) if (N % i === 0) facs.push(i);
      const ans = pick(facs), bad = []; for (let i = 3; i <= 18; i++) if (N % i !== 0) bad.push(i);
      return {
        subType: 'm6_isfac',
        q: { zh: `以下哪個數是 ${N} 的因數？`, en: `Which number is a FACTOR of ${N}?` },
        ...numOpts(ans, shuf(bad).slice(0, 3)),
        numAns: null,
        exp: { zh: `${N} ÷ ${ans} = ${N / ans} 剛好整除，所以 ${ans} 是因數。`, en: `${N} ÷ ${ans} = ${N / ans} exactly, so ${ans} is a factor.` }
      };
    }
    if (tp === 2) {
      const k = rnd(6, 13), nth = rnd(4, 9), ans = k * nth;
      return {
        subType: 'm6_nthmul',
        q: { zh: `${k} 的第 ${nth} 個倍數是多少？`, en: `What is the ${nth}th multiple of ${k}?` },
        ...numOpts(ans, [k * (nth - 1), k * (nth + 1), ans + 2]),
        exp: { zh: `${k} × ${nth} = ${ans}。`, en: `${k} × ${nth} = ${ans}.` }
      };
    }
    if (tp === 3) {
      const N = pick([12, 15, 16, 18, 20, 24, 27, 28, 30, 32, 36, 40]);
      const facs = []; for (let i = 1; i <= N; i++) if (N % i === 0) facs.push(i);
      return {
        subType: 'm6_faccount',
        q: { zh: `${N} 共有多少個因數？`, en: `How many factors does ${N} have?` },
        ...numOpts(facs.length, [facs.length - 1, facs.length + 1, facs.length + 2]),
        exp: { zh: `${N} 的因數有 ${facs.join(', ')}，共 ${facs.length} 個。`, en: `Factors of ${N}: ${facs.join(', ')} (${facs.length} total).` }
      };
    }
    if (tp === 4) {
      const [a, b, ans, traps] = pick([
        [4, 24, 12, [6, 16, 18]],
        [6, 36, 18, [8, 24, 9]],
        [5, 30, 15, [12, 20, 25]],
        [8, 32, 16, [12, 24, 4]],
        [3, 27, 9, [6, 12, 18]]
      ]);
      return {
        subType: 'm6_dual',
        q: { zh: `以下哪個數既是 ${a} 的倍數，又是 ${b} 的因數？`, en: `Which number is BOTH a multiple of ${a} AND a factor of ${b}?` },
        ...numOpts(ans, traps),
        numAns: null,
        exp: { zh: `${ans} ÷ ${a} = ${ans / a}（是 ${a} 的倍數），且 ${b} ÷ ${ans} = ${b / ans}（是 ${b} 的因數）。`, en: `${ans} is a multiple of ${a} (${a}×${ans / a}) and divides ${b} (${b}÷${ans}=${b / ans}).` }
      };
    }
    if (tp === 5) {
      const N = pick([12, 16, 18, 20, 24, 28, 30, 36]);
      const facs = []; for (let i = 1; i <= N; i++) if (N % i === 0) facs.push(i);
      return {
        subType: 'm6_revfac',
        q: { zh: `某數的所有因數是 ${facs.join(', ')}，這個數是多少？`, en: `All factors of a number are ${facs.join(', ')}. What is this number?` },
        ...numOpts(N, [N * 2, Math.floor(N / 2), N + 2]),
        exp: { zh: `一個數最大的因數就是它自己，列表中最大的因數是 ${N}，所以這個數是 ${N}。`, en: `The largest factor of a number is itself (${N}).` }
      };
    }
    const n = rnd(14, 38), askF = Math.random() < 0.5;
    return {
      subType: 'm6_self',
      q: askF ? { zh: `${n} 最大的因數是多少？`, en: `What is the LARGEST factor of ${n}?` }
        : { zh: `${n} 最小的倍數是多少？`, en: `What is the SMALLEST multiple of ${n}?` },
      ...numOpts(n, [1, n * 2, Math.floor(n / 2)]),
      exp: { zh: `任何正整數最大的因數和最小的倍數都是它自己（${n}）。`, en: `The largest factor and smallest multiple of ${n} is ${n} itself.` }
    };
  },

  m7() {
    const tp = rnd(1, 6);
    if (tp === 1) {
      const [a, b] = pick([[12, 18], [16, 24], [18, 27], [20, 30], [24, 36], [14, 21]]);
      const ans = gcd(a, b);
      return {
        subType: 'm7_hcf',
        q: { zh: `${a} 和 ${b} 的最大公因數（H.C.F.）是多少？`, en: `What is the H.C.F. of ${a} and ${b}?` },
        ...numOpts(ans, [ans * 2, Math.max(2, Math.floor(ans / 2)), ans + 2]),
        exp: { zh: `能同時整除 ${a} 和 ${b} 的最大數是 ${ans}。`, en: `The highest common factor dividing both ${a} and ${b} is ${ans}.` }
      };
    }
    if (tp === 2) {
      const [a, b] = pick([[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15]]);
      const ans = lcm(a, b);
      return {
        subType: 'm7_lcm',
        q: { zh: `${a} 和 ${b} 的最小公倍數（L.C.M.）是多少？`, en: `What is the L.C.M. of ${a} and ${b}?` },
        ...numOpts(ans, [ans * 2, gcd(a, b), ans + b, a * b]),
        exp: { zh: `${a} 和 ${b} 第一個相同的倍數是 ${ans}。`, en: `The least common multiple of ${a} and ${b} is ${ans}.` }
      };
    }
    if (tp === 3) {
      const [a, b] = pick([[4, 6], [6, 9], [6, 8], [4, 10]]), nth = pick([2, 3]), base = lcm(a, b), ans = base * nth;
      return {
        subType: 'm7_nthcm',
        q: { zh: `${a} 和 ${b} 的第 ${nth} 個公倍數是多少？`, en: `What is the ${nth === 2 ? '2nd' : '3rd'} common multiple of ${a} and ${b}?` },
        ...numOpts(ans, [base, base * (nth + 1), ans + a]),
        exp: { zh: `L.C.M. 是 ${base}，第 ${nth} 個公倍數是 ${base} × ${nth} = ${ans}。`, en: `L.C.M. is ${base}; ${nth === 2 ? '2nd' : '3rd'} common multiple = ${base} × ${nth} = ${ans}.` }
      };
    }
    if (tp === 4) {
      const [a, b, lo, hi, ans] = pick([
        [4, 6, 20, 30, 24],
        [4, 6, 30, 42, 36],
        [6, 8, 20, 30, 24],
        [6, 9, 30, 45, 36],
        [8, 12, 20, 35, 24]
      ]);
      return {
        subType: 'm7_range_cm',
        q: { zh: `在 ${lo} 至 ${hi} 之間，${a} 和 ${b} 的公倍數是多少？`, en: `Between ${lo} and ${hi}, what is the common multiple of ${a} and ${b}?` },
        ...numOpts(ans, [ans - a, ans + b, ans + 2]),
        exp: { zh: `${a} 和 ${b} 的 L.C.M. 是 ${lcm(a, b)}，在 ${lo} 至 ${hi} 之間的公倍數是 ${ans}。`, en: `L.C.M. of ${a} and ${b} is ${lcm(a, b)}; between ${lo} and ${hi}, it is ${ans}.` }
      };
    }
    if (tp === 5) {
      const [a, b] = pick([[12, 18], [16, 24], [18, 30]]);
      const h = gcd(a, b), cfs = []; for (let i = 1; i <= h; i++) if (h % i === 0) cfs.push(i);
      const ans = cfs.length;
      return {
        subType: 'm7_cfcount',
        q: { zh: `${a} 和 ${b} 共有多少個公因數？`, en: `How many common factors do ${a} and ${b} have?` },
        ...numOpts(ans, [ans + 1, Math.max(1, ans - 1), ans + 2]),
        exp: { zh: `公因數為 ${cfs.join(', ')}，共有 ${ans} 個。`, en: `Common factors: ${cfs.join(', ')} (${ans} total).` }
      };
    }
    if (Math.random() < 0.5) {
      const [a, b] = pick([[18, 24], [20, 30], [24, 36]]), ans = gcd(a, b);
      return {
        subType: 'm7_word',
        q: { zh: `把 ${a} 粒朱古力和 ${b} 粒糖果平均分進禮袋且沒有剩餘，最多可分成多少個禮袋？`, en: `${a} chocolates and ${b} candies are packed equally into gift bags with none left. At most how many bags can be made?` },
        ...numOpts(ans, [Math.max(2, Math.floor(ans / 2)), ans + 2, ans * 2]),
        exp: { zh: `求 ${a} 和 ${b} 的最大公因數（H.C.F.）= ${ans}（個禮袋）。`, en: `Find H.C.F. of ${a} and ${b} = ${ans} gift bags.` }
      };
    }
    const [m1, m2] = pick([[6, 8], [6, 9], [8, 12], [10, 15]]), ans = lcm(m1, m2);
    return {
      subType: 'm7_word',
      q: { zh: `紅色巴士每 ${m1} 分鐘開出一班，藍色巴士每 ${m2} 分鐘開出一班。兩輛巴士同時開出後，最少要過多少分鐘才會再次同時開出？`, en: `Red bus departs every ${m1} mins and Blue bus every ${m2} mins. After departing together, at least how many minutes until they depart together again?` },
      ...numOpts(ans, [ans * 2, m1 + m2, Math.max(2, gcd(m1, m2))]),
      exp: { zh: `求 ${m1} 和 ${m2} 的最小公倍數（L.C.M.）= ${ans}（分鐘）。`, en: `Find L.C.M. of ${m1} and ${m2} = ${ans} minutes.` }
    };
  },

  m9() {
    const sc = pick([2, 5, 10]);
    const cats = pick([
      [{ zh: '蘋果', en: 'Apple' }, { zh: '橙', en: 'Orange' }, { zh: '芒果', en: 'Mango' }, { zh: '提子', en: 'Grape' }],
      [{ zh: '美術', en: 'Art' }, { zh: '合唱', en: 'Choir' }, { zh: '足球', en: 'Soccer' }, { zh: '編程', en: 'Code' }]
    ]);
    const cols = ['#fbbf24', '#38bdf8', '#f472b6', '#34d399'];
    const units = shuf([1, 2, 3, 4, 5, 6]).slice(0, 4);
    const vals = units.map(u => u * sc);
    const horiz = Math.random() < 0.45;
    const mkSvg = lang => {
      if (!horiz) {
        let grid = '', bars = '';
        for (let u = 0; u <= 6; u++) {
          const y = 122 - u * 17;
          grid += `<line x1="38" y1="${y}" x2="252" y2="${y}" stroke="rgba(148,163,184,0.25)"/><text x="32" y="${y + 3}" fill="#cbd5e1" font-size="10" text-anchor="end">${u * sc}</text>`;
        }
        cats.forEach((c, i) => {
          const x = 52 + i * 50, h = units[i] * 17, y = 122 - h;
          bars += `<rect x="${x}" y="${y}" width="28" height="${h}" rx="4" fill="${cols[i]}"/><text x="${x + 14}" y="137" fill="#f8fafc" font-size="10" font-weight="700" text-anchor="middle">${c[lang]}</text>`;
        });
        return `<svg viewBox="0 0 264 148" class="w-full max-w-[290px] h-36 mx-auto"><text x="145" y="13" fill="#fde68a" font-size="10.5" font-weight="700" text-anchor="middle">${lang === 'zh' ? `1 格代表 ${sc}` : `1 grid = ${sc}`}</text>${grid}<path d="M38,20 V122 H252" fill="none" stroke="#94a3b8" stroke-width="1.6"/>${bars}</svg>`;
      }
      let grid = '', bars = '';
      for (let u = 0; u <= 6; u++) {
        const x = 58 + u * 31;
        grid += `<line x1="${x}" y1="22" x2="${x}" y2="122" stroke="rgba(148,163,184,0.25)"/><text x="${x}" y="136" fill="#cbd5e1" font-size="10" text-anchor="middle">${u * sc}</text>`;
      }
      cats.forEach((c, i) => {
        const y = 28 + i * 23, w = units[i] * 31;
        bars += `<rect x="58" y="${y}" width="${w}" height="15" rx="3" fill="${cols[i]}"/><text x="52" y="${y + 11}" fill="#f8fafc" font-size="10" font-weight="700" text-anchor="end">${c[lang]}</text>`;
      });
      return `<svg viewBox="0 0 264 148" class="w-full max-w-[290px] h-36 mx-auto"><text x="145" y="13" fill="#fde68a" font-size="10.5" font-weight="700" text-anchor="middle">${lang === 'zh' ? `1 格代表 ${sc}` : `1 grid = ${sc}`}</text>${grid}<path d="M58,22 V122 H248" fill="none" stroke="#94a3b8" stroke-width="1.6"/>${bars}</svg>`;
    };
    const svgBi = { zh: mkSvg('zh'), en: mkSvg('en') };
    const chart = {
      type: 'barChart',
      title: bi('棒形圖', 'Bar chart'),
      unit: bi('', ''),
      scaleStep: sc,
      axisMax: sc * 6,
      divisions: 6,
      orientation: horiz ? 'horizontal' : 'vertical',
      categories: cats,
      values: vals
    };
    const makeScaffold = (targetIndices, caption, subSteps, hint = null) => ({
      step1Hint: hint || bi(
        `先確認刻度每一格代表 ${sc}，再沿刻度讀取題目提到的棒形。`,
        `Check that each interval represents ${sc}, then read the bars named in the question.`
      ),
      visual: { type: 'bar-chart-overlay', chart, targetIndices, caption },
      subSteps
    });
    const tp = rnd(1, 5);
    if (tp === 1) {
      const i = rnd(0, 3), ans = vals[i];
      return {
        subType: 'm9_read',
        q: { zh: `棒形圖中，「${cats[i].zh}」的數量是多少？`, en: `What is the value for "${cats[i].en}"?` },
        svgBi,
        ...numOpts(ans, [ans + sc, Math.max(sc, ans - sc), units[i]]),
        exp: { zh: `佔 ${units[i]} 格 × 每格 ${sc} = ${ans}。`, en: `${units[i]} grids × ${sc} = ${ans}.` },
        scaffold: makeScaffold([i], bi('紅色指引線連到目標棒形的數值；數一數它佔幾格。', 'The red guide points to the target bar value. Count how many intervals it covers.'), [
          scaffoldStep(`每 1 格代表多少？`, `How much does one interval represent?`, sc),
          scaffoldStep(`「${cats[i].zh}」的棒形佔幾格？`, `How many intervals tall is the ${cats[i].en} bar?`, units[i]),
          scaffoldStep(`${units[i]} × ${sc} = ?`, `${units[i]} × ${sc} = ?`, ans)
        ])
      };
    }
    if (tp === 2) {
      const mx = Math.max(...vals), mn = Math.min(...vals), ans = mx - mn;
      const maxIndex = vals.indexOf(mx), minIndex = vals.indexOf(mn);
      return {
        subType: 'm9_diff',
        q: { zh: '數量最多和最少的項目相差多少？', en: 'What is the difference between the highest and lowest bars?' },
        svgBi,
        ...numOpts(ans, [ans + sc, mx, mx + mn]),
        exp: { zh: `${mx} - ${mn} = ${ans}。`, en: `${mx} - ${mn} = ${ans}.` },
        scaffold: makeScaffold([maxIndex, minIndex], bi('比較紅色指引線標出的最高和最低棒形，再求相差。', 'Compare the highest and lowest bars marked by the red guides, then find their difference.'), [
          scaffoldStep(`最高的棒形（${cats[maxIndex].zh}）代表多少？`, `What value does the highest bar (${cats[maxIndex].en}) represent?`, mx),
          scaffoldStep(`最低的棒形（${cats[minIndex].zh}）代表多少？`, `What value does the lowest bar (${cats[minIndex].en}) represent?`, mn),
          scaffoldStep(`${mx} − ${mn} = ?`, `${mx} − ${mn} = ?`, ans)
        ])
      };
    }
    if (tp === 3) {
      const [i1, i2] = shuf([0, 1, 2, 3]).slice(0, 2);
      const ans = vals[i1] + vals[i2];
      return {
        subType: 'm9_sum',
        q: { zh: `「${cats[i1].zh}」和「${cats[i2].zh}」合共是多少？`, en: `What is the total of "${cats[i1].en}" and "${cats[i2].en}"?` },
        svgBi,
        ...numOpts(ans, [ans + sc, Math.max(1, ans - sc), Math.abs(vals[i1] - vals[i2])]),
        exp: { zh: `${vals[i1]} + ${vals[i2]} = ${ans}。`, en: `${vals[i1]} + ${vals[i2]} = ${ans}.` },
        scaffold: makeScaffold([i1, i2], bi('紅色指引線標出要相加的兩個棒形。', 'The red guides mark the two bars to add.'), [
          scaffoldStep(`「${cats[i1].zh}」代表多少？`, `What value does ${cats[i1].en} represent?`, vals[i1]),
          scaffoldStep(`「${cats[i2].zh}」代表多少？`, `What value does ${cats[i2].en} represent?`, vals[i2]),
          scaffoldStep(`${vals[i1]} + ${vals[i2]} = ?`, `${vals[i1]} + ${vals[i2]} = ?`, ans)
        ])
      };
    }
    if (tp === 4) {
      const ans = vals.reduce((s, v) => s + v, 0);
      return {
        subType: 'm9_sum',
        q: { zh: '棒形圖中四個項目的總數量是多少？', en: 'What is the total sum of all 4 items in the bar chart?' },
        svgBi,
        ...numOpts(ans, [ans + sc, Math.max(sc, ans - sc), Math.round(ans / sc)]),
        exp: { zh: `${vals.join(' + ')} = ${ans}。`, en: `${vals.join(' + ')} = ${ans}.` },
        scaffold: makeScaffold([0, 1, 2, 3], bi('逐項讀出四條棒形的數值，再把四個數相加。', 'Read each of the four bar values, then add them together.'), [
          ...cats.map((category, index) => scaffoldStep(`「${category.zh}」代表多少？`, `What value does ${category.en} represent?`, vals[index])),
          scaffoldStep(`${vals.join(' + ')} = ?`, `${vals.join(' + ')} = ?`, ans)
        ])
      };
    }
    const askMax = Math.random() < 0.5;
    const targetV = askMax ? Math.max(...vals) : Math.min(...vals);
    const ansIdx = vals.indexOf(targetV);
    const opts = cats.map(c => ({ zh: c.zh, en: c.en }));
    return {
      subType: 'm9_ext',
      q: askMax ? { zh: '棒形圖中哪個項目的數量最多？', en: 'Which item has the HIGHEST value?' } : { zh: '棒形圖中哪個項目的數量最少？', en: 'Which item has the LOWEST value?' },
      svgBi, opts, ansIdx, answer: cats[ansIdx],
      exp: { zh: `「${cats[ansIdx].zh}」的數值是 ${targetV}，為${askMax ? '最多' : '最少'}。`, en: `"${cats[ansIdx].en}" has ${targetV}, which is the ${askMax ? 'highest' : 'lowest'}.` },
      scaffold: makeScaffold([], bi('用同一把刻度比較每條棒形的高度，最高／最低者就是目標。', 'Compare all bar lengths using the same scale; choose the highest or lowest.'), [
        scaffoldStep(`每 1 格代表多少？`, `How much does one interval represent?`, sc),
        scaffoldStep(`${askMax ? '最高' : '最低'}棒形的數值是多少？`, `What is the value of the ${askMax ? 'highest' : 'lowest'} bar?`, targetV),
        {
          ...scaffoldStep(`哪個項目的數量${askMax ? '最多' : '最少'}？`, `Which item has the ${askMax ? 'highest' : 'lowest'} value?`, cats[ansIdx].zh),
          acceptedAnswers: [cats[ansIdx].en]
        }
      ])
    };
  },

  m10() {
    const tp = rnd(1, 7);
    if (tp === 1) {
      const a = rnd(10, 36), b = rnd(4, 12), c = rnd(3, 9), ans = a + b * c, trap = (a + b) * c;
      return { subType: 'm10_order', q: { zh: `計算：${a} + ${b} × ${c} = ?`, en: `Calculate: ${a} + ${b} × ${c} = ?` }, ...numOpts(ans, [trap, ans + c, Math.max(1, ans - b)]), exp: { zh: `先乘除後加減：先算 ${b}×${c}=${b * c}，再加 ${a} 得 ${ans}。`, en: `Multiply first: ${b}×${c}=${b * c}, then + ${a} = ${ans}.` } };
    }
    if (tp === 2) {
      const pMode = rnd(1, 3);
      if (pMode === 1) {
        const a = rnd(7, 22), b = rnd(5, 16), c = rnd(3, 8), ans = (a + b) * c, trap = a + b * c;
        return { subType: 'm10_paren', q: { zh: `計算：(${a} + ${b}) × ${c} = ?`, en: `Calculate: (${a} + ${b}) × ${c} = ?` }, ...numOpts(ans, [trap, ans + c, ans - c]), exp: { zh: `先算括號內 ${a}+${b}=${a + b}，再乘 ${c} 得 ${ans}。`, en: `Brackets first: ${a}+${b}=${a + b}, then × ${c} = ${ans}.` } };
      }
      if (pMode === 2) {
        const a = rnd(3, 9), b = rnd(18, 36), c = rnd(6, b - 4), ans = a * (b - c), trap = a * b - c;
        return { subType: 'm10_paren', q: { zh: `計算：${a} × (${b} - ${c}) = ?`, en: `Calculate: ${a} × (${b} - ${c}) = ?` }, ...numOpts(ans, [trap, ans + a, Math.max(1, ans - a)]), exp: { zh: `先算括號內 ${b}-${c}=${b - c}，再算 ${a}×${b - c}=${ans}。`, en: `Brackets first: ${b}-${c}=${b - c}, then ${a}×${b - c}=${ans}.` } };
      }
      const c = rnd(3, 8), ans = rnd(5, 14), sum = c * ans, a = rnd(8, sum - 6), b = sum - a;
      return { subType: 'm10_paren', q: { zh: `計算：(${a} + ${b}) ÷ ${c} = ?`, en: `Calculate: (${a} + ${b}) ÷ ${c} = ?` }, ...numOpts(ans, [ans + 1, Math.max(1, ans - 1), sum]), exp: { zh: `先算括號內 ${a}+${b}=${sum}，再除以 ${c} 得 ${ans}。`, en: `Brackets first: ${a}+${b}=${sum}, then ÷ ${c} = ${ans}.` } };
    }
    if (tp === 3) {
      const c = rnd(3, 9), q = rnd(4, 12), b = c * q;
      if (Math.random() < 0.5) {
        const a = rnd(q + 15, q + 48), ans = a - q;
        return { subType: 'm10_order', q: { zh: `計算：${a} - ${b} ÷ ${c} = ?`, en: `Calculate: ${a} - ${b} ÷ ${c} = ?` }, ...numOpts(ans, [a + q, Math.max(1, Math.round((a - b) / c)), ans + 2]), exp: { zh: `先乘除後加減：先算 ${b}÷${c}=${q}，再算 ${a}-${q}=${ans}。`, en: `Divide first: ${b}÷${c}=${q}, then ${a}-${q}=${ans}.` } };
      }
      const a = rnd(12, 38), ans = a + q;
      return { subType: 'm10_order', q: { zh: `計算：${a} + ${b} ÷ ${c} = ?`, en: `Calculate: ${a} + ${b} ÷ ${c} = ?` }, ...numOpts(ans, [Math.max(1, Math.round((a + b) / c)), ans + 2, Math.max(1, ans - 2)]), exp: { zh: `先乘除後加減：先算 ${b}÷${c}=${q}，再算 ${a}+${q}=${ans}。`, en: `Divide first: ${b}÷${c}=${q}, then ${a}+${q}=${ans}.` } };
    }
    if (tp === 4) {
      const c = rnd(3, 8), ans = rnd(5, 13), diff = c * ans, b = rnd(8, 22), a = diff + b;
      return { subType: 'm10_paren', q: { zh: `計算：(${a} - ${b}) ÷ ${c} = ?`, en: `Calculate: (${a} - ${b}) ÷ ${c} = ?` }, ...numOpts(ans, [ans + 2, Math.max(1, ans - 1), diff]), exp: { zh: `先算括號內 ${a}-${b}=${diff}，再除以 ${c} 得 ${ans}。`, en: `Brackets first: ${a}-${b}=${diff}, then ÷ ${c} = ${ans}.` } };
    }
    if (tp === 5) {
      const b = pick([4, 6, 8, 9]), c = pick([2, 3, 4]), q = rnd(4, 10), a = b * q, ans = q * c;
      const trap = (b * c > 0 && a % (b * c) === 0) ? a / (b * c) : ans + c;
      return {
        subType: 'm10_muldiv',
        q: { zh: `計算：${a} ÷ ${b} × ${c} = ?`, en: `Calculate: ${a} ÷ ${b} × ${c} = ?` },
        ...numOpts(ans, [trap, ans + b, Math.max(1, ans - 2)]),
        exp: { zh: `乘除混合要由左至右依序計算：先算 ${a} ÷ ${b} = ${q}，再算 ${q} × ${c} = ${ans}。`, en: `Calculate left to right: ${a} ÷ ${b} = ${q}, then ${q} × ${c} = ${ans}.` }
      };
    }
    if (tp === 6) {
      const a = rnd(6, 14), b = rnd(3, 7), c = rnd(4, 10), d = rnd(2, 5);
      const p1 = a * b, p2 = c * d;
      if (p1 > p2 + 6 && Math.random() < 0.5) {
        const ans = p1 - p2;
        return { subType: 'm10_twoprod', q: { zh: `計算：${a} × ${b} - ${c} × ${d} = ?`, en: `Calculate: ${a} × ${b} - ${c} × ${d} = ?` }, ...numOpts(ans, [ans + 10, p1 + p2, Math.max(1, ans - 4)]), exp: { zh: `先算兩組乘法：${a}×${b}=${p1}，${c}×${d}=${p2}，再相減得 ${p1} - ${p2} = ${ans}。`, en: `Multiply first: ${a}×${b}=${p1} and ${c}×${d}=${p2}, then ${p1} - ${p2} = ${ans}.` } };
      }
      const ans = p1 + p2;
      return { subType: 'm10_twoprod', q: { zh: `計算：${a} × ${b} + ${c} × ${d} = ?`, en: `Calculate: ${a} × ${b} + ${c} × ${d} = ?` }, ...numOpts(ans, [ans + 10, Math.abs(p1 - p2) || ans + 4, (a + c) * d]), exp: { zh: `先算兩組乘法：${a}×${b}=${p1}，${c}×${d}=${p2}，再相加得 ${p1} + ${p2} = ${ans}。`, en: `Multiply first: ${a}×${b}=${p1} and ${c}×${d}=${p2}, then ${p1} + ${p2} = ${ans}.` } };
    }
    if (Math.random() < 0.55) {
      const price = rnd(12, 24), qty = rnd(2, 4), spent = price * qty, paid = spent > 50 ? 100 : 50, ans = paid - spent;
      return {
        subType: 'm10_change',
        q: { zh: `每本故事書售 $${price}，美玲買了 ${qty} 本並付 $${paid}，應找回多少元？`, en: `Each storybook costs $${price}. May buys ${qty} books and pays $${paid}. How much change should she get?` },
        ...numOpts(ans, [spent, paid - price, ans + 10]),
        exp: { zh: `${paid} - ${price} × ${qty} = ${paid} - ${spent} = $${ans}。`, en: `${paid} - ${price} × ${qty} = ${paid} - ${spent} = $${ans}.` }
      };
    }
    const kids = rnd(4, 8), each = rnd(8, 14), tot = kids * each, ate = rnd(2, 5), ans = each - ate;
    return {
      subType: 'm10_change',
      q: { zh: `把 ${tot} 粒糖果平均分給包括小明在內的 ${kids} 位同學，小明吃了自己那份中的 ${ate} 粒後，他還餘多少粒？`, en: `${tot} candies are shared equally among ${kids} students including Ming. After eating ${ate} of his share, how many candies does Ming have left?` },
      ...numOpts(ans, [each, ans + 2, tot - ate]),
      exp: { zh: `${tot} ÷ ${kids} - ${ate} = ${each} - ${ate} = ${ans}（粒）。`, en: `${tot} ÷ ${kids} - ${ate} = ${each} - ${ate} = ${ans} candies.` }
    };
  }
};

export const GEN = Object.fromEntries(
  Object.entries({ ...BASE_GEN, ...GEN_EXTRA, ...GEN_SPACE, ...GEN_DATA }).map(([modId, generate]) => [
    modId,
    (...args) => {
      const question = generate(...args);
      return standardizeScaffold(question, modId, question.scaffold?.step1Hint || getFirstStepHint({ ...question, modId }));
    }
  ])
);

export function makeQ(modId, subType = '') {
  const genFn = GEN[modId] || GEN.m1;
  if (subType) {
    for (let i = 0; i < 36; i++) {
      const cand = { ...genFn(), modId };
      if (cand.subType === subType) return cand;
    }
  }
  return { ...genFn(), modId };
}

export function makeUniqueQ(modId, seenSet, subType = '') {
  let q = makeQ(modId, subType);
  for (let i = 0; i < 10; i++) {
    if (!seenSet || !seenSet.has(q.q.zh)) break;
    q = makeQ(modId, subType);
  }
  if (seenSet) seenSet.add(q.q.zh);
  return q;
}
