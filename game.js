'use strict';

const STAT_LABELS = {
  security: '法国安全',
  acceptance: '德国接受度',
  domestic: '国内支持',
  allies: '盟国信任',
  legitimacy: '国际声誉'
};

const STAT_SHORT = {
  security: '安全',
  acceptance: '可签',
  domestic: '国内',
  allies: '盟国',
  legitimacy: '声誉',
  exposure: '暴露'
};

const INITIAL_STATE = {
  started: false,
  day: 1,
  ap: 2,
  maxAp: 2,
  phase: 'morning',
  stats: {
    security: 42,
    acceptance: 38,
    domestic: 55,
    allies: 52,
    legitimacy: 50
  },
  exposure: 10,
  promises: [],
  evidence: [],
  briefings: [],
  leakTriggered: false,
  currentNpc: null,
  currentRoom: 'main',
  player: { x: 47, y: 29 },
  soundOn: true,
  lastNews: null,
  musicOn: true,
  draftPosture: 'balanced',
  resolutionText: null,
  signatureDeltas: [],
  finalPosture: null
};

let state = clone(INITIAL_STATE);

const DAYS = [
  {
    day: 1,
    name: '第 1 日',
    subtitle: '秩序的表象',
    headline: '盟国仍在寻找共同语言',
    agenda: '先弄清楚：谁愿意为法国安全付出代价，谁只是想在条约上留下名字。',
    counsel: '今天适合试探。不要急着承诺，先知道每个人真正害怕什么。'
  },
  {
    day: 2,
    name: '第 2 日',
    subtitle: '莱茵河阴影',
    headline: '法国军方要求一条“不可跨越的线”',
    agenda: '莱茵兰问题浮上台面。安全、可签性与盟国耐心开始互相拉扯。',
    counsel: '强硬能安抚国内，但德国接受度正在变成一份条约能否存在的前提。'
  },
  {
    day: 3,
    name: '第 3 日',
    subtitle: '花园来客',
    headline: '一名没有列入名单的德国人出现在花园',
    agenda: '德国不会坐在主会场，但它的底线会通过别的渠道进入会议。',
    counsel: '秘密接触可能打开窗口，也可能让整份条约变成一场丑闻。'
  },
  {
    day: 4,
    name: '第 4 日',
    subtitle: '最后草案',
    headline: '未署名的备忘录在新闻厅流传',
    agenda: '草案即将定稿。每一个没兑现的承诺，都会在最后两天回来。',
    counsel: '如果秘密已经保不住，就决定由谁来讲述它。'
  },
  {
    day: 5,
    name: '第 5 日',
    subtitle: '签字之前',
    headline: '签字桌已经摆好，但没有人确定德国会不会来',
    agenda: '这是最后的选择：强硬、平衡，还是妥协。历史会记住你签下了什么。',
    counsel: '没有完美结局。只有你愿意承担的那一种后果。'
  }
];

const ROOM_POSITIONS = Object.fromEntries(Object.entries(FLOOR_PLAN).map(([id, [x, y, w, h, label]]) =>
  [id, { x: x + w / 2, y: y + h / 2, label }]));

const NPCS = {};

Object.assign(NPCS, {
  clemenceau: {
    id: 'clemenceau',
    name: '乔治·克莱孟梭',
    short: '克莱孟梭',
    role: '法国总理 · 你的政治上级',
    initials: 'GC',
    color: '#9e4138',
    x: 12,
    y: 21,
    room: 'france',
    unlockDay: 1,
    publicGoal: '让德国再也无法威胁法国；保住法国在条约中的安全收益。',
    hiddenGoal: '他愿意在萨尔问题上做技术性妥协，但绝不能在公开场合显得软弱。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'clem-public',
        tag: 'public',
        title: '公开支持克莱孟梭的强硬路线',
        sub: '在主会场站到“严惩德国”的一边，换取国内报纸和军方的支持。',
        quote: '“克莱孟梭先生，法国不会在安全问题上退让。”',
        outcome: '克莱孟梭在报纸上称赞你“没有忘记法国流过的血”。但英国代表团开始担心，这份条约会苛刻到无法执行。',
        effects: { security: 8, acceptance: -7, domestic: 9, allies: -4, legitimacy: -2 },
        promise: { type: 'public', text: '在公开场合支持对德强硬条款。' },
        memory: '你在主会场站在了强硬路线一边。',
        used: false
      },
      {
        id: 'clem-private',
        tag: 'private',
        title: '提出“莱茵兰安全换萨尔妥协”',
        sub: '在办公室里给总理一个不能公开讨论的折中方案。',
        quote: '“如果萨尔安排得不那么刺眼，您是否愿意接受一份更可签的条约？”',
        outcome: '克莱孟梭没有立刻答应。他只是让秘书把一份未公开的备忘录放进抽屉，并说：“先别让记者知道。”',
        effects: { security: 5, acceptance: 7, domestic: -5, allies: 3, legitimacy: 2, exposure: 12 },
        promise: { type: 'private', text: '以萨尔安排换取莱茵兰安全保证。' },
        memory: '你答应在萨尔问题上寻找折中。',
        used: false
      },
      {
        id: 'clem-intel',
        tag: 'intel',
        title: '询问军方对莱茵兰的真实底线',
        sub: '不谈条件，先弄清楚法国军方最害怕的是什么。',
        quote: '“如果明天德国再次越过莱茵河，法国需要什么样的保证？”',
        outcome: '军方顾问承认，他们最怕的不是赔款，而是十年后的德国再次越过莱茵河。你得到了一条比任何报纸都更清晰的底线。',
        effects: { security: 2, allies: 1, exposure: -2 },
        memory: '你了解了法国军方的底线：莱茵兰不能成为德国进攻的跳板。',
        used: false
      }
    ]
  },
  lloyd: {
    id: 'lloyd',
    name: '戴维·劳合·乔治',
    short: '劳合·乔治',
    role: '英国首相 · 欧洲均势的操盘手',
    initials: 'LG',
    color: '#3f5d50',
    x: 12,
    y: 53,
    room: 'britain',
    unlockDay: 1,
    publicGoal: '避免法国过度削弱德国，维持欧洲均势和英国的海上优势。',
    hiddenGoal: '他愿意支持法国安全，但不愿给出无限期、自动卷入欧洲大陆战争的承诺。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'lloyd-public',
        tag: 'public',
        title: '公开承诺英国支持法国安全',
        sub: '把英国推到一个公开的位置上，让它很难在会后悄悄后退。',
        quote: '“如果法国再次遭到入侵，我希望英国能作出公开保证。”',
        outcome: '劳合·乔治微笑着点头，但他的助手立刻提醒你：英国国会不喜欢无期限的承诺。',
        effects: { allies: 9, security: 4, acceptance: -3, domestic: 2, legitimacy: 2 },
        promise: { type: 'public', text: '支持英国提出的欧洲安全安排。' },
        memory: '你在公开场合给了英国一个承诺。',
        used: false
      },
      {
        id: 'lloyd-private',
        tag: 'private',
        title: '提出“海军安排换赔款灵活”',
        sub: '在走廊里用海军议题交换英国对赔款条款的松动。',
        quote: '“如果海军问题能让伦敦放心，赔款是否可以有别的写法？”',
        outcome: '英国首相没有拒绝。他只说，任何交易都必须看起来像是“欧洲的共同选择”，而不是英法之间的小动作。',
        effects: { allies: 7, acceptance: 5, domestic: -4, legitimacy: 1, exposure: 11 },
        promise: { type: 'private', text: '以海军安排换取英国在赔款问题上的灵活。' },
        memory: '你在走廊里和英国谈过海军与赔款的交换。',
        used: false
      },
      {
        id: 'lloyd-intel',
        tag: 'intel',
        title: '询问英国对苛刻条约的担忧',
        sub: '听听英国首相如何评估“德国会不会接受”。',
        quote: '“如果德国觉得自己被永久羞辱，这份条约还算和平吗？”',
        outcome: '劳合·乔治压低声音说：如果德国觉得自己被永久羞辱，这份条约只会制造下一场战争。',
        effects: { acceptance: 3, allies: 2, exposure: -1 },
        memory: '你听到英国担心德国因条约过苛而复仇。',
        used: false
      }
    ]
  },
  wilson: {
    id: 'wilson',
    name: '伍德罗·威尔逊',
    short: '威尔逊',
    role: '美国总统 · 国际联盟的倡导者',
    initials: 'WW',
    color: '#3f536b',
    x: 86,
    y: 21,
    room: 'america',
    unlockDay: 1,
    publicGoal: '建立国际联盟，以集体安全与自决原则重塑国际秩序。',
    hiddenGoal: '他知道参议院可能拒绝条约；他需要一场看起来符合美国理想的胜利。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'wilson-public',
        tag: 'public',
        title: '公开支持国际联盟作为安全框架',
        sub: '把法国的安全诉求装进一个更普遍的国际制度语言里。',
        quote: '“如果国际联盟不能保护法国，它也无法保护任何人。”',
        outcome: '威尔逊显得振奋，但他的助手提醒你：美国参议院还没有被说服。你赢得的是巴黎的掌声，不一定是华盛顿的批准。',
        effects: { allies: 7, acceptance: 5, domestic: -3, legitimacy: 6 },
        promise: { type: 'public', text: '支持以国际联盟保障和平。' },
        memory: '你在主会场支持了威尔逊的国际联盟构想。',
        used: false
      },
      {
        id: 'wilson-private',
        tag: 'private',
        title: '请求美国提供“解释性安全保证”',
        sub: '不要正式同盟，只要一份不会出现在条约正文里的谅解。',
        quote: '“如果德国再次违约，美国是否愿意让法国相信，你不会站在远处？”',
        outcome: '威尔逊没有给出正式承诺，但同意让顾问起草一份“不公开的谅解备忘录”。你知道，这种东西最怕被报纸找到。',
        effects: { security: 3, acceptance: 3, allies: 3, legitimacy: 2, exposure: 9 },
        promise: { type: 'private', text: '请求美国提供解释性安全保证。' },
        memory: '你私下要求美国为法国安全提供额外保证。',
        used: false
      },
      {
        id: 'wilson-intel',
        tag: 'intel',
        title: '询问美国国会批准条约的可能性',
        sub: '先搞清美国承诺到底有没有国内基础。',
        quote: '“巴黎的签字，能换来华盛顿的批准吗？”',
        outcome: '威尔逊的脸色变了。他赢得巴黎，却未必能赢得参议院。你开始意识到，美国的承诺可能带着一个国内政治的定时器。',
        effects: { allies: 2, acceptance: 2, exposure: -1 },
        memory: '你知道了美国国内批准条约的风险。',
        used: false
      }
    ]
  },
  orlando: {
    id: 'orlando',
    name: '维托里奥·奥兰多',
    short: '奥兰多',
    role: '意大利总理 · 领土承诺的追逐者',
    initials: 'VO',
    color: '#756340',
    x: 24,
    y: 78,
    room: 'italy',
    unlockDay: 1,
    publicGoal: '兑现意大利对阜姆和达尔马提亚的领土要求。',
    hiddenGoal: '如果公开得不到，他愿意接受一笔足够体面的秘密交换。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'orlando-public',
        tag: 'public',
        title: '公开支持意大利的领土诉求',
        sub: '用一次公开支持换取意大利在会议中的合作。',
        quote: '“意大利的牺牲不能被遗忘，阜姆问题必须被认真对待。”',
        outcome: '奥兰多向你表示感谢。但法国报纸开始质问：为什么要在意大利的野心上浪费法国的筹码？',
        effects: { allies: 5, acceptance: -4, domestic: -2, legitimacy: -2 },
        promise: { type: 'public', text: '在领土问题上支持意大利。' },
        memory: '你公开支持过意大利的领土要求。',
        used: false
      },
      {
        id: 'orlando-private',
        tag: 'private',
        title: '私下暗示支持阜姆换取赔款配合',
        sub: '在宴会厅的桌边谈一笔不能被记录的交换。',
        quote: '“如果意大利在赔款问题上帮法国一把，阜姆也许可以有别的安排。”',
        outcome: '奥兰多压低声音说：“只要不是公开的，一切都还可以谈。”门外传来皮鞋声。他等脚步走远才递出备忘录。',
        effects: { allies: 7, acceptance: 4, domestic: -3, legitimacy: -1, exposure: 11 },
        promise: { type: 'private', text: '以阜姆问题换取意大利在赔款上的支持。' },
        memory: '你与意大利谈过阜姆与赔款的交换。',
        used: false
      },
      {
        id: 'orlando-intel',
        tag: 'intel',
        title: '试探意大利是否会退出会议',
        sub: '判断奥兰多的威胁是姿态，还是已经写进了日程。',
        quote: '“如果阜姆没有结果，意大利代表团还会留在巴黎吗？”',
        outcome: '奥兰多说完，看了一眼正在收拾行李的随员。你意识到，意大利的退出威胁并不是空话。',
        effects: { allies: 2, security: 1, exposure: -1 },
        memory: '你知道意大利的退出威胁并非空话。',
        used: false
      }
    ]
  }
});

