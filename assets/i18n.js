// Instant EN / 中文 bilingual support + searchable Bilingual Maths Glossary (92 core terms).
// Keeps verified English proofs and 452 exercise statements untouched for Bristol exam accuracy.
(function () {
  'use strict';
  const de = document.documentElement;
  const LANG_KEY = 'g07:lang';
  const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  function readInitialLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'zh' || q === 'en') {
        localStorage.setItem(LANG_KEY, q);
        return q;
      }
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (e) {}
    return de.dataset.lang === 'zh' ? 'zh' : 'en';
  }

  let curLang = readInitialLang();
  const isZh = () => curLang === 'zh';
  const t = (en, zh) => (curLang === 'zh' ? zh : en);

  // ---------- 1. Topic & extra page translations (20 topics + 4 extras per unit) ----------
  const TOPICS_ZH = {
    // MATH10015 Linear Algebra
    'l01-vectors-complex': {
      title: '向量、极坐标形式与复数',
      short: '向量与复数',
      labTag: 'W1 向量与复数',
      summary: '掌握向量与复数的运算，在直角坐标与极坐标形式间自由转换，并用几何直观验算结果。',
    },
    'l02-linear-systems': {
      title: '线性方程组、行化简与矩阵求逆',
      short: '线性方程组与求逆',
      labTag: 'W2 线性方程组',
      summary: '将线性方程组写作增广矩阵，系统运用高斯–若尔当消元法分类解集，并求解可逆矩阵的逆矩阵。',
    },
    'l03-determinants': {
      title: '行列式',
      short: '行列式',
      labTag: 'W3 行列式',
      summary: '行列式把方阵映射为标量，揭示矩阵可逆性、初等行变换效应以及几何面积/体积缩放比例。',
    },
    'l04-vector-spaces-span': {
      title: '向量空间、子空间与线性张成',
      short: '向量空间与张成',
      labTag: 'W4 线性张成',
      summary: '在一般域上定义向量空间、子空间与张成，严格检验子空间条件并将张成问题转化为线性方程组。',
    },
    'l05-independence-basis-dimension': {
      title: '线性无关、基与维数',
      short: '线性无关、基与维数',
      labTag: 'W5 基与维数',
      summary: '判定线性无关性，从参数解、方程或生成集求子空间的基，并利用维数论证大小、扩基与数域变化。',
    },
    'l07-linear-maps': {
      title: '线性映射、核、像与秩–零度定理',
      short: '线性映射与秩–零度',
      labTag: 'W7 线性映射',
      summary: '定义向量空间之间的线性映射与矩阵表示，并通过秩–零度定理联系核空间与像空间的维数。',
    },
    'l08-fields-isomorphism': {
      title: '域、有限域 Fₚ 上的向量空间与同构',
      short: '域与同构',
      labTag: 'W8 域与同构',
      summary: '将线性代数从实数推广到 F₂、F₃ 等一般数域，引入抽象向量空间，并在同构意义下分类有限维空间。',
    },
    'l09-change-of-basis': {
      title: '坐标、基变换与线性映射的矩阵',
      short: '基变换',
      labTag: 'W9 基变换',
      summary: '说明有序基如何赋予向量坐标列，如何用过渡矩阵转换坐标，以及线性映射在任意基下的矩阵表示。',
    },
    'l10-eigen-diagonalisation': {
      title: '特征值、特征向量与对角化',
      short: '特征值与对角化',
      labTag: 'W10 特征值',
      summary: '求解特征值与特征空间，判定矩阵能否对角化，并用对角化理解线性映射与计算矩阵高次幂。',
    },
    'l11-inner-products-unitary': {
      title: '内积、埃尔米特矩阵、酉矩阵与正规矩阵',
      short: '内积与酉矩阵',
      labTag: 'W11 内积与酉对角化',
      summary: '在实/复空间上用内积定义长度与正交性，引入埃尔米特、酉矩阵与正规矩阵及酉对角化定理。',
    },
    // MATH10027 Introduction to Pure Mathematics
    'p01-sets': {
      title: '集合与集合记号',
      short: '集合与记号',
      labTag: 'W1 集合',
      summary: '阅读、构造、运算、计数并证明关于集合的命题，建立大学纯数学的通用语言。',
    },
    'p02-logic-proof': {
      title: '逻辑、量词与证明方法',
      short: '逻辑与证明',
      labTag: 'W2 逻辑与证明',
      summary: '将数学陈述译为逻辑表达式，准确处理全称与存在量词，并为数论与集合命题选择恰当的证明策略。',
    },
    'p03-integers': {
      title: '整数：良序原理、带余除法、最大公约数与裴蜀恒等式',
      short: '整数与整除',
      labTag: 'W3 整数与裴蜀',
      summary: '理解良序原理如何支撑数学归纳法、带余除法、整除性、最大公约数、裴蜀恒等式与算术基本定理。',
    },
    'p04-real-numbers': {
      title: '实数：不等式、上下界、上确界与完备性',
      short: '实数与确界',
      labTag: 'W4 实数与上确界',
      summary: '求解实数不等式，并直接从定义出发证明上下界、上确界、下确界与实数完备性命题。',
    },
    'p05-functions': {
      title: '函数：单射、满射、双射、像与逆函数',
      short: '函数与逆映射',
      labTag: 'W5 函数',
      summary: '理解函数对元素与集合的映射，证明或反驳单射、满射与双射，并掌握复合函数与逆函数。',
    },
    'p07-cardinality-groups': {
      title: '基数、计数、置换与群公理',
      short: '基数与群公理',
      labTag: 'W7 基数与群',
      summary: '通过函数比较集合大小，运用抽屉原理与容斥原理计数，复合置换并检验群公理及其基本推论。',
    },
    'p08-permutations-dihedral-subgroups': {
      title: '二面体群、对称群、元素的阶与子群',
      short: '二面体群、对称群与子群',
      labTag: 'W8 对称群与子群',
      summary: '构造二面体群与对称群，利用轮换与幂次计算元素的阶，应用消去律并判定子群。',
    },
    'p09-cyclic-homomorphisms-products': {
      title: '循环群、同态、同构与直积',
      short: '循环群与直积',
      labTag: 'W9 循环群',
      summary: '探索循环子群与循环群，借助结构不变量检验同态与同构，并分析直积群中元素的阶与循环性。',
    },
    'p10-equivalence-modular': {
      title: '等价关系与模算术',
      short: '等价关系与模 n',
      labTag: 'W10 模算术',
      summary: '等价关系将集合划分为两两不相交的等价类；模 n 同余给出 ℤ/nℤ 的算术、逆元与一次同余方程。',
    },
    'p11-lagrange-countability': {
      title: '陪集、拉格朗日定理、费马–欧拉定理与可数集',
      short: '拉格朗日定理与可数性',
      labTag: 'W11 拉格朗日与欧拉',
      summary: '陪集将有限群等分，推出拉格朗日与费马–欧拉定理；双射与康托尔对角线法区分可数与不可数无穷集。',
    },
  };

  const EXTRAS_ZH = {
    summary: {
      title: '全课程总览',
      short: '全课程总览',
      summary: '以精炼形式汇总本课程全部定义、定理与核心方法，附快速回忆自测提示与闪卡。',
    },
    checklists: {
      title: '计算与证明检查清单',
      titlePure: '证明写作检查清单',
      short: '检查清单',
      summary: '汇总常用计算核验点与证明写作模板，用于自批练习与考前查漏补缺。',
    },
    mock: {
      title: '综合模拟真题练习',
      short: '综合模拟练习',
      summary: '两套打乱章节顺序的考试难度综合题（每套 90 分），附计时器与自评记分卡。',
    },
    plan: {
      title: '两周复习计划',
      short: '两周复习计划',
      summary: '按间隔重复与交叉练习编排的 14 天复习日程，从单章巩固平稳过渡到综合模考。',
    },
  };

  const LABS_ZH = {
    'matrix-2d': {
      unitBadge: 'MATH10015 · 第 3、7、9、10 周',
      title: '二维矩阵变换、行列式与特征向量',
      short: '矩阵变换与特征线',
      summary: '拖拽变换后的基向量 Ae₁、Ae₂ 或调节矩阵元素，实时观察网格变形、有向面积缩放 (det A)、实特征线与复共轭旋转缩放。',
    },
    'rref-stepper': {
      unitBadge: 'MATH10015 · 第 2、4、5、7 周',
      title: '分步高斯消元（最简行阶梯形 RREF）',
      short: '精确分数 RREF 单步演示',
      summary: '使用精确有理分数前后单步演示高斯–若尔当行化简——高亮主元、自由变量、秩–零度检验与参数解集。',
    },
    'projection-gs': {
      unitBadge: 'MATH10015 · 第 1、11 周',
      title: '向量投影、内积与施密特正交化',
      short: '正交投影与施密特正交化',
      summary: '在二维平面拖拽向量 u 与 v，观察正交投影、直角分解、柯西–施瓦茨比值与标准正交基；附可旋转三维施密特正交化视图。',
    },
    'complex-argand': {
      unitBadge: 'MATH10015 第 1 周 · MATH10027 第 9 周',
      title: '复平面（阿甘图）与 n 次单位根',
      short: '复平面与 n 次单位根',
      summary: '在阿甘图上操控 z₁、z₂ 演示复数加法、乘法、共轭与倒数，或求解 zⁿ = w 并标出循环群 μₙ 的本原生成元。',
    },
    'euclid-mod': {
      unitBadge: 'MATH10027 · 第 3、9、10、11 周',
      title: '欧几里得算法、裴蜀恒等式与 ℤ/nℤ 模时钟',
      short: '欧几里得、裴蜀与模 n 时钟',
      summary: '追踪每一步带余除法与回代，求得满足 ax + by = gcd(a, b) 的精确整数 x, y，并在 ℤ/nℤ 时钟上观察乘法弦图、循环幂次、单位与零因子。',
    },
    'epsilon-n': {
      unitBadge: 'MATH10027 · 第 4 周（衔接数学分析）',
      title: '数列收敛 (ε–N) 与上确界探索器',
      short: 'ε–N 收敛与上确界',
      summary: '调节 ε 邻域带与阈值 N，检验何时所有尾部项 n > N 都落入 (L − ε, L + ε)；附第 4 周上确界 ε 逼近性质模式。',
    },
    'bijection-logic': {
      unitBadge: 'MATH10027 · 第 1、2、5、7 周',
      title: '函数双射映射器与逻辑真值表',
      short: '双射映射与真值表',
      summary: '连线构造 f : A → B，即时判定良定义、单射、满射与双射并给出反例；附交互式真值表与自测模式。',
    },
  };

  const COURSES_ZH = {
    linear: {
      unit: 'MATH10015 · 线性代数',
      name: '线性代数',
      navFull: '线性代数',
      navShort: '线代',
      lede: '从向量与行化简到特征值与酉对角化：10 个专题，每章配有规范例题与四级渐进习题。',
    },
    pure: {
      unit: 'MATH10027 · 纯数学入门',
      name: '纯数学入门',
      navFull: '纯数学',
      navShort: '纯数',
      lede: '从集合、逻辑与整数到群论、拉格朗日定理与可数性：10 个专题，每章配有示范证明与四级渐进习题。',
    },
  };

  // Callout block kind bilingual labels
  const BKIND_ZH = {
    'Definition': '定义 · Definition',
    'Theorem': '定理 · Theorem',
    'Proposition': '命题 · Proposition',
    'Lemma': '引理 · Lemma',
    'Corollary': '推论 · Corollary',
    'Worked example': '例题 · Worked example',
    'Intuition': '直观理解 · Intuition',
    'Common mistake': '常见易错点 · Common mistake',
    'Watch out': '注意 · Watch out',
    'Note': '注记 · Note',
    'Aside': '补充 · Aside',
    'Recall': '自测回忆 · Recall',
    'Checklist': '检查清单 · Checklist',
    'Proof': '证明 · Proof',
  };

  const TIER_ZH = {
    'Warm-up': '热身 · Warm-up',
    'Standard': '标准 · Standard',
    'Exam level': '考试难度 · Exam level',
    'Challenge': '挑战 · Challenge',
    'Self-test': '闭卷自测 · Self-test',
  };

  const SUMMARY_ZH = {
    'Hint': '提示 · Hint',
    'Answer only': '仅看答案 · Answer only',
    'Answer': '答案 · Answer',
    'Full solution': '完整解答 · Full solution',
    'Solution': '解答 · Solution',
  };

  const H2_ZH = {
    'The big picture': '核心概览 · The big picture',
    'Key ideas': '核心概念 · Key ideas',
    'Worked examples': '规范例题 · Worked examples',
    'Common mistakes': '常见易错点 · Common mistakes',
    'Practice ladder': '分级练习 · Practice ladder',
    'Self-test (closed book)': '闭卷自测 · Self-test',
    'Connections': '知识联系 · Connections',
    'How the unit fits together': '课程知识脉络',
    'Topics': '全部专题',
    'Pulling it together': '总复习与工具',
    'How to use this page': '本页使用说明 · How to use this page',
    'Set A': 'A 卷 · Set A',
    'Set B': 'B 卷 · Set B',
    'After the set': '考后复盘 · After the set',
    'How the plan works': '计划编排原理 · How the plan works',
    'The fourteen days': '14 天复习日程 · The fourteen days',
    'The routine for a topic page': '单章复习流程 · The routine for a topic page',
    'Keep an error log': '建立错题本 · Keep an error log',
    'If you only have a few days': '考前冲刺方案 · If you only have a few days',
    'Before you start any question': '动笔前检查 · Before you start any question',
    'Before you write anything': '写证明前检查 · Before you write anything',
    'Proof templates': '常用证明模板 · Proof templates',
    'Writing the answer': '书写规范 · Writing the answer',
    'Before you hand in': '交卷前核查 · Before you hand in',
  };

  const BADGE_ZH = {
    'From tutorial notes': '源自习题课笔记',
    '+ revision supplement': '+ 复习补充',
    'From self-study pack': '源自自学讲义',
    'Written for revision': '复习专写',
  };

  const DT_ZH = {
    'In the lectures': '对应讲义',
    'Builds on': '前置专题',
    'Practice': '分级练习',
  };

  const HOME_PROSE_ZH = `
    <h2 id="how-to-use-these-notes">如何使用这套复习笔记</h2>
    <p>欢迎！无论你是从零系统复习、补齐某周落下的知识点，还是冲刺考前做题手感，本站面向<strong>布里斯托大学大一线性代数（MATH10015）与纯数学入门（MATH10027）全体同学</strong>免费开放。全部内容整理自习题课笔记并加以扩充，每个专题页面都采用统一结构：</p>
    <ol>
      <li><strong>核心概览（The big picture）</strong>——本章解决什么问题，以及学完后应掌握的能力清单。</li>
      <li><strong>核心概念（Key ideas）</strong>——用直白语言写出的定义与定理，每条紧跟直观理解。</li>
      <li><strong>规范例题（Worked examples）</strong>——每一步都写清依据，并以验算收尾。</li>
      <li><strong>常见易错点（Common mistakes）</strong>——批改作业中最常出现的失误与避坑方法。</li>
      <li><strong>分级练习（Practice ladder）</strong>——热身 → 标准 → 考试难度 → 挑战题；每题附默认折叠的提示与完整解答。</li>
      <li><strong>闭卷自测（Self-test）</strong>——六道不翻笔记的快速检测题。</li>
    </ol>
    <p>每门课还配有带<strong>快速回忆闪卡</strong>的全课程总览、证明与计算检查清单、带计时器与自评记分卡的综合模拟练习、两周复习计划、整门课可打印 A4 PDF，以及 <a href="labs/">7 个交互可视化实验台</a>，可直接动手拖拽矩阵、演示行化简、正交投影、复数方根、模时钟、收敛邻域带与双射映射。</p>
    <h2 id="revise-the-way-that-works">经验证高效的复习方式</h2>
    <ul>
      <li><strong>主动回忆而非反复重读。</strong>先合上解答尝试写出定义或解法再核对，效果远胜于反复通读讲义；请先做题、再看提示、最后看完整解答。</li>
      <li><strong>间隔重复。</strong>把同一专题拆成一周内三次短时复习，胜过考前一次性熬夜；两周复习计划已帮你排好节奏。</li>
      <li><strong>交叉混练。</strong>真正考试时题目不会标注属于第几周。掌握单章方法后，务必用综合模拟题训练「判断该用哪一招」。</li>
      <li><strong>向自己解释每一步。</strong>读例题或证明时，追问「这一步为何成立？用到了哪条定义？」，这是提升证明写作最有效的一条习惯。</li>
      <li><strong>整理错题本。</strong>记录每次出错的原因与正确写法，每次复习前先看一遍。</li>
      <li><strong>考前闭卷计时模考</strong>，并按评分点如实自评。</li>
    </ul>
    <p>你可以在每章顶部标记<strong>掌握程度</strong>（<code>◯</code> 未开始 · <code>◐</code> 复习中 · <code>●</code> 已掌握），在独立解出的习题上勾选<strong>已完成</strong>，或点<strong>标记</strong>留待重做。所有学习进度仅保存在当前浏览器的 <code>localStorage</code> 中（可在页脚导出或导入 JSON 备份）。匿名、无 Cookie 的第一方访问统计自动运行，不写入追踪 Cookie 也不记录原始 IP（随时可在页脚<strong>统计说明</strong>中停用）。按 <code>/</code> 搜索，按 <code>?</code> 查看快捷键。</p>
    <h2 id="a-note-on-what-this-is">关于本站说明</h2>
    <p>非官方可选复习资料，整理自周易潇潇（SEMT）习题课笔记，请以 Blackboard 官方讲义、习题纸与历年真题为准。这里的定义与定理偏向通俗直观表述，若与官方讲义或任课教师措辞有出入，一律以讲义和老师为准。文中如 “Section 9.3” 的标注对应官方讲义章节；本站习题均非照搬官方作业、测验或评分题，也不构成对考题的任何预测。</p>`;

  // ---------- 2. Bilingual Maths Glossary (92 core MATH10015 & MATH10027 terms) ----------
  // Format: [unit ('linear'|'pure'), en, zh, symbol, noteZh]
  const GLOSSARY = [
    // Linear Algebra (46 terms)
    ['linear', 'Vector', '向量', 'v ∈ ℝⁿ', '具有大小与方向（或属于向量空间）的对象'],
    ['linear', 'Scalar', '标量 / 数量', 'λ ∈ 𝔽', '来自数域 ℝ、ℂ 或 𝔽ₚ 的数'],
    ['linear', 'Dot product / inner product', '点积 / 内积', 'u · v, ⟨u, v⟩', '定义长度、夹角与正交性的双线性/半双线性形式'],
    ['linear', 'Norm (length)', '范数（模长）', '‖v‖ = √⟨v,v⟩', '向量的长度，满足正定性、齐次性与三角不等式'],
    ['linear', 'Unit vector', '单位向量', '‖q‖ = 1', '范数为 1 的向量'],
    ['linear', 'Cauchy–Schwarz inequality', '柯西–施瓦茨不等式', '|⟨u,v⟩| ≤ ‖u‖‖v‖', '等号成立当且仅当 u, v 线性相关'],
    ['linear', 'Polar form', '极坐标形式', 'z = r e^(iθ)', 'r = |z| 为模长，θ = arg(z) 为辐角'],
    ['linear', 'Complex conjugate', '复共轭', 'z̄ = a − bi', '关于实轴对称，满足 z·z̄ = |z|²'],
    ['linear', 'Modulus / Argument', '模 / 辐角', '|z|, Arg(z)', '复数的极径与主辐角 (−π, π]'],
    ['linear', 'De Moivre’s theorem', '棣莫弗定理', '(cosθ+i sinθ)ⁿ', '等于 cos(nθ) + i sin(nθ)'],
    ['linear', 'Roots of unity', '单位根', 'zⁿ = 1, μₙ', '单位圆上的正 n 边形顶点，共 n 个'],
    ['linear', 'Augmented matrix', '增广矩阵', '[A | b]', '将系数矩阵 A 与右端列向量 b 拼在一起'],
    ['linear', 'Elementary row operation', '初等行变换', 'Rᵢ↔Rⱼ, kRᵢ, Rᵢ+kRⱼ', '不改变线性方程组解集的三种行变换'],
    ['linear', 'Row echelon form (REF)', '行阶梯形', 'REF', '每行首个非零元（主元）严格在上一行主元右侧'],
    ['linear', 'Reduced row echelon form (RREF)', '最简行阶梯形', 'RREF', '主元全为 1 且主元所在列其余元素全为 0，唯一存在'],
    ['linear', 'Pivot / leading entry', '主元 / 首非零元', 'piv', '阶梯形中每非零行的第一个非零元素'],
    ['linear', 'Free variable', '自由变量', 't, s ∈ 𝔽', '无主元的列对应的未知数，可任意取值'],
    ['linear', 'Consistent / inconsistent system', '相容（有解）/ 不相容（无解）', '0 = c (c≠0)', '出现 [0…0 | c] (c≠0) 则方程组无解'],
    ['linear', 'Homogeneous system', '齐次线性方程组', 'Ax = 0', '至少有零解 x = 0；解集即 ker(A)'],
    ['linear', 'Invertible / singular matrix', '可逆（非奇异）/ 奇异矩阵', 'A⁻¹, det A ≠ 0', '方阵可逆 ⇔ det A ≠ 0 ⇔ rank A = n'],
    ['linear', 'Transpose / conjugate transpose', '转置 / 共轭转置', 'Aᵀ, A* (Aᴴ)', '复矩阵中 A* = (Ā)ᵀ'],
    ['linear', 'Determinant', '行列式', 'det(A)', '方阵的有向体积缩放因子，决定可逆性'],
    ['linear', 'Cofactor / minor', '代数余子式 / 余子式', 'Cᵢⱼ = (−1)ⁱ⁺ʲMᵢⱼ', '用于拉普拉斯展开与伴随矩阵'],
    ['linear', 'Trace', '迹', 'tr(A) = Σ aᵢᵢ', '主对角线元素之和，等于特征值之和（计重数）'],
    ['linear', 'Vector space', '向量空间', 'V over 𝔽', '满足 8 条加法与数乘公理的集合'],
    ['linear', 'Subspace', '子空间', 'W ≤ V', '非空（含 0）且对加法与数乘封闭的子集'],
    ['linear', 'Linear combination', '线性组合', 'Σ cᵢ vᵢ', '有限个向量的标量加权和'],
    ['linear', 'Span', '线性张成 / 生成子空间', 'span(S)', '集合 S 中向量所有有限线性组合构成的子空间'],
    ['linear', 'Linear independence', '线性无关', 'Σ cᵢvᵢ=0 ⇒ cᵢ=0', '只有平凡（全零）线性组合能得到零向量'],
    ['linear', 'Basis', '基', 'ℬ = (v₁,…,vₙ)', '既线性无关又能张成整个空间的向量组'],
    ['linear', 'Dimension', '维数', 'dim V', '向量空间任意一组基所含向量的个数'],
    ['linear', 'Linear map (transformation)', '线性映射 / 线性变换', 'T : V → W', '保持加法与数乘：T(αu+βv) = αT(u)+βT(v)'],
    ['linear', 'Kernel (null space)', '核（零空间）', 'ker(T)', '所有满足 T(v) = 0 的向量 v ∈ V 组成的子空间'],
    ['linear', 'Image (range / column space)', '像（值域 / 列空间）', 'im(T), col(A)', '所有 T(v) 组成的 W 的子空间'],
    ['linear', 'Rank / nullity', '秩 / 零度', 'rank, nullity', 'rank(T)=dim im(T)，nullity(T)=dim ker(T)'],
    ['linear', 'Rank–nullity theorem', '秩–零度定理', 'rank + nullity = dim V', '有限维线性映射最核心的维数恒等式'],
    ['linear', 'Field / finite field', '域 / 有限域', '𝔽, 𝔽ₚ = ℤ/pℤ', '加减乘除（除零外）封闭的代数结构；p 为素数时 ℤ/pℤ 是域'],
    ['linear', 'Coordinate vector', '坐标向量', '[v]_ℬ', 'v 在有序基 ℬ 下的系数列向量'],
    ['linear', 'Change-of-basis matrix', '基变换矩阵 / 过渡矩阵', 'P_{ℬ→𝒞}', '在不同有序基的坐标间进行转换的可逆矩阵'],
    ['linear', 'Similar matrices', '相似矩阵', 'B = P⁻¹AP', '同一线性算子在不同基下的矩阵，特征值/迹/行列式相同'],
    ['linear', 'Eigenvalue / eigenvector', '特征值 / 特征向量', 'Av = λv (v ≠ 0)', '在变换 A 下仅发生伸缩的非零向量及其伸缩倍数'],
    ['linear', 'Characteristic polynomial', '特征多项式', 'p_A(λ) = det(A−λI)', '其根即矩阵 A 的全部特征值'],
    ['linear', 'Eigenspace', '特征空间', 'E_λ = ker(A−λI)', '特征值 λ 对应的所有特征向量并上零向量'],
    ['linear', 'Algebraic / geometric multiplicity', '代数重数 / 几何重数', 'a_λ, g_λ = dim E_λ', '恒有 1 ≤ g_λ ≤ a_λ；可对角化 ⇔ 总和满且 g_λ = a_λ'],
    ['linear', 'Diagonalisable matrix', '可对角化矩阵', 'A = PDP⁻¹', '存在由特征向量构成的基，可将矩阵相似化为对角阵'],
    ['linear', 'Orthogonal / orthonormal basis', '正交基 / 标准正交基', '⟨qᵢ,qⱼ⟩ = δᵢⱼ', '两两正交（且均为单位长）的基'],
    ['linear', 'Orthogonal projection', '正交投影', 'proj_u(v)', 'v 在 span(u) 上的最佳逼近，残差 v − proj_u(v) ⊥ u'],
    ['linear', 'Gram–Schmidt process', '格拉姆–施密特正交化', 'uₖ = vₖ − Σ proj', '将线性无关向量组逐步化为标准正交基的算法'],
    ['linear', 'Hermitian / symmetric matrix', '埃尔米特矩阵 / 实对称矩阵', 'A* = A / Aᵀ = A', '特征值必为实数，不同特征值的特征向量正交'],
    ['linear', 'Unitary / orthogonal matrix', '酉矩阵 / 正交矩阵', 'U*U = I / QᵀQ = I', '保持内积与长度，列向量构成标准正交基'],
    ['linear', 'Normal matrix', '正规矩阵', 'A*A = AA*', '在 ℂ 上可酉对角化的充要条件（谱定理）'],

    // Introduction to Pure Mathematics (41+ terms)
    ['pure', 'Set / element / subset', '集合 / 元素 / 子集', 'x ∈ A, A ⊆ B', 'A ⊆ B 指 ∀x (x ∈ A ⇒ x ∈ B)'],
    ['pure', 'Union / intersection / difference', '并集 / 交集 / 差集', 'A∪B, A∩B, A\\B', '基本集合运算；A 与 B 不交指 A ∩ B = ∅'],
    ['pure', 'Power set', '幂集', '𝒫(A)', '集合 A 所有子集构成的集合，|𝒫(A)| = 2^|A|'],
    ['pure', 'Cartesian product', '笛卡尔积', 'A × B', '所有有序对 (a, b) 组成的集合'],
    ['pure', 'Proposition / truth table', '命题 / 真值表', 'P, Q ∈ {T, F}', '有明确真假值的陈述及其所有真值组合表'],
    ['pure', 'Implication', '蕴含（若…则…）', 'P ⇒ Q', '等价于 ¬P ∨ Q；仅在 P 真 Q 假时为假'],
    ['pure', 'Converse / contrapositive', '逆命题 / 逆否命题', 'Q⇒P / ¬Q⇒¬P', '逆否命题与原命题等价；逆命题一般不等价'],
    ['pure', 'If and only if (biconditional)', '当且仅当（充要条件）', 'P ⇔ Q', '双向蕴含 (P ⇒ Q) ∧ (Q ⇒ P)'],
    ['pure', 'De Morgan’s laws', '德摩根律', '¬(P∧Q) ≡ ¬P∨¬Q', '对集合补集同样成立：(A∩B)ᶜ = Aᶜ∪Bᶜ'],
    ['pure', 'Universal / existential quantifier', '全称量词 / 存在量词', '∀, ∃', '取否定会互换量词：¬∀x P ≡ ∃x ¬P'],
    ['pure', 'Proof by contradiction', '反证法', '假设 ¬P ⇒ ⊥', '从结论的否定推导出矛盾'],
    ['pure', 'Counterexample', '反例', '∃x, ¬P(x)', '否定全称命题只需举出一个具体反例'],
    ['pure', 'Mathematical induction', '数学归纳法', '奠基 + 归纳步', '强归纳法假设对所有 k ≤ n 均成立'],
    ['pure', 'Well-ordering principle', '良序原理', 'WOP on ℕ', 'ℕ 的每个非空子集都有最小元，与归纳法等价'],
    ['pure', 'Division algorithm', '带余除法定理', 'a = qb + r', '存在唯一整数 q, r 使 0 ≤ r < b'],
    ['pure', 'Divisibility', '整除', 'd | a', '存在整数 k 使 a = dk（注意不要和分数 d/a 混淆）'],
    ['pure', 'Greatest common divisor', '最大公约数', 'gcd(a, b)', '同时整除 a 与 b 的最大正整数'],
    ['pure', 'Coprime (relatively prime)', '互素 / 互质', 'gcd(a, b) = 1', '最大公约数为 1；等价于存在整数 ax + by = 1'],
    ['pure', 'Euclidean algorithm', '欧几里得算法（辗转相除法）', 'rᵢ₋₁ = qᵢrᵢ + rᵢ₊₁', '最后一个非零余数即 gcd(a, b)'],
    ['pure', 'Bézout’s identity', '裴蜀恒等式', 'ax + by = gcd(a,b)', '由扩展欧几里得算法回代求出整数 x, y'],
    ['pure', 'Fundamental theorem of arithmetic', '算术基本定理', '唯一素因子分解', '每个 ≥ 2 的整数均可唯一分解为素数之积（不计次序）'],
    ['pure', 'Upper bound / bounded above', '上界 / 有上界', '∀x∈S, x ≤ M', '存在实数 M 大于等于集合中所有元素'],
    ['pure', 'Supremum (least upper bound)', '上确界（最小上界）', 'sup S', 's 是上界且 ∀ε>0 ∃x∈S 使 s−ε < x ≤ s'],
    ['pure', 'Infimum (greatest lower bound)', '下确界（最大下界）', 'inf S', '最大的下界；未必属于集合 S 本身'],
    ['pure', 'Completeness axiom', '完备性公理', 'ℝ 完备，ℚ 不完备', 'ℝ 中每个非空有上界子集在 ℝ 中都有上确界'],
    ['pure', 'Archimedean property', '阿基米德性质', '∀x∈ℝ ∃n∈ℕ, n>x', '自然数集无上界；等价于 ∀ε>0 ∃n 使 1/n < ε'],
    ['pure', 'Domain / codomain', '定义域 / 陪域（到达域）', 'f : A → B', 'A 为输入集合，B 为允许输出的目标集合'],
    ['pure', 'Well-defined function', '良定义函数', '唯一像', '每个 a ∈ A 有且仅有一个输出（对等价类定义时须检验与代表元无关）'],
    ['pure', 'Image / preimage', '像 / 原像', 'f(X), f⁻¹(Y)', 'f⁻¹(Y) = {a ∈ A : f(a) ∈ Y}，无需 f 可逆即可定义'],
    ['pure', 'Injective (one-to-one)', '单射（一对一）', 'f(x₁)=f(x₂)⇒x₁=x₂', '不同元素映射到不同像'],
    ['pure', 'Surjective (onto)', '满射（映上）', 'im(f) = B', '陪域中每个元素都有至少一个原像'],
    ['pure', 'Bijective (invertible)', '双射（一一对应）', '单射 ∧ 满射', '存在双边逆函数 f⁻¹ : B → A 的充要条件'],
    ['pure', 'Pigeonhole principle', '抽屉原理 / 鸽巢原理', '|A| > |B| ⇒ 非单射', '多于 m 个物体放入 m 个盒子，必有一盒 ≥ 2 个'],
    ['pure', 'Group / abelian group', '群 / 阿贝尔群（交换群）', '(G, ·)', '满足封闭性、结合律、单位元与逆元；若可交换则称阿贝尔群'],
    ['pure', 'Subgroup', '子群', 'H ≤ G', '非空且对乘法与取逆封闭（一步检验：a,b∈H ⇒ ab⁻¹∈H）'],
    ['pure', 'Order of a group / element', '群的阶 / 元素的阶', '|G|, ord(g)', '元素 g 的阶是使 gⁿ = e 的最小正整数 n'],
    ['pure', 'Symmetric / dihedral group', '对称群 / 二面体群', 'Sₙ, Dₙ (D₂ₙ)', 'n 元置换群（阶 n!）与正 n 边形对称群（阶 2n）'],
    ['pure', 'Disjoint cycle / transposition', '不相交轮换 / 对换', '(1 3 2), (i j)', '不相交轮换可交换，阶为各轮换长度的 lcm'],
    ['pure', 'Cyclic group / generator', '循环群 / 生成元', 'G = ⟨g⟩ ≅ Cₙ', '可由单个元素的幂次生成的群'],
    ['pure', 'Homomorphism / isomorphism', '群同态 / 群同构', 'φ(ab)=φ(a)φ(b), ≅', '保运算映射；双射同态即同构'],
    ['pure', 'Direct product', '直积群', 'G × H', '分量逐点运算；ord(g,h) = lcm(ord g, ord h)'],
    ['pure', 'Equivalence relation / class', '等价关系 / 等价类', '∼, [a]', '满足自反性、对称性与传递性；将集合划分为分划'],
    ['pure', 'Partition', '分划 / 划分', '⊔ Aᵢ = X', '由两两不相交的非空子集覆盖整个集合'],
    ['pure', 'Congruence modulo n', '模 n 同余', 'a ≡ b (mod n)', '定义为 n | (a − b)'],
    ['pure', 'Unit / zero divisor in ℤ/nℤ', '可逆元（单位）/ 零因子', '(ℤ/nℤ)×', '[a] 可逆 ⇔ gcd(a, n) = 1；个数为欧拉函数 φ(n)'],
    ['pure', 'Euler totient function', '欧拉函数', 'φ(n)', '1,…,n 中与 n 互素的整数个数'],
    ['pure', 'Coset (left / right)', '陪集（左陪集 / 右陪集）', 'gH, Hg', '所有左陪集大小均等于 |H| 且构成 G 的分划'],
    ['pure', 'Lagrange’s theorem', '拉格朗日定理', '|H| ∣ |G|', '有限群任意子群（及元素）的阶必整除群的阶'],
    ['pure', 'Fermat’s little / Euler’s theorem', '费马小定理 / 欧拉定理', 'a^φ(n) ≡ 1 (mod n)', 'gcd(a,n)=1 时成立；n=p 素数时为 a^(p−1) ≡ 1 (mod p)'],
    ['pure', 'Countable / uncountable set', '可数集 / 不可数集', 'ℕ, ℚ vs ℝ', '可与 ℕ（或有限集）建立双射；ℝ 由康托尔对角线法证不可数'],
    ['pure', 'Cantor’s diagonal argument', '康托尔对角线法', '构造新小数', '证明 (0,1) 与 ℝ 不可数的经典反证技巧'],
  ];

  // ---------- 3. Snapshot original English DOM text/HTML cleanly ----------
  const origHtml = new WeakMap();
  const origText = new WeakMap();
  const origAttr = new WeakMap();
  function snapHtml(el) {
    if (!origHtml.has(el)) origHtml.set(el, el.innerHTML);
    return origHtml.get(el);
  }
  function snapText(el) {
    if (!origText.has(el)) origText.set(el, el.textContent);
    return origText.get(el);
  }
  function setHtml(el, zhHtml) {
    if (!el) return;
    const en = snapHtml(el);
    el.innerHTML = isZh() ? zhHtml : en;
  }
  function setText(el, zhText) {
    if (!el) return;
    const en = snapText(el);
    el.textContent = isZh() ? zhText : en;
  }
  function setAttr(el, attr, zhVal) {
    if (!el) return;
    let m = origAttr.get(el);
    if (!m) { m = {}; origAttr.set(el, m); }
    if (!(attr in m)) m[attr] = el.getAttribute(attr);
    el.setAttribute(attr, isZh() ? zhVal : (m[attr] ?? ''));
  }

  const origDocTitle = document.title;

  function syncDom() {
    const zh = isZh();
    de.dataset.lang = curLang;
    de.lang = zh ? 'zh-CN' : 'en-GB';
    const built = document.body.dataset.built || '';

    // Language toggle button
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.innerHTML = zh
        ? '<span class="lang-full">EN</span><span class="lang-short" aria-hidden="true">EN</span>'
        : '<span class="lang-full">中文</span><span class="lang-short" aria-hidden="true">中</span>';
      langBtn.setAttribute('aria-label', zh ? 'Switch language to English' : '切换到中文');
      langBtn.title = zh ? 'Switch to English' : '切换到中文';
      langBtn.setAttribute('aria-pressed', String(zh));
    }

    // Personal-site EN <-> ZH links
    document.querySelectorAll('a[data-href-en][data-href-zh]').forEach(a => {
      a.setAttribute('href', zh ? a.dataset.hrefZh : a.dataset.hrefEn);
    });

    // Chinese-mode compact study bar
    const studyBar = document.getElementById('zh-study-bar');
    if (studyBar) {
      studyBar.hidden = !zh;
      const gbtn = studyBar.querySelector('[data-open-glossary]');
      if (gbtn) gbtn.textContent = `中英术语表 (${GLOSSARY.length} 词)`;
    }

    // Static data-i18n slots
    const disclaimerZh = '整理自 <a href="https://zhouyixiaoxiao.com/zh/" data-href-en="https://zhouyixiaoxiao.com/" data-href-zh="https://zhouyixiaoxiao.com/zh/" target="_blank" rel="noopener" data-zy-track="out:personal-site">周易潇潇</a>（SEMT）习题课笔记，面向布里斯托大学大一 MATH10015 与 MATH10027 全体同学开放——请以 Blackboard 官方讲义、习题纸、历年真题及任课教师讲授为准。';
    const staticHtml = {
      'skip': '跳至正文',
      'brand': '大一数学复习笔记',
      'menu': '目录',
      'side-topics': '按教学周排序的专题',
      'side-together': '总复习与工具',
      'side-labs': '交互可视化实验台',
      'side-pdf': '下载 A4 PDF',
      'unofficial': '非官方可选复习资料。',
      'disclaimer': disclaimerZh,
      'foot-elsewhere': '更多站点',
      'foot-term': `布里斯托大学 · 大一 MATH10015 &amp; MATH10027 · 2026/27 第一教学期 · 更新于 ${escH(built)}`,
      'foot-print': '打印本页',
      'foot-glossary': '中英术语表',
      'foot-shortcuts': '快捷键 (?)',
      'foot-export': '导出进度',
      'foot-import': '导入进度',
      'foot-analytics': '统计说明',
      'home-eyebrow': '布里斯托大学 · 大一 · MATH10015 &amp; MATH10027',
      'home-title': '线性代数与纯数学入门 · <span class="nowrap">复习笔记</span>',
      'home-tagline': '面向布里斯托大学大一 MATH10015 与 MATH10027 全体同学的开源复习笔记与交互可视化实验台——核心概念、规范例题、常见易错点与分级带解答习题。',
      'home-byline': '整理自 <a href="https://zhouyixiaoxiao.com/zh/" data-href-en="https://zhouyixiaoxiao.com/" data-href-zh="https://zhouyixiaoxiao.com/zh/" target="_blank" rel="noopener" data-zy-track="out:personal-site">周易潇潇</a>（SEMT）习题课笔记 · 2026/27 第一教学期',
      'hl-eyebrow': '交互实验台 · 7 个可视化图板',
      'hl-title': '让代数与证明动起来',
      'hl-desc': '拖拽基向量、单步演示精确有理数行化简、观察特征线、n 次单位根、裴蜀回代、ε–N 收敛邻域带与双射映射。',
      'hl-cta': '探索全部 7 个实验台 →',
      'author-kicker': '关于作者与更多站点',
      'author-bio': '布里斯托大学工程数学与技术学院（SEMT）博士研究员——研究随机游走的首达时间与 AI 智能体评测。',
      'ap-site': '个人主页',
      'as-kit-tag': '开源模板',
      'as-kit-desc': '驱动本站与 A4 KaTeX PDF 的开源复习笔记模板。',
      'as-fus-tag': '交互研究站点',
      'as-fus-desc': 'NeurIPS 2026 聚变平衡挑战赛——个人第 2 名。',
      'as-ime-tag': 'UKAIRS 2026 研究',
      'as-ime-desc': 'IME-Bench · 不打汉字、仅用拼音向编程智能体下指令的评测研究。',
    };
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (k in staticHtml) setHtml(el, staticHtml[k]);
    });

    // Update personal-site badge text inside author plate
    const siteSub = document.querySelector('.apill-primary .apill-sub');
    if (siteSub) setText(siteSub, 'zhouyixiaoxiao.com/zh');

    // Top nav links
    document.querySelectorAll('.top-courses a[data-nav-key]').forEach(a => {
      const k = a.dataset.navKey;
      const full = a.querySelector('.nav-full');
      const short = a.querySelector('.nav-short');
      if (k === 'linear' || k === 'pure') {
        setText(full, COURSES_ZH[k].navFull);
        setText(short, COURSES_ZH[k].navShort);
      } else if (k === 'labs') {
        setText(full, '实验台');
        setText(short, '实验');
      }
    });

    // Search input
    const q = document.getElementById('q');
    if (q) {
      setAttr(q, 'placeholder', '搜索笔记、习题与实验台…');
      setAttr(q, 'aria-label', '搜索复习笔记、习题与实验台');
    }

    // Back-to-top
    const toTop = document.getElementById('to-top');
    if (toTop) {
      setText(toTop, '↑ 返回顶部');
      setAttr(toTop, 'aria-label', '返回顶部');
    }

    // Sidebar
    const sideCourse = document.querySelector('.side-course[data-course-key]');
    if (sideCourse) {
      const ck = sideCourse.dataset.courseKey;
      if (COURSES_ZH[ck]) setText(sideCourse, COURSES_ZH[ck].name);
    }
    document.querySelectorAll('.side-list a[data-topic-slug]').forEach(a => {
      const slug = a.dataset.topicSlug;
      const tr = TOPICS_ZH[slug];
      if (!tr) return;
      const txtEl = a.querySelector('.side-txt');
      if (txtEl) {
        const enPlain = snapText(txtEl);
        setText(txtEl, tr.short);
        if (zh) a.title = enPlain;
        else a.removeAttribute('title');
      }
    });
    document.querySelectorAll('.side-list a[data-extra-slug]').forEach(a => {
      const slug = a.dataset.extraSlug;
      const tr = EXTRAS_ZH[slug];
      if (!tr) return;
      setText(a.querySelector('.side-txt'), tr.short);
    });

    // Homepage unit cards & lab strip & prose
    document.querySelectorAll('.unit[data-unit-key]').forEach(card => {
      const ck = card.dataset.unitKey;
      const cz = COURSES_ZH[ck];
      if (!cz) return;
      setText(card.querySelector('.unit-code'), cz.unit);
      setText(card.querySelector('.unit-name'), cz.name);
      setText(card.querySelector('.unit-lede'), cz.lede);
      const nT = card.dataset.topics || '10';
      const nEx = card.dataset.total || '';
      setText(card.querySelector('.unit-count'), `${nT} 个专题 · ${nEx} 道带解答习题`);
      setText(card.querySelector('.unit-go'), '进入课程 →');
    });
    document.querySelectorAll('.hl-card[data-lab-id]').forEach(card => {
      const lz = LABS_ZH[card.dataset.labId];
      if (lz) setText(card.querySelector('.hl-card-name'), lz.short);
    });
    const homeProse = document.querySelector('[data-home-prose]');
    if (homeProse) setHtml(homeProse, HOME_PROSE_ZH);

    // Course index page (/linear/, /pure/)
    const courseHome = document.querySelector('[data-course-home]');
    if (courseHome) {
      const ck = courseHome.dataset.courseHome;
      const cz = COURSES_ZH[ck];
      if (cz) {
        setText(courseHome.querySelector('.phead .eyebrow'), cz.unit);
        const h1 = courseHome.querySelector('.phead h1');
        if (h1) {
          const enH1 = snapHtml(h1);
          h1.innerHTML = zh ? `${escH(cz.name)}<span class="en-sub">${enH1}</span>` : enH1;
        }
        setText(courseHome.querySelector('.phead .lede'), cz.lede);
      }
      courseHome.querySelectorAll('[data-cta]').forEach(btn => {
        const c = btn.dataset.cta;
        if (c === 'start') setText(btn, `从第 ${btn.dataset.week || 1} 周开始`);
        else if (c === 'plan') setText(btn, '两周复习计划');
        else if (c === 'labs') setText(btn, '交互实验台');
        else if (c === 'pdf') setText(btn, '下载 A4 PDF（整门课）');
        else if (c === 'glossary') setText(btn, '中英术语表');
      });
      const mapCap = courseHome.querySelector('.map figcaption');
      if (mapCap) setText(mapCap, '箭头表示先修依赖关系，点击任意方框即可打开对应专题。');
      courseHome.querySelectorAll('.map a[data-map-slug]').forEach(a => {
        const slug = a.dataset.mapSlug;
        const nwk = a.querySelector('.nwk');
        const nt = a.querySelector('.nt');
        if (nwk) setText(nwk, `第 ${nwk.dataset.wk} 周`);
        if (nt && TOPICS_ZH[slug]) setText(nt, TOPICS_ZH[slug].short);
      });
      courseHome.querySelectorAll('a[data-topic-card]').forEach(a => {
        const slug = a.dataset.topicCard;
        const tr = TOPICS_ZH[slug];
        setText(a.querySelector('.wk'), `第 ${a.dataset.week} 周`);
        if (tr) {
          const st = a.querySelector('.tc-top-row strong');
          if (st) {
            const en = snapHtml(st);
            st.innerHTML = zh ? `${escH(tr.title)}<span class="en-sub">${en}</span>` : en;
          }
          setText(a.querySelector('.sum'), tr.summary);
        }
      });
      courseHome.querySelectorAll('a[data-extra-card]').forEach(a => {
        const slug = a.dataset.extraCard;
        const tr = EXTRAS_ZH[slug];
        if (!tr) return;
        const st = a.querySelector('strong');
        const tZh = (slug === 'checklists' && ck === 'pure' && tr.titlePure) ? tr.titlePure : tr.title;
        if (st) {
          const en = snapHtml(st);
          st.innerHTML = zh ? `${escH(tZh)}<span class="en-sub">${en}</span>` : en;
        }
        setText(a.querySelector('.sum'), tr.summary);
      });
    }

    // Topic & Extra pages
    const pageEl = document.querySelector('article.page[data-page]');
    if (pageEl) {
      const ck = pageEl.dataset.course;
      const slug = pageEl.dataset.slug;
      const wk = pageEl.dataset.week;
      const kind = pageEl.dataset.kind;
      const cz = COURSES_ZH[ck];
      const eyebrow = pageEl.querySelector('.phead .eyebrow');
      if (eyebrow && cz) {
        const enEy = snapHtml(eyebrow);
        if (zh) {
          const badges = [...eyebrow.querySelectorAll('.badge')].map(b => {
            const bt = snapText(b).trim();
            return `<span class="${b.className}">${escH(BADGE_ZH[bt] || bt)}</span>`;
          }).join('');
          eyebrow.innerHTML = `${escH(cz.unit)}${wk ? ` · 第 ${escH(wk)} 周` : ''} ${badges}`;
        } else {
          eyebrow.innerHTML = enEy;
        }
      }
      const tr = TOPICS_ZH[slug] || EXTRAS_ZH[slug];
      if (tr) {
        const h1 = pageEl.querySelector('.phead h1');
        const tZh = (slug === 'checklists' && ck === 'pure' && tr.titlePure) ? tr.titlePure : tr.title;
        if (h1) {
          const enH1 = snapHtml(h1);
          h1.innerHTML = zh ? `${escH(tZh)}<span class="en-sub">${enH1}</span>` : enH1;
        }
        setText(pageEl.querySelector('.phead .lede'), tr.summary);
      }
      pageEl.querySelectorAll('.pmeta dt').forEach(dt => {
        const raw = snapText(dt).trim();
        if (DT_ZH[raw]) setText(dt, DT_ZH[raw]);
      });
      pageEl.querySelectorAll('.pmeta a[data-prereq-slug]').forEach(a => {
        const trP = TOPICS_ZH[a.dataset.prereqSlug];
        if (trP) setText(a, trP.short);
      });
      // Translate tier labels inside practice pmeta row while keeping progress spans intact
      pageEl.querySelectorAll('.pmeta dd').forEach(dd => {
        if (!dd.querySelector('[data-progress]')) return;
        const first = dd.firstChild;
        if (first && first.nodeType === 3) {
          const en = snapText(first);
          if (zh) {
            first.textContent = en
              .replace(/\bwarm-up\b/gi, '热身')
              .replace(/\bstandard\b/gi, '标准')
              .replace(/\bexam level\b/gi, '考试难度')
              .replace(/\bchallenge\b/gi, '挑战')
              .replace(/\bself-test\b/gi, '自测');
          } else {
            first.textContent = en;
          }
        }
      });
      const tocLbl = pageEl.querySelector('.toc .toc-lbl');
      if (tocLbl) {
        const raw = snapText(tocLbl).trim();
        setText(tocLbl, raw === 'Jump to' ? '快速跳转' : '本页目录');
      }
      pageEl.querySelectorAll('.toc a').forEach(a => {
        const full = a.querySelector('.toc-full');
        const target = full || a;
        const raw = snapText(target).trim();
        if (H2_ZH[raw]) setText(target, H2_ZH[raw].split(' · ')[0]);
        else if (/^Week\s+(\d+)\s*[—–-]/i.test(raw)) {
          const m = raw.match(/^Week\s+(\d+)\s*[—–-]\s*(.*)$/i);
          if (m) setText(target, `第 ${m[1]} 周 — ${m[2]}`);
        }
      });
      pageEl.querySelectorAll('.wk-go').forEach(el => setText(el, '查看完整专题 →'));

      // Reset checklist / plan buttons
      const rChk = pageEl.querySelector('[data-reset-checklist]');
      if (rChk) setText(rChk, '重置勾选');
      const rPlan = pageEl.querySelector('[data-reset-plan]');
      if (rPlan) setText(rPlan, '重置天数');

      // Show/Hide all buttons (preserve active open state!)
      pageEl.querySelectorAll('[data-toggle-all]').forEach(b => {
        const enBase = snapText(b).trim().replace(/^Hide\b/i, 'Show');
        const open = b.classList.contains('on');
        const map = {
          'Show all hints': ['显示全部提示', '隐藏全部提示'],
          'Show all answers': ['显示全部答案', '隐藏全部答案'],
          'Show all solutions': ['显示全部解答', '隐藏全部解答'],
          'Show all recall answers': ['显示全部回忆答案', '隐藏全部回忆答案'],
        };
        const pair = map[enBase];
        if (zh && pair) b.textContent = open ? pair[1] : pair[0];
        else b.textContent = open ? enBase.replace(/^Show\b/, 'Hide') : enBase;
      });

      // Contextual lab callouts inside topic chapters
      pageEl.querySelectorAll('.lab-callout[data-lab-callout]').forEach(co => {
        const id = co.dataset.labCallout;
        const lz = LABS_ZH[id];
        if (!lz) return;
        const kick = co.querySelector('.lab-co-kicker');
        if (kick) {
          const enK = snapText(kick);
          const code = enK.split('·').slice(1).join('·').trim();
          setText(kick, `交互可视化实验台 · ${code}`);
        }
        setText(co.querySelector('.lab-co-title'), lz.title);
        setText(co.querySelector('.lab-co-desc'), lz.summary);
        setText(co.querySelector('.lab-co-btn'), '打开实验台 →');
      });

      // Standard H2 headings (preserving anchor `#`)
      pageEl.querySelectorAll('h2').forEach(h2 => {
        if (h2.classList.contains('wk-head')) return;
        const en = snapHtml(h2);
        const clone = h2.cloneNode(true);
        clone.querySelectorAll('.anchor').forEach(a => a.remove());
        const plain = (origText.get(h2) || clone.textContent.trim());
        if (!origText.has(h2)) origText.set(h2, plain);
        if (H2_ZH[plain]) {
          const anchor = h2.querySelector('.anchor');
          const anchorHtml = anchor ? anchor.outerHTML : '';
          h2.innerHTML = zh ? `${anchorHtml}${escH(H2_ZH[plain])}` : en;
        }
      });

      // Tier H3 headings
      pageEl.querySelectorAll('h3.tierhead').forEach(h3 => {
        const en = snapHtml(h3);
        const clone = h3.cloneNode(true);
        clone.querySelectorAll('.anchor').forEach(a => a.remove());
        const plain = origText.get(h3) || clone.textContent.trim();
        if (!origText.has(h3)) origText.set(h3, plain);
        const found = Object.entries(TIER_ZH).find(([k]) => k.toLowerCase() === plain.toLowerCase());
        if (found) {
          const anchor = h3.querySelector('.anchor');
          const anchorHtml = anchor ? anchor.outerHTML : '';
          h3.innerHTML = zh ? `${anchorHtml}${escH(found[1])}` : en;
        }
      });

      // Callout block labels (.bkind)
      pageEl.querySelectorAll('.bkind').forEach(el => {
        const raw = snapText(el).trim();
        if (BKIND_ZH[raw]) setText(el, BKIND_ZH[raw]);
      });

      // Exercise tier badge & reveal <summary> labels
      pageEl.querySelectorAll('.exercise .tier').forEach(el => {
        const raw = snapText(el).trim();
        if (TIER_ZH[raw]) setText(el, TIER_ZH[raw]);
      });
      pageEl.querySelectorAll('details.reveal > summary').forEach(el => {
        const raw = snapText(el).trim();
        if (SUMMARY_ZH[raw]) setText(el, SUMMARY_ZH[raw]);
      });

      // Prev / Next chapter nav
      const prevA = document.querySelector('.pn a.prev');
      if (prevA) {
        setText(prevA.querySelector('span'), '上一章');
        const s = prevA.dataset.slug;
        const pTr = TOPICS_ZH[s] || EXTRAS_ZH[s];
        if (pTr) setText(prevA.querySelector('.pn-t'), pTr.short);
      }
      const nextA = document.querySelector('.pn a.next');
      if (nextA) {
        setText(nextA.querySelector('span'), '下一章');
        const s = nextA.dataset.slug;
        const nTr = TOPICS_ZH[s] || EXTRAS_ZH[s];
        if (nTr) setText(nextA.querySelector('.pn-t'), nTr.short);
      }

      if (kind === 'summary') {
        const fcBtn = document.getElementById('start-flashcards');
        if (fcBtn) {
          const m = (fcBtn.textContent || '').match(/\((\d+)\)/);
          const cnt = m ? ` (${m[1]})` : '';
          fcBtn.textContent = zh ? `开始闪卡自测${cnt}` : `Practice flashcards${cnt}`;
        }
      }
    }

    // Course home H2s
    if (courseHome) {
      courseHome.querySelectorAll('h2').forEach(h2 => {
        const raw = snapText(h2).trim();
        if (H2_ZH[raw]) setText(h2, H2_ZH[raw]);
      });
    }

    // Labs Hub page (/labs/)
    const labsRoot = document.getElementById('labs-root');
    if (labsRoot) {
      setText(labsRoot.querySelector('.labs-hero .eyebrow'), '交互实验台 · MATH10015 & MATH10027');
      setText(labsRoot.querySelector('.labs-hero h1'), '交互式数学可视化实验台');
      setText(labsRoot.querySelector('.labs-hero .lede'), '7 个可动手操作的可视化图板，与严谨证明对照验证直觉——拖拽基向量、单步演示精确有理数行化简、探索 n 次单位根、模算术时钟、ε–N 收敛带与双射映射。');
      setText(labsRoot.querySelector('.labs-filter-bar .ctrl-hint'), '支持鼠标、触控与键盘 · 双击任意滑块重置 · 100% 本地浏览器运行');
      labsRoot.querySelectorAll('[data-lab-filter]').forEach(btn => {
        const f = btn.dataset.labFilter;
        const en = snapText(btn);
        const m = en.match(/\((\d+)\)/);
        const c = m ? ` (${m[1]})` : '';
        if (f === 'all') setText(btn, `全部实验台${c}`);
        else if (f === 'linear') setText(btn, `线性代数${c}`);
        else if (f === 'pure') setText(btn, `纯数学入门${c}`);
      });
      labsRoot.querySelectorAll('.li-card[data-lab-id]').forEach(card => {
        const id = card.dataset.labId;
        const lz = LABS_ZH[id];
        if (!lz) return;
        const codeEl = card.querySelector('.li-code');
        if (codeEl) {
          const en = snapText(codeEl);
          setText(codeEl, en.replace('Linear Algebra', '线性代数').replace('Pure Maths', '纯数学'));
        }
        setText(card.querySelector('.li-title'), lz.short);
      });
      labsRoot.querySelectorAll('.lab-sec[data-lab-id]').forEach(sec => {
        const id = sec.dataset.labId;
        const lz = LABS_ZH[id];
        if (!lz) return;
        const badge = sec.querySelector('.lab-kicker span:nth-child(2)');
        if (badge) setText(badge, lz.unitBadge);
        const h2 = sec.querySelector('.lab-head h2');
        if (h2) {
          const en = snapHtml(h2);
          h2.innerHTML = zh ? `${escH(lz.title)}<span class="en-sub">${en}</span>` : en;
        }
        setText(sec.querySelector('.lab-desc'), lz.summary);
        sec.querySelectorAll('.lab-links a[data-lab-topic]').forEach(a => {
          const tr = TOPICS_ZH[a.dataset.labTopic];
          if (tr) setText(a, `${tr.labTag} →`);
        });
      });
    }

    // Document title
    if (!zh) {
      document.title = origDocTitle;
    } else if (document.body.classList.contains('c-home')) {
      document.title = '线性代数与纯数学入门 · 复习笔记 · 布里斯托大学';
    } else if (labsRoot) {
      document.title = '交互式数学实验台 · 大一数学复习笔记';
    } else if (courseHome) {
      const cz = COURSES_ZH[courseHome.dataset.courseHome];
      if (cz) document.title = `${cz.name} · 大一数学复习笔记`;
    } else if (pageEl) {
      const slug = pageEl.dataset.slug;
      const ck = pageEl.dataset.course;
      const tr = TOPICS_ZH[slug] || EXTRAS_ZH[slug];
      const cz = COURSES_ZH[ck];
      if (tr && cz) {
        const tZh = (slug === 'checklists' && ck === 'pure' && tr.titlePure) ? tr.titlePure : tr.title;
        document.title = `${tZh} · ${cz.name} · 大一数学复习笔记`;
      }
    }

    if (glOverlay && !glOverlay.hidden) renderGlossaryChrome();
  }

  // ---------- 4. Bilingual Maths Glossary Modal ----------
  let glOverlay = null, glOpener = null, glFilter = 'all', glQuery = '';

  function closeGlossary() {
    if (!glOverlay || glOverlay.hidden) return;
    glOverlay.hidden = true;
    document.body.classList.remove('modal-open');
    if (glOpener && typeof glOpener.focus === 'function') {
      try { glOpener.focus(); } catch (e) {}
    }
    glOpener = null;
  }

  function renderGlossaryRows() {
    if (!glOverlay) return;
    const tbody = glOverlay.querySelector('[data-gl-body]');
    const meta = glOverlay.querySelector('[data-gl-meta]');
    const empty = glOverlay.querySelector('[data-gl-empty]');
    const q = glQuery.trim().toLowerCase();
    const hits = GLOSSARY.filter(([u, en, zh, sym, note]) => {
      if (glFilter !== 'all' && u !== glFilter) return false;
      if (!q) return true;
      return en.toLowerCase().includes(q) || zh.toLowerCase().includes(q) || sym.toLowerCase().includes(q) || note.toLowerCase().includes(q);
    });
    const zh = isZh();
    meta.textContent = zh
      ? `显示 ${hits.length} / ${GLOSSARY.length} 条核心术语（中英文/符号均可检索）`
      : `Showing ${hits.length} of ${GLOSSARY.length} core terms (search in English, Chinese, or symbol)`;
    if (!hits.length) {
      tbody.innerHTML = '';
      empty.hidden = false;
      empty.textContent = zh ? '未找到匹配术语，请尝试更短的关键词（如 “eigen”、“核”、“陪集”）。' : 'No matching terms. Try a shorter keyword such as "eigen", "coset", or "特征值".';
      return;
    }
    empty.hidden = true;
    tbody.innerHTML = hits.map(([u, en, zhTerm, sym, note]) => {
      const badge = u === 'linear' ? (zh ? '线代' : 'LA') : (zh ? '纯数' : 'PM');
      return `<tr>
        <td><span class="gl-en">${escH(en)}</span><span class="gl-unit is-${u}">${badge}</span></td>
        <td><span class="gl-zh">${escH(zhTerm)}</span></td>
        <td><span class="gl-sym">${escH(sym)}</span></td>
        <td><span class="gl-note">${escH(note)}</span></td>
      </tr>`;
    }).join('');
  }

  function renderGlossaryChrome() {
    if (!glOverlay) return;
    const zh = isZh();
    const nLin = GLOSSARY.filter(g => g[0] === 'linear').length;
    const nPur = GLOSSARY.filter(g => g[0] === 'pure').length;
    glOverlay.querySelector('#gl-heading').textContent = zh ? '中英核心数学术语表' : 'EN–ZH Mathematical Glossary';
    glOverlay.querySelector('[data-gl-close]').setAttribute('aria-label', zh ? '关闭术语表' : 'Close glossary');
    const inp = glOverlay.querySelector('[data-gl-search]');
    inp.placeholder = zh ? '输入英文、中文或符号筛选，如 eigenvalue / 特征值 / ker…' : 'Filter by English, Chinese or symbol, e.g. eigenvalue / 特征值 / ker…';
    glOverlay.querySelector('[data-gl-tab="all"]').textContent = zh ? `全部 (${GLOSSARY.length})` : `All (${GLOSSARY.length})`;
    glOverlay.querySelector('[data-gl-tab="linear"]').textContent = zh ? `线性代数 (${nLin})` : `Linear (${nLin})`;
    glOverlay.querySelector('[data-gl-tab="pure"]').textContent = zh ? `纯数学 (${nPur})` : `Pure (${nPur})`;
    const ths = glOverlay.querySelectorAll('.gl-table thead th');
    const heads = zh ? ['英文术语', '中文译名', '常用记号', '简要说明'] : ['English term', '中文', 'Notation', 'Quick note'];
    ths.forEach((th, i) => { if (heads[i]) th.textContent = heads[i]; });
    renderGlossaryRows();
  }

  function openGlossary(opener) {
    if (!glOverlay) {
      glOverlay = document.createElement('div');
      glOverlay.className = 'gl-overlay';
      glOverlay.hidden = true;
      glOverlay.innerHTML = `
        <div class="gl-dialog" role="dialog" aria-modal="true" aria-labelledby="gl-heading">
          <div class="fc-top">
            <span class="fc-title" id="gl-heading"></span>
            <button type="button" class="fc-close" data-gl-close aria-label="Close">✕</button>
          </div>
          <div class="gl-controls">
            <input type="search" class="gl-search" data-gl-search autocomplete="off">
            <div class="gl-tabs" role="tablist" aria-label="Filter glossary by unit">
              <button type="button" class="on" role="tab" aria-selected="true" data-gl-tab="all"></button>
              <button type="button" role="tab" aria-selected="false" data-gl-tab="linear"></button>
              <button type="button" role="tab" aria-selected="false" data-gl-tab="pure"></button>
            </div>
          </div>
          <div class="gl-meta" data-gl-meta></div>
          <div class="gl-list-wrap">
            <table class="gl-table">
              <thead><tr><th></th><th></th><th></th><th></th></tr></thead>
              <tbody data-gl-body></tbody>
            </table>
            <div class="gl-empty" data-gl-empty hidden></div>
          </div>
        </div>`;
      document.body.appendChild(glOverlay);
      glOverlay.querySelector('[data-gl-close]').addEventListener('click', closeGlossary);
      glOverlay.addEventListener('click', e => { if (e.target === glOverlay) closeGlossary(); });
      glOverlay.querySelector('[data-gl-search]').addEventListener('input', e => {
        glQuery = e.target.value;
        renderGlossaryRows();
      });
      glOverlay.querySelectorAll('[data-gl-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          glFilter = btn.dataset.glTab;
          glOverlay.querySelectorAll('[data-gl-tab]').forEach(b => {
            const on = b === btn;
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', String(on));
          });
          renderGlossaryRows();
        });
      });
      document.addEventListener('keydown', e => {
        if (glOverlay && !glOverlay.hidden && e.key === 'Escape') {
          e.preventDefault();
          closeGlossary();
        }
      });
    }
    glOpener = opener || document.activeElement;
    renderGlossaryChrome();
    glOverlay.hidden = false;
    document.body.classList.add('modal-open');
    glOverlay.querySelector('[data-gl-search]').focus();
    if (window.__zyTrack) window.__zyTrack('study:glossary', '', {onceKey: 'study:glossary'});
  }

  function setLang(next, opts) {
    const lang = next === 'zh' ? 'zh' : 'en';
    const changed = lang !== curLang;
    curLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    syncDom();
    window.dispatchEvent(new CustomEvent('g07:langchange', {detail: {lang}}));
    if (changed && (!opts || opts.track !== false) && window.__zyTrack) {
      window.__zyTrack(lang === 'zh' ? 'btn:lang-zh' : 'btn:lang-en', '', {cooldownMs: 300});
    }
  }

  // Expose Chinese keyword lookup for search bar enhancement
  function zhSearchTerms(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q || !/[\u4e00-\u9fff]/.test(q)) return [];
    const out = new Set();
    for (const [, en, zhTerm] of GLOSSARY) {
      if (zhTerm.toLowerCase().includes(q)) {
        en.toLowerCase().split(/[/(),–—-]+/).map(s => s.trim()).filter(s => s.length >= 3).forEach(w => out.add(w));
      }
    }
    for (const [slug, tr] of Object.entries(TOPICS_ZH)) {
      if (tr.title.includes(q) || tr.short.includes(q)) out.add(slug.replace(/^[lp]\d+-/, '').replace(/-/g, ' '));
    }
    return [...out].slice(0, 6);
  }

  window.G07I18N = {
    getLang: () => curLang,
    isZh,
    t,
    setLang,
    syncDom,
    openGlossary,
    closeGlossary,
    zhSearchTerms,
    TOPICS_ZH,
    EXTRAS_ZH,
    LABS_ZH,
    COURSES_ZH,
    GLOSSARY,
  };

  function boot() {
    const isStaticZh = de.dataset.staticZh === '1';
    if (isStaticZh) curLang = 'zh';
    const btn = document.getElementById('lang-toggle');
    if (btn) {
      btn.addEventListener('click', () => setLang(isZh() ? 'en' : 'zh', {track: true}));
    }
    document.querySelectorAll('[data-open-glossary]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        openGlossary(el);
      });
    });
    if (!isStaticZh) {
      syncDom();
    }
    if (curLang === 'zh') window.dispatchEvent(new CustomEvent('g07:langchange', {detail: {lang: 'zh'}}));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true});
  else boot();
})();