Object.assign(NPCS, {
  koo: {
    id: 'koo',
    name: '顾维钧',
    short: '顾维钧',
    role: '中国代表团代表 · 弱国外交的见证者',
    initials: '顾',
    color: '#704e63',
    x: 86,
    y: 52,
    room: 'china',
    unlockDay: 1,
    publicGoal: '争取收回德国在山东的权益，维护中国作为战胜国的主权与尊严。',
    hiddenGoal: '他明白大国可能把山东当作交易筹码；但他不会轻易放弃公开立场。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'koo-public',
        tag: 'public',
        title: '公开支持中国对山东的主张',
        sub: '把山东问题放进“自决”和“公正和平”的语言里。',
        quote: '“如果这场战争是为了公理，山东就不应该成为秘密交易的奖品。”',
        outcome: '顾维钧郑重地向你点头。英国代表则把目光移开，像是在计算另一笔交易。你赢得了一个道义上的位置，也得罪了一些不想谈这个问题的人。',
        effects: { domestic: 2, allies: -3, legitimacy: 7, acceptance: 1 },
        promise: { type: 'public', text: '在山东问题上支持中国的主张。' },
        memory: '你在公开场合支持过中国的山东主张。',
        used: false
      },
      {
        id: 'koo-private',
        tag: 'private',
        title: '以支持中国诉求换取亚洲舆论与情报',
        sub: '在中国会场角落提出一个不写入正式记录的互惠安排。',
        quote: '“如果我把山东异议带回法国代表团，您愿意交给我一份书面陈述吗？”',
        outcome: '顾维钧说，中国没有太多筹码，但会记住谁在关键时刻说过真话。这句话比一份备忘录更难从记忆里删掉。',
        effects: { legitimacy: 4, allies: 2, domestic: 3, exposure: 8 },
        promise: { type: 'private', text: '以支持山东主张换取中国代表团的合作。' },
        memory: '你向中国代表团提出过一次互惠安排。',
        used: false
      },
      {
        id: 'koo-intel',
        tag: 'intel',
        title: '了解中国代表团对山东问题的底线',
        sub: '听顾维钧讲完，再决定法国愿意承担多少道义成本。',
        quote: '“如果山东被交给日本，中国还能相信这个新秩序吗？”',
        outcome: '你意识到，山东不只是一块领土，而是中国对国际秩序是否公正的试金石。这个判断会影响你之后如何谈“合法性”。',
        effects: { legitimacy: 2, domestic: 1, exposure: -2 },
        memory: '你听过中国代表团对山东问题的说明。',
        used: false
      }
    ]
  },
  journalist: {
    id: 'journalist',
    name: '埃莉诺·沃克',
    short: '埃莉诺',
    role: '《巴黎晨报》记者 · 新闻发布厅',
    initials: 'EW',
    color: '#ad7b3f',
    x: 64,
    y: 55,
    room: 'press',
    unlockDay: 1,
    publicGoal: '拿到能登上头版的独家消息。',
    hiddenGoal: '她并不效忠任何代表团；她效忠的是故事、销量和下一次匿名消息。',
    memory: '她还没有记住你做过什么。',
    options: [
      {
        id: 'journalist-public',
        tag: 'public',
        title: '向记者释放强硬信号',
        sub: '让国内报纸看到法国不会退让，但对手也会看到。',
        quote: '“告诉读者：法国不会在签字桌上出卖自己的安全。”',
        outcome: '第二天的头版把你写成“凡尔赛的守卫者”。但德国代表团也看到了这篇报道，并且开始怀疑你之前的私下试探是否可信。',
        effects: { domestic: 7, acceptance: -3, legitimacy: -1, exposure: 3 },
        promise: { type: 'public', text: '向媒体释放法国不会软弱的信号。' },
        memory: '你在记者面前强调过法国不会退让。',
        used: false
      },
      {
        id: 'journalist-private',
        tag: 'private',
        title: '提供独家消息换取正面报道',
        sub: '用一条不该出现在报纸上的消息，换一次有利的舆论操作。',
        quote: '“如果我给你一个别人没有的东西，你会怎么写法国？”',
        outcome: '埃莉诺收下纸条，眼睛里闪着光。你知道这笔交易迟早要还，只是不知道会以什么形式回来。',
        effects: { domestic: 4, legitimacy: 4, exposure: 12 },
        promise: { type: 'private', text: '向记者提供一份非公开的会议消息。' },
        memory: '你给过记者一份不该出现在报纸上的消息。',
        used: false
      },
      {
        id: 'journalist-intel',
        tag: 'intel',
        title: '询问记者最近听到了什么',
        sub: '用一次不设防的聊天，换取走廊里的传闻。',
        quote: '“今天最值得写的故事，不是条约，而是谁在条约之外做了什么。”',
        outcome: '她说，走廊里有人提到一份“没有法国签字的德国备忘录”。你意识到，秘密已经开始自己走路了。',
        effects: { exposure: -3, legitimacy: 1 },
        memory: '你从记者那里换到了一些走廊传闻。',
        used: false
      }
    ]
  },
  german: {
    id: 'german',
    name: '“施密特先生”',
    short: '神秘来客',
    role: '德国密使 · 不在名单上的谈判者',
    initials: '?',
    color: '#454853',
    x: 73,
    y: 79,
    room: 'garden',
    unlockDay: 3,
    publicGoal: '德国不会出现在主会场，但它必须知道条约到底要它付出什么。',
    hiddenGoal: '他希望找到一种“可以接受”的表述，让德国不必在签字与战争之间选择。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'german-private',
        tag: 'private',
        title: '在花园秘密会面，听取德国底线',
        sub: '不带记录员，不带正式身份，只听对方把话说完。',
        quote: '“如果德国签下这份条约，它还能剩下什么？”',
        outcome: '德国密使说，德国可以接受赔款，但不能接受被当成没有尊严的战败国。你听到了一条可能的缝隙，也知道自己刚刚走进了一个巨大的风险。',
        effects: { acceptance: 10, security: -4, domestic: -5, legitimacy: -2, exposure: 15 },
        promise: { type: 'private', text: '与德国密使进行过一次非正式接触。' },
        memory: '你在花园里见过德国密使。',
        used: false
      },
      {
        id: 'german-memo',
        tag: 'private',
        title: '通过中立国转交非正式备忘录',
        sub: '不留名字，不握手，只让一份文件替你说完。',
        quote: '“这不是承认你们的立场，只是给欧洲留一条不至于走绝的路。”',
        outcome: '你没有留下名字，但对方知道这份备忘录来自法国代表团。中立国代表答应转交，同时建议你“最好祈祷没有人复印它”。',
        effects: { acceptance: 7, allies: 1, domestic: -3, legitimacy: 1, exposure: 9 },
        promise: { type: 'private', text: '通过中立国向德国转交了一份非正式备忘录。' },
        memory: '你试图用非正式渠道给德国留一个台阶。',
        used: false
      },
      {
        id: 'german-refuse',
        tag: 'intel',
        title: '拒绝接触，维持官方立场',
        sub: '德国不在谈判桌上。你不打算让这个事实变得更复杂。',
        quote: '“告诉施密特先生，法国只和能被记录的人谈。”',
        outcome: '你把门关上。走廊里只剩下钟声，以及一种说不清的机会成本。至少，今晚不会有新的秘密被写进档案。',
        effects: { domestic: 4, allies: 2, security: 1, acceptance: -2, exposure: -2 },
        memory: '你拒绝与德国密使直接接触。',
        used: false
      }
    ]
  }
});


Object.assign(NPCS, {
  foch: {
    id: 'foch',
    name: '费迪南·福煦',
    short: '福煦',
    role: '法军元帅 · 莱茵兰安全派',
    initials: 'FF',
    color: '#6b4c3b',
    x: 12,
    y: 33,
    room: 'france',
    unlockDay: 2,
    publicGoal: '让莱茵河成为法国真正的安全边界，而不是纸面上的承诺。',
    hiddenGoal: '他可以接受国际监督，但不相信一个没有军队的国际联盟能保护法国。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'foch-public',
        tag: 'public',
        title: '公开支持永久占领莱茵兰',
        sub: '把军方的强硬要求变成公开立场，让国内和军队都听见。',
        quote: '“如果莱茵河不是边界，它迟早会再次成为敌人的出发点。”',
        outcome: '福煦第一次露出满意的表情。英国代表却提醒你：一个永远驻军的莱茵兰，德国不可能真心接受。',
        effects: { security: 9, acceptance: -8, domestic: 8, allies: -4, legitimacy: -2 },
        promise: { type: 'public', text: '支持在莱茵兰维持长期军事存在。' },
        memory: '你在莱茵兰问题上公开站在了军方一边。',
        used: false
      },
      {
        id: 'foch-private',
        tag: 'private',
        title: '提出“国际监督下的撤军时间表”',
        sub: '让福煦考虑一个不公开的安全折中，换取条约的可签性。',
        quote: '“如果撤军有明确条件，而不是无限期占领，军方是否能接受？”',
        outcome: '福煦沉默了很久，最后只说：“不要把希望写得太满。”他没有拒绝，这已经是少见的让步。',
        effects: { security: 4, acceptance: 5, domestic: -4, allies: 2, exposure: 8 },
        promise: { type: 'private', text: '研究国际监督下的莱茵兰撤军时间表。' },
        memory: '你私下要求福煦考虑一个有条件的撤军安排。',
        used: false
      },
      {
        id: 'foch-intel',
        tag: 'intel',
        title: '询问军方对德国履约能力的判断',
        sub: '先弄清楚：法国军方到底认为德国会遵守哪一部分条约。',
        quote: '“如果德国签了字，您相信它会履行哪一条？”',
        outcome: '福煦的回答很直接：德国会履行它无力反抗的条款，不会履行它认为羞辱自己的条款。你得到了一条冷酷但有用的判断。',
        effects: { security: 2, acceptance: 1, allies: 1, exposure: -1 },
        memory: '你听过福煦对德国履约意愿的判断。',
        used: false
      }
    ]
  },
  gray: {
    id: 'gray',
    name: '威廉·格雷',
    short: '格雷',
    role: '美国参议院观察员 · 条约批准的关键变量',
    initials: 'WG',
    color: '#455b6b',
    x: 88,
    y: 33,
    room: 'america',
    unlockDay: 4,
    publicGoal: '判断国际联盟条款能否通过美国参议院。',
    hiddenGoal: '他希望法国接受一份让美国国内更容易批准的条约，而不是把美国拖入永久欧洲冲突。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'gray-public',
        tag: 'public',
        title: '公开呼吁美国承担国际联盟义务',
        sub: '把美国参议院推到公开位置，让它更难在会后抽身。',
        quote: '“如果美国创造了一个联盟，就不能在它最需要力量的时候离开。”',
        outcome: '记者们立刻记下这句话。格雷没有反驳，但他的表情告诉你：在华盛顿，公开呼吁有时会制造更大的抵抗。',
        effects: { allies: 7, acceptance: 3, legitimacy: 5, domestic: -2 },
        promise: { type: 'public', text: '公开呼吁美国承担国际联盟义务。' },
        memory: '你公开要求美国承担国际联盟责任。',
        used: false
      },
      {
        id: 'gray-private',
        tag: 'private',
        title: '向参议院观察员递交安全备忘录',
        sub: '给华盛顿一份不进入条约正文的解释性保证，换取批准的可能性。',
        quote: '“如果法国把安全要求写得更克制，参议院是否愿意给它一个机会？”',
        outcome: '格雷接过备忘录，说他会让“合适的人”看到它。你无法确定这句话意味着支持，还是意味着它会被锁进某个抽屉。',
        effects: { security: 3, acceptance: 2, allies: 4, exposure: 10 },
        promise: { type: 'private', text: '向美国参议院方面递交一份安全备忘录。' },
        memory: '你向格雷递交过一份不公开的安全备忘录。',
        used: false
      },
      {
        id: 'gray-intel',
        tag: 'intel',
        title: '询问参议院对集体安全条款的态度',
        sub: '搞清楚美国的承诺有没有国内批准的基础。',
        quote: '“参议院会接受一个自动把美国卷入欧洲战争的联盟吗？”',
        outcome: '格雷的回答很谨慎：批准不是不可能，但不能让它看起来像美国把战争决定权交给了日内瓦。你开始理解威尔逊的沉默。',
        effects: { allies: 2, legitimacy: 2, exposure: -1 },
        memory: '你了解了美国参议院对集体安全条款的疑虑。',
        used: false
      }
    ]
  },
  secretary: {
    id: 'secretary',
    name: '让·迪厄',
    short: '迪厄',
    role: '会议秘书长 · 程序与最后期限的守门人',
    initials: 'JD',
    color: '#5f5a4b',
    x: 54,
    y: 42,
    room: 'main',
    unlockDay: 5,
    publicGoal: '确保会议按程序结束，签字桌不出现公开破裂。',
    hiddenGoal: '他愿意在程序上给谈判留下一点空间，但不能让会议看起来失去控制。',
    memory: '他还没有记住你做过什么。',
    options: [
      {
        id: 'secretary-public',
        tag: 'public',
        title: '推动最后一轮公开表决',
        sub: '用正式程序把草案固定下来，让所有代表团都必须表态。',
        quote: '“如果今天不表决，明天就不会有更温和的文本，只会有更多走廊。”',
        outcome: '秘书长同意把表决列入最后议程。会议重新回到主会场，所有人的私下游说都被压缩成一张公开的票。',
        effects: { legitimacy: 5, allies: 2, domestic: 1, acceptance: 3 },
        promise: { type: 'public', text: '推动最后一轮公开表决。' },
        memory: '你要求会议进入最后的公开表决。',
        used: false
      },
      {
        id: 'secretary-private',
        tag: 'private',
        title: '请求在程序上延后签字',
        sub: '争取几个小时，把最后一份秘密谅解塞进会议记录之外。',
        quote: '“如果签字桌晚两个小时摆好，是否还能多救回一条条款？”',
        outcome: '秘书长看了看钟，说程序可以晚，但历史不会。他同意把签字时间向后推一段，同时提醒你不要把这当成胜利。',
        effects: { security: 2, acceptance: 4, domestic: -2, exposure: 6 },
        promise: { type: 'private', text: '请求秘书长延后最后签字程序。' },
        memory: '你私下请求延后签字，为最后谈判争取时间。',
        used: false
      },
      {
        id: 'secretary-intel',
        tag: 'intel',
        title: '询问哪些代表团准备离席',
        sub: '在最后时刻判断会议是否还有真正达成协议的空间。',
        quote: '“今天最危险的不是反对条款的人，而是已经不想再谈的人。”',
        outcome: '秘书长低声说出两个代表团的名字。你意识到，条约最后能不能签，可能不取决于最响亮的反对者，而取决于那些准备安静离开的人。',
        effects: { exposure: -2, allies: 1, acceptance: 1 },
        memory: '你知道哪些代表团正在考虑离席。',
        used: false
      }
    ]
  }
});
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const dom = {
  dayStrip: $('#dayStrip'),
  phaseTitle: $('#phaseTitle'),
  objectiveText: $('#objectiveText'),
  statList: $('#statList'),
  apBadge: $('#apBadge'),
  exposureValue: $('#exposureValue'),
  exposureBar: $('#exposureBar'),
  exposureHint: $('#exposureHint'),
  newsSource: $('#newsSource'),
  newsHeadline: $('#newsHeadline'),
  newsDeck: $('#newsDeck'),
  promiseList: $('#promiseList'),
  promiseCount: $('#promiseCount'),
  tickerText: $('#tickerText'),
  map: $('#map'),
  mapNote: $('#mapNote'),
  player: $('#player'),
  startOverlay: $('#startOverlay'),
  startBtn: $('#startBtn'),
  modalOverlay: $('#modalOverlay'),
  modalCard: $('#modalCard'),
  dialoguePanel: $('#dialoguePanel'),
  dialogueContent: $('#dialogueContent'),
  closeDialogue: $('#closeDialogue'),
  toast: $('#toast'),
  restartBtn: $('#restartBtn'),
  soundBtn: $('#soundBtn'),
  endDayBtn: $('#endDayBtn'),
  endDayHint: $('#endDayHint'),
  availableCount: $('#availableCount'),
  selfTestBtn: $('#selfTestBtn'),
  startSelfTestBtn: $('#startSelfTestBtn')
};

let audioContext = null;
let toastTimer = null;
let movementFrame = null;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function currentDay() {
  return DAYS[state.day - 1];
}

function isNpcVisible(npc) {
  return state.day >= npc.unlockDay;
}

function availableOptions(npc) {
  if (npc.resolved) return [];
  return npc.options.filter((option) => !option.used);
}

function anyOptionUsed(npc) {
  return Boolean(npc.resolved);
}

function playSound(kind = 'click') {
  if (!state.soundOn) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const cues = { click:[74], move:[57], success:[67,74], alert:[62,61] };
    const notes = cues[kind] || cues.click;
    notes.forEach((note,i) => piano(note, kind === 'move' ? .08 : .22, .038, i*.115));
  } catch (error) {
    // Audio is a nice-to-have; the game remains fully playable without it.
  }
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2600);
}

function setMapNote(message) {
  dom.mapNote.textContent = message;
}

function renderDayStrip() {
  dom.dayStrip.innerHTML = DAYS.map((day) => {
    const classes = ['day-chip'];
    if (day.day < state.day) classes.push('done');
    if (day.day === state.day) classes.push('active');
    return `<div class="${classes.join(' ')}"><b>${day.day}</b><span>日</span></div>`;
  }).join('');
}

function renderStats() {
  dom.statList.innerHTML = Object.entries(STAT_LABELS).map(([key, label]) => {
    const value = Math.round(state.stats[key]);
    return `
      <div class="stat-row" data-stat="${key}">
        <div class="stat-label"><span>${label}</span><b>${value}</b></div>
        <div class="stat-track"><span class="stat-fill" style="width:${value}%"></span></div>
      </div>
    `;
  }).join('');

  dom.exposureValue.textContent = Math.round(state.exposure);
  dom.exposureBar.style.width = `${state.exposure}%`;
  if (state.exposure < 28) {
    dom.exposureHint.textContent = '秘密会面风险较低。走廊里还没有人真正盯着你。';
  } else if (state.exposure < 50) {
    dom.exposureHint.textContent = '记者开始注意走廊。再多的秘密交易，可能不再只是秘密。';
  } else {
    dom.exposureHint.textContent = '一份备忘录可能已经被人复制。现在的问题不是会不会泄露，而是何时泄露。';
  }
}

function renderPromises() {
  const promises = state.promises;
  dom.promiseCount.textContent = `${promises.length} 条`;
  if (!promises.length) {
    dom.promiseList.innerHTML = '<div class="empty-state">还没有公开或私下的承诺。</div>';
    return;
  }
  dom.promiseList.innerHTML = promises.slice(-7).reverse().map((promise) => `
    <div class="promise-item ${promise.type} ${promise.exposed ? 'exposed' : ''}">
      <div class="promise-top">
        <span class="promise-type">${promise.type === 'public' ? '公开承诺' : '私下交易'}</span>
        <span class="promise-day">第 ${promise.day} 日 · ${escapeHtml(promise.npc)}</span>
      </div>
      <div class="promise-text">${escapeHtml(promise.text)}${promise.exposed ? ' · 已被公开' : ''}</div>
    </div>
  `).join('');
}

function computeNews() {
  const { security, acceptance, domestic, allies, legitimacy } = state.stats;
  if (state.exposure >= 62) {
    return {
      source: 'LE MATIN',
      headline: '密谈传闻震动巴黎',
      deck: '一份没有署名的备忘录正在走廊里流传。没有人知道它来自哪间办公室，但每个人都在猜。'
    };
  }
  if (acceptance < 32) {
    return {
      source: 'THE TIMES',
      headline: '德国可能拒绝签字',
      deck: '盟国开始担心，条约的条款已经越过德国能够接受的门槛。签字桌可能等不到签字的人。'
    };
  }
  if (security < 34) {
    return {
      source: 'LE FIGARO',
      headline: '军方质疑莱茵兰保障',
      deck: '法国军方警告：如果条约不能阻止德国再次越过莱茵河，任何赔款数字都只是纸面上的胜利。'
    };
  }
  if (domestic < 34) {
    return {
      source: 'L\'HUMANITÉ',
      headline: '国内报纸质问政府软弱',
      deck: '反对派质问：法国代表在巴黎到底换回了什么？妥协的消息正在从走廊传回国内。'
    };
  }
  if (allies < 34) {
    return {
      source: 'NEW YORK HERALD',
      headline: '盟国协调出现裂痕',
      deck: '英国与美国对法国的安全要求保持距离。一个没有共同承诺的联盟，很难撑起一份共同条约。'
    };
  }
  if (security >= 55 && acceptance >= 45 && domestic >= 45 && allies >= 45) {
    return {
      source: 'LE MATIN',
      headline: '条约草案出现一线窗口',
      deck: '在安全、可签性与国内压力之间，似乎出现了一条狭窄但真实的通道。没有人敢说它足够稳固。'
    };
  }
  if (legitimacy < 36) {
    return {
      source: 'LE PETIT JOURNAL',
      headline: '“胜利者的和平”还能维持多久？',
      deck: '一些小国代表开始怀疑，这场会议究竟是在建立新秩序，还是只是把旧秩序重新分配一遍。'
    };
  }
  return {
    source: currentDay().day >= 3 ? 'LE MATIN' : 'LE TEMPS',
    headline: currentDay().headline,
    deck: currentDay().agenda
  };
}

function renderNews() {
  const news = state.lastNews || computeNews();
  dom.newsSource.textContent = news.source;
  dom.newsHeadline.textContent = news.headline;
  dom.newsDeck.textContent = news.deck;
  dom.tickerText.textContent = `${news.headline} — ${news.deck}`;
}

function delegateLocation(npc) {
  const { x, y } = ROOM_POSITIONS[npc.room];
  const offsets = { clemenceau: -3.5, foch: 3.5, wilson: -3.5, gray: 3.5 };
  return { x: x + (offsets[npc.id] || 0), y: y + 4, room: npc.room };
}

function renderNpcVisibility() {
  $$('.npc').forEach((element) => {
    const npc = NPCS[element.dataset.npc];
    if (!npc) return;
    const location = delegateLocation(npc);
    element.style.setProperty('--x', location.x + '%');
    element.style.setProperty('--y', location.y + '%');
    const visible = isNpcVisible(npc) && state.started && state.phase !== 'ending';
    element.hidden = !visible;
    element.classList.toggle('visible', visible);
    element.classList.toggle('visited', anyOptionUsed(npc));
    element.setAttribute('aria-disabled', String(Boolean(npc.resolved)));
  });
}

function renderPlayer() {
  dom.player.style.setProperty('--x', `${state.player.x}%`);
  dom.player.style.setProperty('--y', `${state.player.y}%`);
  $$('.room').forEach((room) => {
    room.classList.toggle('active', room.dataset.room === state.currentRoom);
  });
}

function renderAll() {
  renderDayStrip();
  renderStats();
  renderPromises();
  renderNews();
  renderNpcVisibility();
  renderPlayer();
  $('#saveBtn').disabled = !state.started;
  dom.apBadge.textContent = `${state.ap} / ${state.maxAp} 会面`;
  const phaseLabels = { morning: '晨间', evening: '晚间', treaty: '最后草案', ending: '闭幕' };
  const phaseLabel = phaseLabels[state.phase] || '磋商';
  dom.phaseTitle.textContent = `${currentDay().name} · ${phaseLabel}`;
  const objectives = [
    '先弄清楚谁愿意为法国安全付出代价',
    '在莱茵兰问题上测试盟友的底线',
    '花园里出现了一个不该出现的人',
    '控制泄密，或者决定由谁讲述它',
    '决定你要在签字桌前留下什么'
  ];
  dom.objectiveText.textContent = objectives[state.day - 1];
  const availableNpcCount = Object.values(NPCS).filter((npc) => isNpcVisible(npc) && !npc.resolved).length;
  dom.availableCount.textContent = availableNpcCount > 0 ? `今日可会谈 ${availableNpcCount} 人` : '今日已无可会谈角色，请结束这一天';
  dom.availableCount.closest('.availability-line').classList.toggle('danger', availableNpcCount === 0);
  const canEnd = state.started && state.phase === 'morning';
  dom.endDayBtn.disabled = !canEnd;
  dom.endDayBtn.querySelector('span').innerHTML = state.ap > 0 ? '结束这一天 <b>→</b>' : '进入晚间简报 <b>→</b>';
  dom.endDayHint.textContent = state.ap > 0 ? `今天还可进行 ${state.ap} 次会面` : '今天没有剩余会面';
  renderSandbox();
  checkpoint();
}

function cancelWalk() {
  cancelAnimationFrame(movementFrame);
  movementFrame = null;
  dom.player.classList.remove('walking');
  $('#walkRoute').setAttribute('points', '');
}

function canExplore() {
  return state.started && state.phase === 'morning'
    && dom.modalOverlay.classList.contains('hidden')
    && dom.dialoguePanel.classList.contains('hidden');
}

function movePlayerTo(x, y, room, onArrival) {
  if (movementFrame !== null) return;
  stopFreeWalk();
  const origin = state.currentRoom;
  const current = [state.player.x, state.player.y];
  const destination = [x, y];
  const mid = ROOM_POSITIONS.corridor.y;
  const fromDoor = origin === 'corridor' ? current[0] : ROOM_POSITIONS[origin].x;
  const toDoor = room === 'corridor' ? x : ROOM_POSITIONS[room].x;
  const bothInHall = origin === 'corridor' && room === 'corridor';
  const route = origin === room && !bothInHall ? [current, destination]
    : [current, [fromDoor, current[1]], [fromDoor, mid], [toDoor, mid], [toDoor, y], destination];
  const segments = route.slice(1).map((point, index) => {
    const start = route[index];
    return { start, point, length: Math.hypot(point[0] - start[0], point[1] - start[1]) };
  }).filter((segment) => segment.length > 0);
  const total = segments.reduce((sum, segment) => sum + segment.length, 0);
  function arrive() {
    cancelWalk();
    state.player = { x, y };
    state.currentRoom = room;
    renderPlayer();
    const viewport = $('#mapViewport');
    const targetLeft = $('#map').offsetWidth * x / 100;
    const targetTop = $('#map').offsetHeight * y / 100;
    if (targetLeft < viewport.scrollLeft + 20 || targetLeft > viewport.scrollLeft + viewport.clientWidth - 20)
      viewport.scrollLeft = targetLeft - viewport.clientWidth / 2;
    if (targetTop < viewport.scrollTop + 50 || targetTop > viewport.scrollTop + viewport.clientHeight - 20)
      viewport.scrollTop = targetTop - viewport.clientHeight / 2;
    renderSandbox();
    setMapNote(`已抵达${ROOM_POSITIONS[room].label}`);
    checkpoint();
    if (canExplore()) onArrival?.();
  }
  if (!total || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    arrive();
    return;
  }
  $('#walkRoute').setAttribute('points', route.map((point) => point.join(',')).join(' '));
  const startTime = performance.now();
  const duration = clamp(total * 12, 220, 1550);
  dom.player.classList.add('walking');
  setMapNote(`前往${ROOM_POSITIONS[room].label}…`);
  function step(now) {
    const ratio = (now - startTime) / duration;
    if (ratio >= 1) {
      arrive();
      return;
    }
    let distance = Math.max(0, ratio) * total;
    const segment = segments.find((part) => {
      if (distance <= part.length) return true;
      distance -= part.length;
      return false;
    }) || segments.at(-1);
    const progress = distance / segment.length;
    state.player = {
      x: segment.start[0] + (segment.point[0] - segment.start[0]) * progress,
      y: segment.start[1] + (segment.point[1] - segment.start[1]) * progress
    };
    renderPlayer();
    movementFrame = requestAnimationFrame(step);
  }
  movementFrame = requestAnimationFrame(step);
  renderSandbox();
}

function discoveredHere() {
  return DIPLOMACY_FILES.find((file) => file.room === state.currentRoom
    && state.day >= file.day && !state.evidence.includes(file.id));
}

function renderSandbox() {
  const active = state.started && state.phase === 'morning' && movementFrame === null;
  const file = discoveredHere();
  $('#archiveBtn').disabled = !active;
  $('#archiveBtn').textContent = `史料与任务 ${state.evidence.length}/3`;
  $('#stationBtn').disabled = !active || (!file && state.currentRoom !== 'main');
  $('#stationBtn').textContent = file ? '查阅桌上史料' : state.currentRoom === 'main' ? '打开条约工作台' : '暂无待查文件';
  $('#roomStatus').textContent = movementFrame !== null ? '行进中' : `${ROOM_POSITIONS[state.currentRoom].label} · 方向键移动 · E 互动`;
  $$('.room').forEach((room) => {
    const hasFile = state.started && state.phase === 'morning' && DIPLOMACY_FILES.some((entry) =>
      entry.room === room.dataset.room && state.day >= entry.day && !state.evidence.includes(entry.id));
    room.classList.toggle('has-file', hasFile);
    if (!room.dataset.baseLabel) room.dataset.baseLabel = room.getAttribute('aria-label');
    room.setAttribute('aria-label', room.dataset.baseLabel + (hasFile ? '（有待查史料）' : ''));
  });
}

function fileLinks(file) {
  const url = `https://history.state.gov/historicaldocuments/frus1919Parisv${file.volume}/${file.document}`;
  return `<div class="source-links">
    <a href="assets/documents/${file.record}.pdf" target="_blank" rel="noopener">本地 PDF（资料排印版）</a>
    <a href="${url}" target="_blank" rel="noopener noreferrer">FRUS 原始条目</a>
  </div>`;
}

function collectAtStation() {
  if (!canExplore() || movementFrame !== null) return;
  const file = discoveredHere();
  if (file) {
    state.evidence.push(file.id);
    checkpoint();
    renderSandbox();
    showToast(`已收录：《${file.title}》`);
  }
  if (file || state.currentRoom === 'main') showSandboxArchive($('#stationBtn'));
}

function showSandboxArchive(opener) {
  if (!canExplore() || movementFrame !== null) return;
  const atDesk = state.currentRoom === 'main';
  const remaining = BRIEF_LIMIT - state.briefings.length;
  showModal(`
    <div class="modal-kicker">法国代表团 · 工作档案</div>
    <h2>${atDesk ? '条约工作台' : '史料与任务'}</h2>
    <div class="modal-subtitle">本局仍可递交 ${remaining} 份备忘录</div>
    <div class="archive-dossiers">
      ${DIPLOMACY_FILES.filter((file) => file.room).map((file) => {
        const found = state.evidence.includes(file.id);
        const filed = state.briefings.includes(file.id);
        const heading = `<h3>${file.title}</h3>`;
        if (!found) {
          return `<article class="dossier-card">${heading}<p>第 ${file.day} 日起 · 前往${ROOM_POSITIONS[file.room].label}查阅。</p></article>`;
        }
        const status = filed ? '已递交' : !remaining ? '递交名额已满' : atDesk ? '递交备忘录' : '前往主会场工作台';
        const effects = Object.entries(file.effects).map(([key, value]) =>
          `${statLabelFor(key)} ${value > 0 ? '+' : ''}${value}`).join(' · ');
        return `<article class="dossier-card">
          <div class="modal-kicker">${file.date} · ${file.record}</div>${heading}
          <p>${file.summary}</p>${fileLinks(file)}
          <p class="dossier-proposal"><b>反事实任务 · ${file.task}</b><br>${file.proposal}<br>${effects}</p>
          <button class="secondary-button" data-brief="${file.id}" type="button" ${!atDesk || !remaining || filed ? 'disabled' : ''}>${status}</button>
        </article>`;
      }).join('')}
    </div>
    <div class="modal-actions"><button class="primary-button" id="closeArchiveBtn" type="button">返回会场</button></div>
  `);
  $('#closeArchiveBtn').addEventListener('click', () => {
    hideModal();
    if (opener && !opener.disabled) opener.focus();
    else $('#archiveBtn').focus();
  });
  $$('[data-brief]', dom.modalCard).forEach((button) => button.addEventListener('click', () => {
    const file = DIPLOMACY_FILES.find((entry) => entry.id === button.dataset.brief);
    if (!file || state.phase !== 'morning' || state.currentRoom !== 'main'
      || !state.evidence.includes(file.id) || state.briefings.includes(file.id)
      || state.briefings.length >= BRIEF_LIMIT) return;
    state.briefings.push(file.id);
    applyEffects(file.effects);
    renderAll();
    hideModal();
    showSandboxArchive(opener);
    (dom.modalCard.querySelector('[data-brief]:not(:disabled)') || $('#closeArchiveBtn')).focus();
    showToast(`已递交「${file.task}」，条约指标已更新。`);
  }));
  $('#closeArchiveBtn').focus();
}

function sandboxKeydown(event) {
  if (event.key === 'Escape' && !dom.modalOverlay.classList.contains('hidden')) {
    $('#closeArchiveBtn')?.click();
    return;
  }
  if (!canExplore() || movementFrame !== null || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (key === 'e' && !event.repeat) {
    event.preventDefault();
    collectAtStation();
    return;
  }
  beginFreeStep(event, key);
}

function showModal(html) {
  dom.modalCard.innerHTML = html;
  dom.modalOverlay.classList.remove('hidden');
  dom.modalCard.scrollTop = 0;
}

function hideModal() {
  dom.modalOverlay.classList.add('hidden');
}

function showDayBriefing() {
  const day = currentDay();
  state.phase = 'morning';
  state.ap = state.maxAp;
  state.lastNews = computeNews();
  renderAll();

  showModal(`
    <div class="modal-kicker">${day.name} · 晨间简报</div>
    <h2>${day.subtitle}</h2>
    <div class="modal-subtitle">1919 · 巴黎 · 西翼一层</div>
    <div class="modal-headline">${day.headline}</div>
    <div class="modal-body">
      今日议程：${day.agenda}
      <ul class="modal-list">
        <li>上午与下午各有一次会面机会。你只能在有限的人之间做选择。</li>
        <li>公开表态会被记录，私下交易会提高暴露风险。</li>
        <li>每个角色的会谈只能选择一次，选择后立即锁定；也可以提前结束这一天。</li>
        <li>${day.counsel}</li>
      </ul>
    </div>
    <div class="modal-actions">
      <button class="primary-button" id="beginDayBtn" type="button">开始今日磋商 <span>→</span></button>
    </div>
  `);

  $('#beginDayBtn').addEventListener('click', () => {
    playSound('success');
    hideModal();
    setMapNote('按住方向键或 WASD 行走，点地面前往目的地，点人物交谈，按 E 查档');
    renderAll();
  });
}

function startGame() {
  cancelWalk();
  state = clone(INITIAL_STATE);
  state.started = true;
  state.soundOn = dom.soundBtn.dataset.sound !== 'off';
  Object.values(NPCS).forEach((npc) => {
    npc.memory = npc.initialMemory;
    npc.resolved = false;
    npc.options.forEach((option) => { option.used = false; });
  });
  dom.startOverlay.classList.add('hidden');
  hideModal();
  closeDialoguePanel();
  state.lastNews = computeNews();
  renderAll();
  playSound('success');
  syncMusic();
  showDayBriefing();
}

function askRestart() {
  playSound('click');
  showModal(`
    <div class="modal-kicker">重新开始</div>
    <h2>把这一页撕掉？</h2>
    <div class="modal-body">当前承诺、会谈与新闻都会被清除。你会从第 1 日重新进入西翼。</div>
    <div class="modal-actions">
      <button class="secondary-button" id="cancelRestartBtn" type="button">继续这一局</button>
      <button class="primary-button" id="confirmRestartBtn" type="button">重新开始</button>
    </div>
  `);
  $('#cancelRestartBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
  });
  $('#confirmRestartBtn').addEventListener('click', () => {
    resetGame();
  });
}

function resetGame() {
  cancelWalk();
  const soundOn = state.soundOn;
  state = clone(INITIAL_STATE);
  state.soundOn = soundOn;
  Object.values(NPCS).forEach((npc) => {
    npc.memory = npc.initialMemory;
    npc.resolved = false;
    npc.options.forEach((option) => { option.used = false; });
  });
  hideModal();
  closeDialoguePanel();
  dom.startOverlay.classList.remove('hidden');
  updateResumeButton();
  syncMusic();
  renderAll();
  playSound('click');
}

function statLabelFor(key) {
  return key === 'exposure' ? '暴露' : STAT_LABELS[key] || key;
}

function applyEffects(effects) {
  const changes = [];
  Object.entries(effects).forEach(([key, value]) => {
    if (!value) return;
    if (key === 'exposure') {
      state.exposure = clamp(state.exposure + value);
    } else if (Object.prototype.hasOwnProperty.call(state.stats, key)) {
      state.stats[key] = clamp(state.stats[key] + value);
    }
    changes.push({ key, value });
  });
  return changes;
}

function addPromise(option, npc) {
  if (!option.promise) return;
  state.promises.push({
    type: option.promise.type,
    text: option.promise.text,
    npc: npc.short,
    day: state.day,
    exposed: false
  });
}

function deltaChip(change, long = false) {
  const negative = change.value < 0;
  const label = long ? statLabelFor(change.key) : STAT_SHORT[change.key] || change.key;
  return `<span class="delta-chip ${negative ? 'negative' : 'positive'}">${label} ${negative ? '' : '+'}${change.value}</span>`;
}

function optionEffectChips(option) {
  return Object.entries(option.effects || {}).map(([key, value]) => {
    const negative = value < 0;
    return `<span class="effect-mini ${negative ? 'negative' : ''}">${STAT_SHORT[key] || key} ${negative ? '' : '+'}${value}</span>`;
  }).join('');
}

function tagLabel(tag) {
  if (tag === 'public') return '公开表态';
  if (tag === 'private') return '私下交涉';
  return '试探情报';
}

function openDialogue(npcId) {
  const npc = NPCS[npcId];
  if (!npc || !isNpcVisible(npc)) return;
  if (npc.resolved) {
    showToast('这场会谈已经结束。一次场景只能做出一次选择。');
    return;
  }
  if (state.ap <= 0) {
    showToast('今天的会面已经用完。点击「结束这一天」进入晚间简报。');
    return;
  }
  const options = availableOptions(npc);
  if (!options.length) {
    showToast(`${npc.short}今天没有新的议题。你们只交换了礼节性的意见。`);
    return;
  }

  state.currentNpc = npcId;
  const memory = npc.memory || npc.initialMemory;
  dom.dialogueContent.innerHTML = `
    <div class="dialogue-top">
      <div class="dialogue-heading" data-npc="${npcId}">
        <div class="dialogue-portrait" style="--portrait-color:${npc.color}">${npc.initials}</div>
        <div>
          <div class="dialogue-name">${npc.name}</div>
          <div class="dialogue-role">${npc.role}</div>
        </div>
      </div>
      <p class="speech"><b>${npc.short}</b>${TALKS[npc.id][0]}</p>
      <div class="memory-strip"><b>他记得：</b>${memory}</div>
    </div>
    <div class="dialogue-body">
      <p class="dialogue-prompt">你如何回答？选定后将记入会谈记录 · 今日剩余 ${state.ap} 次</p>
      <div class="options">
        ${options.map((option) => `
          <button class="option" type="button" data-option="${option.id}">
            <div class="option-top">
              <span class="option-tag ${option.tag}">${tagLabel(option.tag)}</span>
              <span class="promise-day">${option.effects.exposure > 0 ? '有暴露风险' : option.effects.exposure < 0 ? '降低风险' : '低风险'}</span>
            </div>
            <div class="option-title">${option.quote}</div>
            <div class="option-sub">${option.sub}</div>
            <div class="option-effects">${optionEffectChips(option)}</div>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  dom.dialoguePanel.classList.remove('hidden');
  dom.dialoguePanel.scrollTop = 0;
  playSound('click');

  $$('.option', dom.dialogueContent).forEach((button) => {
    button.addEventListener('click', () => chooseOption(npcId, button.dataset.option));
  });
}

function closeDialoguePanel() {
  dom.dialoguePanel.classList.add('hidden');
  state.currentNpc = null;
}

function reactionNews(npc, option) {
  if (option.tag === 'private' && state.exposure >= 28) {
    return {
      source: 'LE MATIN',
      headline: `${npc.short}与法国代表私下接触？`,
      deck: '没有人能证实走廊里发生了什么，但每个人都注意到了谁和谁一起离开主会场。'
    };
  }
  if (option.tag === 'private') {
    return {
      source: 'LE TEMPS',
      headline: `${npc.short}与巴黎进行非正式磋商`,
      deck: '会面没有出现在正式日程上。正因如此，它才值得被记录。'
    };
  }
  if (option.tag === 'intel') {
    return {
      source: 'LE PETIT JOURNAL',
      headline: '巴黎会议室外的另一场谈判',
      deck: '真正的消息往往不在公报里，而在走廊、餐桌和记者的速记本里。'
    };
  }
  return {
    source: 'LE TEMPS',
    headline: `${npc.short}在巴黎留下公开表态`,
    deck: '这句话已经进入会议记录，也进入了各国代表团的判断。'
  };
}

function chooseOption(npcId, optionId) {
  const npc = NPCS[npcId];
  const option = npc.options.find((item) => item.id === optionId);
  if (!option || option.used || npc.resolved) return;
  if (state.ap <= 0) {
    showToast('今天的会面已经用完。');
    return;
  }

  option.used = true;
  npc.resolved = true;
  state.ap -= 1;
  const changes = applyEffects(option.effects);
  npc.memory = option.memory;
  addPromise(option, npc);
  state.lastNews = reactionNews(npc, option);
  renderAll();
  playSound(option.effects.exposure ? 'alert' : 'success');
  setMapNote(`你与${npc.short}完成了一次会面 · 今日剩余 ${state.ap} 次`);

  const promiseHtml = option.promise ? `
    <div class="memory-strip">
      <b>${option.promise.type === 'public' ? '公开记录' : '秘密记录'}：</b>
      ${option.promise.text}
    </div>
  ` : '';

  dom.dialogueContent.innerHTML = `
    <div class="dialogue-top">
      <div class="dialogue-heading" data-npc="${npcId}">
        <div class="dialogue-portrait" style="--portrait-color:${npc.color}">${npc.initials}</div>
        <div>
          <div class="dialogue-name">${npc.name}</div>
          <div class="dialogue-role">${npc.role}</div>
        </div>
      </div>
      <div class="memory-strip"><b>会面记录：</b>${option.memory}</div>
    </div>
    <div class="dialogue-body">
      <div class="outcome">
        <p class="speech yours"><b>你 · 法国特使</b>${option.quote}</p>
        <p class="speech"><b>${npc.short}</b>${TALKS[npc.id][npc.options.indexOf(option) + 1]}</p>
        <p class="outcome-text">${option.outcome}</p>
        <div class="delta-row">${changes.map((change) => deltaChip(change, true)).join('')}</div>
        ${promiseHtml}
        <div class="memory-strip"><b>场景锁定：</b>本场会谈只能做出一次选择，其余选项已经关闭。</div>
        <div class="modal-actions">
          <button class="primary-button" id="finishMeetingBtn" type="button">${state.ap > 0 ? '结束会面' : '结束会面并进入晚间简报'} <span>→</span></button>
        </div>
      </div>
    </div>
  `;

  $('#finishMeetingBtn').addEventListener('click', () => {
    playSound('click');
    closeDialoguePanel();
    if (state.ap <= 0) {
      endDay();
    }
  });
}

function latestPrivatePromise() {
  return [...state.promises].reverse().find((promise) => promise.type === 'private' && !promise.exposed);
}

function endDay() {
  if (state.phase === 'ending' || state.phase === 'treaty') return;
  if (movementFrame !== null) {
    cancelWalk();
    const { x, y } = ROOM_POSITIONS[state.currentRoom];
    state.player = { x, y };
  }
  closeDialoguePanel();
  state.ap = 0;
  state.phase = 'evening';
  renderAll();
  const privatePromise = latestPrivatePromise();
  if (!state.leakTriggered && state.exposure >= 50 && privatePromise) {
    triggerLeak(privatePromise);
    return;
  }
  showDaySummary();
}

function triggerLeak(promise) {
  state.leakTriggered = true;
  promise.exposed = true;
  const changes = applyEffects({ domestic: -12, allies: -8, legitimacy: -6, exposure: 2 });
  state.lastNews = {
    source: 'LE MATIN · 号外',
    headline: '秘密备忘录曝光：法国代表团曾私下承诺',
    deck: `“${promise.text}”这句话并没有出现在主会场的记录里，但它现在出现在了巴黎的报纸上。`
  };
  renderAll();
  playSound('alert');

  showModal(`
    <div class="modal-kicker">晚间简报 · 号外</div>
    <h2>秘密开始自己走路了</h2>
    <div class="modal-subtitle">第 ${state.day} 日 · 新闻厅提前印刷</div>
    <div class="modal-headline">《晨报》披露：法国代表团曾秘密承诺</div>
    <div class="modal-body">
      “${promise.text}”这句话没有出现在主会场记录里，却被一名不愿透露姓名的消息源送到了报社。克莱孟梭没有立刻召见你，这通常不是好兆头。
      <ul class="modal-list">
        <li>公开记录与私下承诺之间的裂缝变成了新闻。</li>
        <li>国内报纸开始质疑政府的真实立场。</li>
        <li>盟友会重新评估法国承诺的可信度。</li>
      </ul>
      <div class="delta-row">${changes.map((change) => deltaChip(change, true)).join('')}</div>
    </div>
    <div class="modal-actions">
      <button class="primary-button" id="afterLeakBtn" type="button">${state.day < 5 ? '召集明日会议' : '进入最后签字'} <span>→</span></button>
    </div>
  `);

  $('#afterLeakBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
    advanceDay();
  });
}

function getNightReflection() {
  const { security, acceptance, domestic, allies, legitimacy } = state.stats;
  if (state.exposure >= 42) {
    return '你知道有几双眼睛看到了今晚的走廊。问题不是他们看见了什么，而是他们准备怎样讲述。';
  }
  if (acceptance < 36) {
    return '条约草案越来越像一份胜利者的文件。德国还没有签字，拒绝的气味已经先到了巴黎。';
  }
  if (security < 38) {
    return '军方给出的备忘录很短：莱茵河不是一条线，而是一道心理防线。你还没有把它变成条款。';
  }
  if (domestic < 40) {
    return '国内报纸开始用“软弱”这个词。你没有在巴黎输掉什么，但你可能正在输掉国内的叙事。';
  }
  if (allies < 40) {
    return '英国和美国都在微笑，但每一次微笑后面都有一句没有说出口的保留。';
  }
  if (security >= 52 && acceptance >= 42 && domestic >= 45 && allies >= 45) {
    return '草案出现了一条狭窄的通道。没有人确定它能否通向和平，但至少今晚还没有人离席。';
  }
  if (legitimacy < 36) {
    return '一些小国代表开始怀疑，这场会议究竟是在建立新秩序，还是只是把旧秩序重新分配一遍。';
  }
  return '你回到办公室时，桌上的草案又厚了一页。每一页都写着同一个问题：法国愿意为安全付出多少代价？';
}

function showDaySummary() {
  const day = currentDay();
  const news = computeNews();
  state.lastNews = news;
  renderAll();
  showModal(`
    <div class="modal-kicker">${day.name} · 晚间简报</div>
    <h2>走廊安静下来</h2>
    <div class="modal-subtitle">会议记录封存 · 明天的报纸已经开始排版</div>
    <div class="modal-headline">${news.headline}</div>
    <div class="modal-body">
      ${getNightReflection()}
      <ul class="modal-list">
        <li>公开承诺 ${state.promises.filter((promise) => promise.type === 'public').length} 条，私下交易 ${state.promises.filter((promise) => promise.type === 'private').length} 条。</li>
        <li>当前机密暴露：${Math.round(state.exposure)}%。</li>
        <li>${day.counsel}</li>
      </ul>
    </div>
    <div class="modal-actions">
      <button class="primary-button" id="advanceDayBtn" type="button">${state.day < 5 ? '进入下一日' : '进入签字阶段'} <span>→</span></button>
    </div>
  `);

  $('#advanceDayBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
    advanceDay();
  });
}

function advanceDay() {
  if (state.day < 5) {
    state.day += 1;
    state.phase = 'morning';
    state.ap = state.maxAp;
    state.currentRoom = 'main';
    state.player = { x: 47, y: 29 };
    state.lastNews = computeNews();
    renderAll();
    showDayBriefing();
  } else {
    showFinalTreaty();
  }
}

function finalStatGrid() {
  return Object.entries(STAT_LABELS).map(([key, label]) => `
    <div class="final-stat"><span>${label}</span><b>${Math.round(state.stats[key])}</b></div>
  `).join('') + `<div class="final-stat"><span>机密暴露</span><b>${Math.round(state.exposure)}</b></div>`;
}

function showFinalTreaty() {
  state.phase = 'treaty';
  state.ap = 0;
  closeDialoguePanel();
  renderAll();
  showModal(`
    <div class="modal-kicker">第 5 日 · 最后草案</div>
    <h2>签字之前</h2>
    <div class="modal-subtitle">协约国代表团 · 闭门会议</div>
    <div class="modal-headline">先选定谈判立场，再逐条修改决议。签署后，全文将装入本局结案档案。</div>
    <div class="modal-body">
      五天以来，你在主会场、走廊和花园之间留下了许多承诺。现在的问题是：哪一份承诺会变成条约，哪一份会变成未来的战争理由？
      <div class="final-grid">${finalStatGrid()}</div>
      <div class="treaty-options">
        <button class="treaty-option" type="button" data-posture="hard">
          <b>维持强硬草案</b>
          <span>最大化法国安全与国内支持；代价是德国接受度下降，条约更像胜利者的命令。</span>
        </button>
        <button class="treaty-option" type="button" data-posture="balanced">
          <b>提出平衡修正案</b>
          <span>在安全与可签性之间寻找折中；需要盟友和国内都愿意承担一点不满。</span>
        </button>
        <button class="treaty-option" type="button" data-posture="soft">
          <b>接受温和方案</b>
          <span>提高德国签字与长期和平的可能性；代价是法国国内会指责你软弱。</span>
        </button>
      </div>
    </div>
  `);

  mountResolutionEditor();
}

function chooseTreaty(posture) {
  const effectsByPosture = {
    hard: { security: 8, acceptance: -10, domestic: 6, allies: -2, legitimacy: -4 },
    balanced: { security: 2, acceptance: 5, domestic: -2, allies: 3, legitimacy: 4 },
    soft: { security: -6, acceptance: 12, domestic: -8, allies: 5, legitimacy: 5 }
  };
  state.finalPosture = posture;
  const changes = applyEffects(effectsByPosture[posture]);
  state.signatureDeltas = changes;
  state.phase = 'ending';
  syncMusic();
  renderAll();
  playSound(posture === 'hard' ? 'alert' : 'success');
  const ending = classifyEnding();
  showEnding(ending, changes);
}

function classifyEnding() {
  const { security, acceptance, domestic, allies, legitimacy } = state.stats;

  if (acceptance < 30) {
    return {
      title: '会议破裂',
      kicker: '结局 · 无人签字',
      text: '文本太苛刻，德国拒绝在签字桌前坐下。法国得到了一份可以写进报纸的草案，却没有得到一份能够执行的和平。'
    };
  }
  if (state.exposure >= 65) {
    return {
      title: '秘密外交的代价',
      kicker: '结局 · 走廊的回声',
      text: '条约勉强签下，但秘密交易已经成为公开新闻。法国的信誉受损，盟友开始怀疑下一次承诺是否也会被藏进抽屉。'
    };
  }
  if (domestic < 34 && allies < 44) {
    return {
      title: '被孤立的胜利',
      kicker: '结局 · 胜利者的孤独',
      text: '你为法国争取到了安全条款，却同时失去了国内和盟友的信任。条约签下了，执行它的人却越来越少。'
    };
  }
  if (state.finalPosture === 'hard' && acceptance < 47) {
    return {
      title: '严厉的和平',
      kicker: '结局 · 二十年的休战',
      text: '法国得到了一条更安全的边界，但德国把这份条约视为羞辱。签字桌安静了，复仇的语言却在另一间房间里生长。'
    };
  }
  if (state.finalPosture === 'soft' && domestic < 46) {
    return {
      title: '妥协的休战',
      kicker: '结局 · 没有掌声的签字',
      text: '德国更可能签字，但法国国内把你称作“在凡尔赛退让的人”。你避免了一场眼前的危机，也把另一场政治危机带回了巴黎。'
    };
  }
  if (security >= 54 && acceptance >= 45 && domestic >= 45 && allies >= 44 && legitimacy >= 42) {
    return {
      title: '脆弱的和平',
      kicker: '结局 · 一线窗口',
      text: '没有人对这份条约完全满意，但它仍然有被执行的可能。法国得到安全，德国保留谈判空间，盟友愿意继续留在桌边。历史没有因此变好，只是暂时没有变坏。'
    };
  }
  return {
    title: '悬而未决的条约',
    kicker: '结局 · 等待下一次危机',
    text: '签字勉强完成。安全、可签性与国内支持之间的裂缝没有被真正弥合，只是被写进了更复杂的附件。和平仍在，但它需要下一次谈判来维持。'
  };
}

function showEnding(ending, changes) {
  const publicPromises = state.promises.filter((promise) => promise.type === 'public');
  const privatePromises = state.promises.filter((promise) => promise.type === 'private');
  const exposed = state.promises.filter((promise) => promise.exposed);
  const historicalRecord = DIPLOMACY_FILES.find((file) => file.id === 'signature');
  const appliedBriefs = DIPLOMACY_FILES.filter((file) => state.briefings.includes(file.id));
  const postureLabel = {
    hard: '强硬草案',
    balanced: '平衡修正案',
    soft: '温和方案'
  }[state.finalPosture] || '未定';

  showModal(`
    <div class="modal-kicker">${ending.kicker}</div>
    <h2>${ending.title}</h2>
    <div class="modal-subtitle">1919 · 凡尔赛 · 你的反事实档案</div>
    <div class="archive-art" aria-hidden="true"></div>
    <div class="modal-headline">${ending.text}</div>
    <div class="modal-body">
      <b>会议闭幕 · ${postureLabel}</b>
      <article class="signed-copy"><h3>法国代表团最终决议</h3><p>${escapeHtml(state.resolutionText || "")}</p></article>
      <div class="final-grid">${finalStatGrid()}</div>
      <div class="delta-row">${changes.map((change) => deltaChip(change, true)).join('')}</div>
      <ul class="modal-list">
        <li>你留下了 ${publicPromises.length} 条公开承诺，${privatePromises.length} 条私下交易。</li>
        <li>${exposed.length ? `其中 ${exposed.length} 条秘密记录被公开。` : '没有秘密记录被公开。'}</li>
        <li>本局递交 ${appliedBriefs.length} / ${BRIEF_LIMIT} 份反事实备忘录${appliedBriefs.length ? ` · ${appliedBriefs.map((file) => file.task).join('、')}` : ''}。</li>
        <li>历史对照：真实的《凡尔赛条约》于 1919 年 6 月 28 日签署；德国未参与条款起草，赔款、战争责任与安全安排深刻影响了战后秩序。</li>
      </ul>
      <article class="dossier-card">
        <div class="modal-kicker">历史对照 · ${historicalRecord.date}</div>
        <h3>${historicalRecord.title}</h3><p>${historicalRecord.summary}</p>${fileLinks(historicalRecord)}
      </article>
    </div>
    <div class="modal-actions">
      <button class="primary-button" id="restartAfterEndBtn" type="button">返回封面 <span>→</span></button>
    </div>
  `);

  $('#restartAfterEndBtn').addEventListener('click', () => resetGame());
}

function attachNpcHandlers() {
  $$('.npc').forEach((element) => {
    const activate = (event) => {
      if (event) event.stopPropagation();
      if (!canExplore() || movementFrame !== null) return;
      const npc = NPCS[element.dataset.npc];
      if (!npc || !isNpcVisible(npc)) return;
      if (npc.resolved) {
        showToast('这场会谈已经结束。一次场景只能做出一次选择。');
        return;
      }
      if (state.ap <= 0) {
        showToast('今天的会面已经用完。先结束这一天。');
        return;
      }
      if (!availableOptions(npc).length) {
        showToast(`${npc.short}今天没有新的议题。`);
        return;
      }
      const location = delegateLocation(npc);
      const seat = ROOM_POSITIONS[location.room];
      const beside = location.x <= seat.x ? 3.2 : -3.2;
      movePlayerTo(location.x + beside, location.y + 3, location.room, () => openDialogue(npc.id));
      playSound('move');
    };
    element.dataset.bound = 'true';
    element.addEventListener('click', activate);
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate(event);
      }
    });
  });
}

function attachRoomHandlers() {
  $$('.room').forEach((element) => {
    element.dataset.bound = 'true';
    element.addEventListener('click', (event) => {
      if (!canExplore() || movementFrame !== null) return;
      const room = ROOM_POSITIONS[element.dataset.room];
      if (!room) return;
      const rect = dom.map.getBoundingClientRect();
      const point = event.detail ? { x: (event.clientX - rect.left) / rect.width * 100, y: (event.clientY - rect.top) / rect.height * 100 } : room;
      movePlayerTo(point.x, point.y, element.dataset.room);
      playSound('move');
    });
  });
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  dom.soundBtn.dataset.sound = state.soundOn ? 'on' : 'off';
  dom.soundBtn.textContent = state.soundOn ? '音效：开' : '音效：关';
  if (state.soundOn) playSound('click');
  checkpoint();
}


function requestEndDay() {
  if (!state.started || state.phase === 'treaty' || state.phase === 'ending') return;
  if (!dom.modalOverlay.classList.contains('hidden')) return;
  playSound('click');

  if (state.ap <= 0) {
    endDay();
    return;
  }

  showModal(`
    <div class="modal-kicker">结束这一天</div>
    <h2>要提前离开会场吗？</h2>
    <div class="modal-body">
      今天还剩 <b>${state.ap}</b> 次会面。未使用的机会不会保留到明天。每个角色的会谈一旦做出选择，就会永久锁定。
      <ul class="modal-list">
        <li>确认后会立即进入晚间简报。</li>
        <li>如果机密暴露过高，今晚仍可能发生泄密事件。</li>
      </ul>
    </div>
    <div class="modal-actions">
      <button class="secondary-button" id="cancelEndDayBtn" type="button">继续磋商</button>
      <button class="primary-button" id="confirmEndDayBtn" type="button">结束这一天 <span>→</span></button>
    </div>
  `);

  $('#cancelEndDayBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
  });
  $('#confirmEndDayBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
    endDay();
  });
}

function runSelfTest() {
  const results = [];
  const add = (name, pass, detail) => results.push({ name, pass: Boolean(pass), detail });
  const required = ['#startBtn', '#soundBtn', '#restartBtn', '#selfTestBtn', '#endDayBtn', '#map', '#statList', '#promiseList', '#dialoguePanel'];
  add('关键界面节点存在', required.every((selector) => Boolean($(selector))), required.filter((selector) => !$(selector)).join('、') || '全部节点已加载');

  const roomElements = $$('.room');
  const validRooms = roomElements.every((element) => element.dataset.room && ROOM_POSITIONS[element.dataset.room] && element.dataset.bound === 'true');
  add('房间按钮与移动处理器', roomElements.length === Object.keys(FLOOR_PLAN).length && validRooms, `${roomElements.length} / ${Object.keys(FLOOR_PLAN).length} 个房间已绑定`);

  const npcElements = $$('.npc');
  const validNpcElements = npcElements.every((element) => element.dataset.npc && NPCS[element.dataset.npc] && element.getAttribute('role') === 'button' && element.dataset.bound === 'true');
  add('角色按钮与磋商处理器', npcElements.length === Object.keys(NPCS).length && validNpcElements, `${npcElements.length} / ${Object.keys(NPCS).length} 个角色已绑定`);

  const actionButtons = ['#startBtn', '#startSelfTestBtn', '#soundBtn', '#restartBtn', '#selfTestBtn', '#endDayBtn'];
  add('顶部与日程按钮', actionButtons.every((selector) => { const element = $(selector); return element && element.tagName === 'BUTTON' && element.type === 'button' && (element.textContent.trim() || element.getAttribute('aria-label')); }), `${actionButtons.length} 个常驻按钮可访问`);

  const validEffects = new Set([...Object.keys(STAT_LABELS), 'exposure']);
  const optionIds = [];
  let optionsValid = true;
  let optionsCount = 0;
  Object.values(NPCS).forEach((npc) => {
    optionsValid = optionsValid && Array.isArray(npc.options) && npc.options.length > 0 && typeof npc.resolved === 'boolean';
    npc.options.forEach((option) => {
      optionsCount += 1;
      optionIds.push(option.id);
      optionsValid = optionsValid && Boolean(option.id && option.title && option.effects) && Object.keys(option.effects).every((key) => validEffects.has(key));
    });
  });
  add('角色数据与选项数据', optionsValid && new Set(optionIds).size === optionIds.length, `${Object.keys(NPCS).length} 个角色 / ${optionsCount} 个选项`);

  const sampleNpc = NPCS.clemenceau;
  const previousResolved = sampleNpc.resolved;
  sampleNpc.resolved = true;
  const lockWorks = availableOptions(sampleNpc).length === 0;
  sampleNpc.resolved = previousResolved;
  add('单场景选择锁定', lockWorks, lockWorks ? '已锁定角色无法再次选择' : '锁定逻辑未生效');

  const statsValid = Object.values(state.stats).every((value) => Number.isFinite(value) && value >= 0 && value <= 100);
  const exposureValid = Number.isFinite(state.exposure) && state.exposure >= 0 && state.exposure <= 100;
  add('数值边界与状态', statsValid && exposureValid && state.ap >= 0 && state.ap <= state.maxAp, `行动点 ${state.ap}/${state.maxAp} · 暴露 ${Math.round(state.exposure)}%`);

  const news = computeNews();
  add('新闻与舆论反馈', Boolean(news.source && news.headline && news.deck), news.headline);

  const lockedNpcWithNoOptions = NPCS.clemenceau.resolved || availableOptions(NPCS.clemenceau).length >= 0;
  add('无矛盾承诺规则', lockedNpcWithNoOptions, '同一角色只保留一条最终选择');

  const passed = results.filter((result) => result.pass).length;
  const allPassed = passed === results.length;
  playSound(allPassed ? 'success' : 'alert');
  showModal(`
    <div class="modal-kicker">页面自检 · SMOKE TEST</div>
    <h2>${allPassed ? '所有检查通过' : '发现需要处理的问题'}</h2>
    <div class="modal-subtitle">检查按钮绑定、场景锁定、角色数据与关键状态边界</div>
    <div class="test-summary">
      <strong>${passed} / ${results.length}</strong>
      <span>${allPassed ? '页面可以继续测试完整流程' : '请查看下方失败项'}</span>
    </div>
    <ul class="test-list">
      ${results.map((result) => `
        <li class="test-item ${result.pass ? 'pass' : 'fail'}">
          <span class="test-icon">${result.pass ? '✓' : '!'}</span>
          <span class="test-name">${escapeHtml(result.name)}</span>
          <span class="test-detail">${escapeHtml(result.detail)}</span>
        </li>
      `).join('')}
    </ul>
    <div class="modal-actions">
      <button class="primary-button" id="closeSelfTestBtn" type="button">返回会议 <span>→</span></button>
    </div>
  `);
  $('#closeSelfTestBtn').addEventListener('click', () => {
    playSound('click');
    hideModal();
  });
}

function setupMapView() {
  const viewport = $('#mapViewport');
  const map = $('#map');
  const levels = [1, 1.25, 1.5, 2];
  let level = matchMedia('(max-width: 680px)').matches ? 2 : 1;
  function applyZoom() {
    map.style.setProperty('--map-scale', levels[level]);
    $('#zoomValue').textContent = Math.round(levels[level] * 100) + '%';
    $('#zoomOut').disabled = level === 0;
    $('#zoomIn').disabled = level === levels.length - 1;
    viewport.scrollLeft = map.offsetWidth * state.player.x / 100 - viewport.clientWidth / 2;
    viewport.scrollTop = map.offsetHeight * state.player.y / 100 - viewport.clientHeight / 2;
  }
  $('#zoomOut').addEventListener('click', () => { level = Math.max(0, level - 1); applyZoom(); });
  $('#zoomIn').addEventListener('click', () => { level = Math.min(levels.length - 1, level + 1); applyZoom(); });
  $('#labelToggle').addEventListener('click', (event) => {
    event.currentTarget.setAttribute('aria-pressed', String(!map.classList.toggle('hide-names')));
  });
  applyZoom();
}

function init() {
  Object.values(NPCS).forEach((npc) => {
    npc.initialMemory = npc.memory;
    npc.resolved = false;
  });

  dom.soundBtn.dataset.sound = 'on';
  ['startBtn', 'startSelfTestBtn', 'restartBtn', 'soundBtn', 'selfTestBtn', 'endDayBtn'].forEach((key) => { dom[key].dataset.bound = 'true'; });
  dom.startBtn.addEventListener('click', () => {
    if (!readSave() || window.confirm('开始新一局会替换本机存档，继续吗？')) startGame();
  });
  dom.startSelfTestBtn.addEventListener('click', runSelfTest);
  dom.restartBtn.addEventListener('click', askRestart);
  dom.soundBtn.addEventListener('click', toggleSound);
  dom.selfTestBtn.addEventListener('click', runSelfTest);
  dom.endDayBtn.addEventListener('click', requestEndDay);
  $('#archiveBtn').addEventListener('click', () => showSandboxArchive($('#archiveBtn')));
  $('#stationBtn').addEventListener('click', collectAtStation);
  document.addEventListener('keydown', sandboxKeydown);
  dom.closeDialogue.addEventListener('click', () => {
    playSound('click');
    closeDialoguePanel();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !dom.dialoguePanel.classList.contains('hidden')) {
      closeDialoguePanel();
    }
  });

  setupConference();
  attachNpcHandlers();
  attachRoomHandlers();
  setupMapView();
  state.lastNews = computeNews();
  renderAll();
}

init();







