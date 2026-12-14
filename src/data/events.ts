import { GameEvent, GameState, PersonalityType, RecruitCandidate } from '../types/game';

export interface EventDefinition extends GameEvent {
  condition?: (state: GameState) => boolean;
  priority?: number;
}

export const GAME_EVENTS: EventDefinition[] = [
  {
    id: 'evt_female_exam_milestone',
    title: '钱塘轰动：大明首届女科春闱盛大启幕！',
    subtitle: '礼部改制诏书 · 历史转折点',
    description:
      '自《开女科》法案历经朝堂激辩颁行天下以来，天下才女纷纷负笈汇聚杭州与京师备考！西湖白堤上首次出现男女举子同舟论算、共辩宪政之盛景，守旧大儒则捶胸顿足。',
    category: 'reform',
    isUrgent: true,
    priority: 100,
    condition: (state) => state.reformBills.some((b) => b.id === 'bill_women_3' && b.passed),
    choices: [
      {
        id: 'c1',
        label: '由贾氏出资设立“钱塘巾帼助学金”，令报馆广印号外',
        summary: '白银 -500 两，平等思潮 +5%，政治声望 +18，全体女性政治 +5，封建反扑 +6。',
        costHint: '-500两',
        outcome: {
          silverDelta: -500,
          politicalDelta: 18,
          resistanceDelta: 6,
          ideologyDelta: { egalitarianism: 5, modernScience: 1.5 },
          randomCharacterStatBoost: { stat: 'politics', amount: 5, filterGender: 'female' },
          chronicleResult: '杭州女科助学金传遍大江南北，无数寒门才女得以赴京角逐状元桂冠！',
        },
      },
      {
        id: 'c2',
        label: '务实安排礼法护送，稳步护航女考生入场',
        summary: '平等思潮 +2.5%，科研点 +20，政治声望 +10，封建反扑 -4。',
        outcome: {
          scienceDelta: 20,
          politicalDelta: 10,
          resistanceDelta: -4,
          ideologyDelta: { egalitarianism: 2.5 },
          chronicleResult: '稳妥周密的护考安排平息了旧儒非议，女子科举顺利步入正轨。',
        },
      },
    ],
  },
  {
    id: 'evt_confucian_protest',
    title: '三百儒生聚哭杭州府学与贾府门前',
    subtitle: '礼教卫道风波 · 思想交锋',
    description:
      '杭嘉湖三百余名程朱理学士子齐集万松岭下与清河坊外，痛斥贾韬“废八股、兴女学、尚机巧”乃亡国灭种之兆，高呼要焚毁新式算学讲义。',
    category: 'event',
    priority: 50,
    condition: (state) => state.feudalResistance >= 26 || state.ideology.confucianism <= 76,
    choices: [
      {
        id: 'c1',
        label: '令万松学院高徒于西湖湖心亭设擂公开辩论',
        summary: '现代科学 +3.5%、人人平等 +2%，政治声望 +10，封建反扑 +6。',
        outcome: {
          politicalDelta: 10,
          resistanceDelta: 6,
          ideologyDelta: { modernScience: 3.5, egalitarianism: 2 },
          chronicleResult: '新学弟子以历算星象与税赋实据驳得旧儒哑口无言，杭城士子纷纷倒向格物新学。',
        },
      },
      {
        id: 'c2',
        label: '捐银资助领头硕儒刊刻《西湖古志》，分化瓦解',
        summary: '白银 -520 两，封建反扑 -12，政治声望 +4。',
        costHint: '-520两',
        outcome: {
          silverDelta: -520,
          resistanceDelta: -12,
          politicalDelta: 4,
          chronicleResult: '几名清流老儒收下修志润笔后立刻改口赞誉贾氏崇文重教，风波遂息。',
        },
      },
      {
        id: 'c3',
        label: '借报馆刊文辛辣讽刺“空谈心性误苍生”',
        summary: '科研点 +16，科学 +2%、平等 +2%，但封建反扑 +10。',
        outcome: {
          scienceDelta: 16,
          resistanceDelta: 10,
          ideologyDelta: { modernScience: 2, egalitarianism: 2 },
          chronicleResult: '白话杂文令茶馆笑声震天，却也彻底惹毛了浙省守旧绅衿。',
        },
      },
    ],
  },
  {
    id: 'evt_gentry_boycott',
    title: '危机警报：杭嘉湖旧豪绅联合罢市封锁蚕丝！',
    subtitle: '封建反扑危机 · 经济绞杀',
    description:
      '因变法触动了田庄地主与旧丝行既得利益，杭州府数十家老牌丝商联合罢市，截断武林织造厂原料供应，并散布谣言挤兑西湖票号！',
    category: 'economy',
    isUrgent: true,
    repeatable: true,
    priority: 85,
    condition: (state) => state.feudalResistance >= 60,
    choices: [
      {
        id: 'c1',
        label: '动用准备金直接向浙西蚕农现金直采，踢开地主中间商',
        summary: '白银 -750 两，封建反扑 -11，人人平等 +3%，现代科学 +1.5%。',
        costHint: '-750两',
        outcome: {
          silverDelta: -750,
          resistanceDelta: -11,
          ideologyDelta: { egalitarianism: 3, modernScience: 1.5 },
          chronicleResult: '贾氏直接与蚕农订立现银契约，百姓欢欣鼓舞，豪绅封锁线土崩瓦解。',
        },
      },
      {
        id: 'c2',
        label: '联合地方官府查处囤积居奇巨商，强硬破局',
        summary: '政治声望 -20，封建反扑 -14，追缴罚没银 +260 两。',
        costHint: '-20声望',
        outcome: {
          politicalDelta: -20,
          resistanceDelta: -14,
          silverDelta: 260,
          chronicleResult: '官兵查封数家垄断丝栈，杭城生丝价格迅速回稳。',
        },
      },
      {
        id: 'c3',
        label: '暂时退让，分润部分外包织机份额予旧行会',
        summary: '白银 -480 两，封建反扑 -16，儒家理学思潮反弹 +3.5%。',
        outcome: {
          silverDelta: -480,
          resistanceDelta: -16,
          ideologyDelta: { confucianism: 3.5 },
          chronicleResult: '市面暂时平息，但旧行会借机大肆宣扬“祖宗商规不可废”。',
        },
      },
    ],
  },
  {
    id: 'evt_impeachment',
    title: '危机警报：京师六科给事中联名弹劾杭州贾氏！',
    subtitle: '封建反扑危机 · 朝堂风暴',
    description:
      '朝中守旧御史连上十二道奏疏，斥责杭州贾韬“私结门生、鼓吹男女平权、私铸火器图谋不轨”，万历天子已令司礼监传旨严查！',
    category: 'reform',
    isUrgent: true,
    repeatable: true,
    priority: 90,
    condition: (state) => state.feudalResistance >= 72,
    choices: [
      {
        id: 'c1',
        label: '向太仓急解新式工坊巨额税银并进献精钢火炮样品',
        summary: '白银 -1050 两，封建反扑 -18，国防战力 +14，政治声望 +8。',
        costHint: '-1050两',
        outcome: {
          silverDelta: -1050,
          resistanceDelta: -18,
          militaryDelta: 14,
          politicalDelta: 8,
          chronicleResult: '御前试炮轰穿百步铁甲，天子龙颜大悦，当场留中弹劾奏疏！',
        },
      },
      {
        id: 'c2',
        label: '发动门生与《西湖新民报》曝光御史侵吞漕银黑账',
        summary: '政治声望 -18，科研点 -15，封建反扑 -15，现代科学 +2.5%。',
        costHint: '-18威 / -15科',
        outcome: {
          politicalDelta: -18,
          scienceDelta: -15,
          resistanceDelta: -15,
          ideologyDelta: { modernScience: 2.5 },
          chronicleResult: '数名领衔弹劾的言官反因贪腐落马，顽固派噤若寒蝉。',
        },
      },
    ],
  },
  {
    id: 'evt_assassination',
    title: '生死一线：亡命死士夜袭万松学院与贾府！',
    subtitle: '极端保守派反扑 · 刺杀危机',
    description:
      '封建保守派已呈狗急跳墙之势！十余名黑衣死士深夜潜入万松岭，企图纵火焚毁精密车床图纸并刺杀贾韬及核心改革骨干。',
    category: 'military',
    isUrgent: true,
    repeatable: true,
    priority: 95,
    condition: (state) => state.feudalResistance >= 84,
    choices: [
      {
        id: 'c1',
        label: '命钱塘工坊护卫队持新式燧发枪迎战并追查幕后主使',
        summary: '白银 -650 两，封建反扑骤降 -22，国防战力 +10，现代科学 +2%。',
        costHint: '-650两',
        outcome: {
          silverDelta: -650,
          resistanceDelta: -22,
          militaryDelta: 10,
          ideologyDelta: { modernScience: 2 },
          chronicleResult: '枪声震彻万松岭，死士悉数伏诛，顺藤摸瓜拔除了浙省顽固暗桩。',
        },
      },
      {
        id: 'c2',
        label: '优先疏散门生与族人，事后加倍悬赏缉凶',
        summary: '科研点 -25，白银 -400 两，封建反扑 -12，全体亲疏度 +6。',
        outcome: {
          scienceDelta: -25,
          silverDelta: -400,
          resistanceDelta: -12,
          allClosenessDelta: 6,
          chronicleResult: '所幸核心人才无一伤亡，全族上下对家主更加死心塌地。',
        },
      },
    ],
  },
  {
    id: 'evt_tribal_annexation_raid',
    title: '辽东八百里加急：关外铁骑兼并邻部并袭扰边堡！',
    subtitle: '异族部落扩张 · 边防消耗',
    description:
      '兵部塘报称：关外异族虽仍以弓马骑射为主、火器粗陋，却刚刚吞并数个游牧大部，集结数千精骑趁秋高马肥猛扑辽东边堡！朝廷急盼东南实业巨族驰援军械粮饷。',
    category: 'military',
    repeatable: true,
    priority: 52,
    choices: [
      {
        id: 'c1',
        label: '急调钱塘精钢火器驰援辽东，顺势开展实战校射',
        summary: '白银 -580 两，新式国防战力 +26，政治声望 +15，科研点 +16。',
        costHint: '-580两',
        outcome: {
          silverDelta: -580,
          militaryDelta: 26,
          politicalDelta: 15,
          scienceDelta: 16,
          chronicleResult: '杭州产新式火器在辽东大显神威，击溃袭扰骑兵并带回宝贵实战弹道数据！',
        },
      },
      {
        id: 'c2',
        label: '按市价向兵部平价供货，稳健回收军工成本',
        summary: '白银 +420 两，国防战力 +10，政治声望 +4。',
        outcome: {
          silverDelta: 420,
          militaryDelta: 10,
          politicalDelta: 4,
          chronicleResult: '边镇采购订单充实了钱塘工坊资金，亦稳住了九边前线。',
        },
      },
    ],
  },
  {
    id: 'evt_jesuit_hangzhou',
    title: '泰西学者携《几何原本》与光学望远镜访杭',
    subtitle: '西湖格物交流 · 科学契机',
    description:
      '来自欧罗巴的博学者仰慕杭州万松新式学院之名，携《几何原本》、天球仪与星盘造访西湖，愿与贾氏共译数理典籍。',
    category: 'event',
    priority: 42,
    choices: [
      {
        id: 'c1',
        label: '礼聘其为万松学院客座讲师，组织门生系统译介',
        summary: '白银 -480 两，科研点 +45，现代科学 +3.5%，随机人才工程 +5。',
        costHint: '-480两',
        outcome: {
          silverDelta: -480,
          scienceDelta: 45,
          ideologyDelta: { modernScience: 3.5 },
          randomCharacterStatBoost: { stat: 'engineering', amount: 5 },
          chronicleResult: '《几何原本》与力学讲义在杭州广为流传，大明基础数理突飞猛进。',
        },
      },
      {
        id: 'c2',
        label: '仅重金购下仪器与图纸供自家工匠拆解仿制',
        summary: '白银 -240 两，科研点 +24，现代科学 +1.8%。',
        costHint: '-240两',
        outcome: {
          silverDelta: -240,
          scienceDelta: 24,
          ideologyDelta: { modernScience: 1.8 },
          chronicleResult: '工坊匠人成功仿制光学望远镜，测绘与炮兵校射精度大增。',
        },
      },
    ],
  },
  {
    id: 'evt_hangzhou_women_workers',
    title: '武林织造厂女工首创“连轴换梭操作法”',
    subtitle: '杭州实业平权 · 效率跃升',
    description:
      '武林新式织造厂的百余名杭州女工自行改良丝线接头工序，使织机良率与日产激增三成！地方保守绅衿却指责女子抛头露面成何体统。',
    category: 'economy',
    priority: 45,
    choices: [
      {
        id: 'c1',
        label: '设立“西湖巾帼实业奖”，公开表彰并颁发股息分红',
        summary: '白银 +360 两，人人平等 +4%，政治声望 +8，封建反扑 +5。',
        outcome: {
          silverDelta: 360,
          politicalDelta: 8,
          resistanceDelta: 5,
          ideologyDelta: { egalitarianism: 4, modernScience: 1 },
          chronicleResult: '女工凭真本事领到丰厚红利，杭城万千人家开始争相送女儿进厂求学。',
        },
      },
      {
        id: 'c2',
        label: '将新工艺编入标准手册推广全厂',
        summary: '白银 +240 两，科研点 +20，人人平等 +2%。',
        outcome: {
          silverDelta: 240,
          scienceDelta: 20,
          ideologyDelta: { egalitarianism: 2, modernScience: 1.5 },
          chronicleResult: '标准化作业规程大幅提升了杭州织造业的利润与品质。',
        },
      },
    ],
  },
  {
    id: 'evt_canal_audit',
    title: '京杭运河杭州北关漕粮亏空案发',
    subtitle: '政务实务试金石 · 廉政风暴',
    description:
      '浙省清查北关钞关与漕运账册，发现数十万石漕米凭空蒸发，旧吏一筹莫展。你的门生毛遂自荐，愿以复式簿记十日内查清蛀虫。',
    category: 'reform',
    priority: 44,
    choices: [
      {
        id: 'c1',
        label: '力荐门生公开审计，向朝野展示新式公务员效率',
        summary: '政治声望 +18，白银 +320 两，现代科学 +2.5%，封建反扑 +6，随机人才廉洁 +5。',
        outcome: {
          politicalDelta: 18,
          silverDelta: 320,
          resistanceDelta: 6,
          ideologyDelta: { modernScience: 2.5 },
          randomCharacterStatBoost: { stat: 'integrity', amount: 5 },
          chronicleResult: '复式审计清单令北关贪吏无所遁形，浙省上下对贾氏门生肃然起敬！',
        },
      },
      {
        id: 'c2',
        label: '私下将黑账递交政敌掣肘保守势力',
        summary: '政治声望 +10，封建反扑 -9。',
        outcome: {
          politicalDelta: 10,
          resistanceDelta: -9,
          chronicleResult: '手握把柄令数名浙省旧官投鼠忌器，改革阻力大减。',
        },
      },
    ],
  },
  {
    id: 'evt_qiantang_flood',
    title: '天灾考验：钱塘江秋汛海塘决口！',
    subtitle: '杭州民生大考 · 赈灾抉择',
    description:
      '今秋钱塘江大潮叠加大风，海宁至仁和段老旧海塘崩塌十余丈，良田被淹、灾民涌入杭州城外。仁和旧官只知紧闭城门推诿塞责。',
    category: 'event',
    repeatable: true,
    priority: 40,
    choices: [
      {
        id: 'c1',
        label: '开仓放粮并派工程师以新式水泥石笼抢修海塘',
        summary: '白银 -550 两，政治声望 +22，现代科学 +2.5%，封建反扑 -8，科研点 +18。',
        costHint: '-550两',
        outcome: {
          silverDelta: -550,
          politicalDelta: 22,
          scienceDelta: 18,
          resistanceDelta: -8,
          ideologyDelta: { modernScience: 2.5, egalitarianism: 1 },
          chronicleResult: '新式工程石笼三日合龙，杭城十万百姓齐声感念贾韬仁德与格物奇效！',
        },
      },
      {
        id: 'c2',
        label: '以工代赈招募灾民扩建运河码头与工坊',
        summary: '白银 -280 两，政治声望 +10，人人平等 +2%。',
        costHint: '-280两',
        outcome: {
          silverDelta: -280,
          politicalDelta: 10,
          ideologyDelta: { egalitarianism: 2 },
          chronicleResult: '以工代赈既救活了大批灾民，又为杭州实业增添了熟练劳工。',
        },
      },
    ],
  },
  {
    id: 'evt_clan_elders',
    title: '贾氏宗祠夜议：族老责难家主背离祖训',
    subtitle: '世家内部博弈 · 血缘亲疏',
    description:
      '几位执掌祠堂祭田的叔公联名召集族会，指责贾韬重用寒门男女门生、不按旧例平分工坊红利，要求收回产业实权。',
    category: 'character',
    priority: 38,
    choices: [
      {
        id: 'c1',
        label: '改组宗族祭田为“贾氏家族股息信托”，只分红不干政',
        summary: '白银 -420 两，全体亲疏度 +12，封建反扑 -6，现代科学 +2%。',
        costHint: '-420两',
        outcome: {
          silverDelta: -420,
          allClosenessDelta: 12,
          resistanceDelta: -6,
          ideologyDelta: { modernScience: 2 },
          chronicleResult: '以现代信托股息稳住族老生计，彻底剥离了保守族人对家族实业的干预权。',
        },
      },
      {
        id: 'c2',
        label: '当堂立威“唯才是举，不养蠹虫”，重用改革骨干',
        summary: '人人平等 +3.5%，政治声望 +10，科研点 +14，但亲疏度 -5、反扑 +5。',
        outcome: {
          politicalDelta: 10,
          scienceDelta: 14,
          allClosenessDelta: -5,
          resistanceDelta: 5,
          ideologyDelta: { egalitarianism: 3.5 },
          chronicleResult: '寒门门生无不振奋，但部分守旧族老心中愈发不满。',
        },
      },
    ],
  },
  {
    id: 'evt_zhoushan_maritime',
    title: '舟山海商携美洲白银与南洋香料求合作',
    subtitle: '大航海红利 · 东南海贸',
    description:
      '闽浙海商看中杭州新式丝绸与精钢农具在吕宋与南洋的高额溢价，愿与西湖票号合组商船队出海贸易。',
    category: 'economy',
    priority: 36,
    choices: [
      {
        id: 'c1',
        label: '入股远洋商船，大举出口杭州工业制成品',
        summary: '白银 +720 两，现代科学 +1.5%，随机人才经济 +5，封建反扑 +4。',
        outcome: {
          silverDelta: 720,
          resistanceDelta: 4,
          ideologyDelta: { modernScience: 1.5 },
          randomCharacterStatBoost: { stat: 'economy', amount: 5 },
          chronicleResult: '满载美洲鹰洋与白银的商船驶入钱塘江口，贾氏财力大振！',
        },
      },
      {
        id: 'c2',
        label: '借船队引进海外化学试剂、钟表机床与航海图',
        summary: '白银 +240 两，科研点 +38，现代科学 +2.8%。',
        outcome: {
          silverDelta: 240,
          scienceDelta: 38,
          ideologyDelta: { modernScience: 2.8 },
          chronicleResult: '大批泰西精密器械运抵杭州，省去工坊多年摸索之功。',
        },
      },
    ],
  },
  {
    id: 'evt_westlake_female_guild',
    title: '清河坊首家“女子独资商行”鸣炮开业',
    subtitle: '平权硕果 · 杭州风尚剧变',
    description:
      '随着女子学堂深入人心，数位受贾氏启蒙的杭州才女合资在清河坊创立专营新式成衣与汇兑的“青莲商行”，轰动全城。',
    category: 'reform',
    priority: 56,
    condition: (state) => state.reformBills.some((b) => b.id === 'bill_women_1' && b.passed),
    choices: [
      {
        id: 'c1',
        label: '由西湖票号提供低息启动贷款，树立平权商界标杆',
        summary: '白银 -280 两，人人平等 +4.5%，政治声望 +14，女性成员经济 +5。',
        costHint: '-280两',
        outcome: {
          silverDelta: -280,
          politicalDelta: 14,
          ideologyDelta: { egalitarianism: 4.5 },
          randomCharacterStatBoost: { stat: 'economy', amount: 5, filterGender: 'female' },
          chronicleResult: '青莲商行半年盈利翻倍，彻底击碎了“女子难理大事”的陈腐偏见！',
        },
      },
      {
        id: 'c2',
        label: '与武林织造厂结成供销联盟共享商路',
        summary: '白银 +380 两，人人平等 +2.5%，全体亲疏度 +4。',
        outcome: {
          silverDelta: 380,
          allClosenessDelta: 4,
          ideologyDelta: { egalitarianism: 2.5 },
          chronicleResult: '强强联手打通杭城高端零售，财源与口碑双丰收。',
        },
      },
    ],
  },
];

// 预置名士门生库（优先出现在钱塘招贤榜）
export const NAMED_RECRUIT_POOL: {
  name: string;
  gender: 'male' | 'female';
  personality: PersonalityType;
  traits: string[];
  bio: string;
}[] = [
  {
    name: '陆景行',
    gender: 'male',
    personality: '务实沉稳',
    traits: ['算学天才', '务实技术官僚'],
    bio: '湖州寒门子弟，以绘扇谋生却自学勾股测绘与水利测量，慕名投奔杭州贾氏万松学院。',
  },
  {
    name: '谢明昭',
    gender: 'female',
    personality: '独立刚烈',
    traits: ['女权先驱', '狂热改革派'],
    bio: '金陵书香落魄才女，不甘屈从包办婚姻逃至杭州投靠贾氏，文笔犀利如刀，立志考取女进士。',
  },
  {
    name: '许仲淹',
    gender: 'male',
    personality: '刚毅果敢',
    traits: ['铁面清流', '狂热改革派'],
    bio: '两浙盐工之子，目睹盐政贪腐横行立誓入仕肃贪，毅然投入贾韬门下研习法政审计。',
  },
  {
    name: '唐映雪',
    gender: 'female',
    personality: '温婉依附',
    traits: ['算学天才', '实业干才'],
    bio: '杭州城南染坊孤女，心思细腻、过目不忘，极擅织造账目核算与工坊成本管控。',
  },
  {
    name: '宋应衡',
    gender: 'male',
    personality: '务实沉稳',
    traits: ['格物痴迷者', '务实技术官僚'],
    bio: '江西寒士，游历江南考察农具矿冶著有格物手札数十卷，听闻钱塘高炉炼铁便专程来投。',
  },
  {
    name: '叶青鸾',
    gender: 'female',
    personality: '清高孤傲',
    traits: ['女权先驱', '铁面清流'],
    bio: '徽州茶商遗孤，通晓商法契约，不惧豪强恫吓，愿助贾氏整顿浙西商政风气。',
  },
  {
    name: '方知白',
    gender: 'male',
    personality: '热忱理想',
    traits: ['才思敏捷', '狂热改革派'],
    bio: '绍兴青年举子，弃八股改研新学策论，在西湖诗社力挺男女平权而被族人斥为异端，遂投贾氏。',
  },
  {
    name: '柳如烟',
    gender: 'female',
    personality: '温婉依附',
    traits: ['长袖善舞', '理财圣手'],
    bio: '昔日秦淮才女脱籍赴杭，通晓音律诗文与银钱筹划，仰慕贾韬风采愿入贾府效劳。',
  },
  {
    name: '韩启明',
    gender: 'male',
    personality: '刚毅果敢',
    traits: ['务实技术官僚', '坚韧不拔'],
    bio: '台州戚家军旧部子弟，通晓火铳操练与野战工事，愿为新式国防贡献毕生所学。',
  },
  {
    name: '温晴川',
    gender: 'female',
    personality: '热忱理想',
    traits: ['算学天才', '女权先驱'],
    bio: '温州海商之女，随父见识过西洋钟表与海图，立志在杭州兴办近代化工与女学。',
  },
];

// 无限程序化生成江南寒门门生姓名库
const SURNAMES = [
  '沈', '陆', '徐', '顾', '钱', '孙', '李', '周', '吴', '郑', '王', '冯', '陈', '褚', '卫', '蒋',
  '韩', '杨', '朱', '秦', '尤', '许', '何', '吕', '施', '张', '陶', '姜', '戚', '谢', '邹', '喻',
  '柏', '苏', '潘', '葛', '范', '彭', '鲁', '韦', '马', '方', '任', '袁', '柳', '唐', '薛', '贺',
];
const MALE_GIVEN = [
  '文渊', '明哲', '景行', '承恩', '致远', '子昂', '彦博', '修齐', '思敬', '克明',
  '廷玉', '鸿渐', '伯庸', '叔同', '清河', '崇德', '怀远', '元亮', '守仁', '继光',
  '望舒', '少游', '安石', '希文', '润之', '维桢', '玄策', '云帆', '长风', '济川',
];
const FEMALE_GIVEN = [
  '清照', '婉仪', '映雪', '若兰', '明月', '知夏', '素心', '青黛', '玉衡', '昭华',
  '舒窈', '云锦', '嘉禾', '令仪', '静姝', '含章', '幼清', '采薇', '凌波', '碧落',
  '惊鸿', '凝霜', '锦瑟', '知秋', '南烟', '初霁', '惜朝', '疏影', '听荷', '秋水',
];
const PERSONALITIES: PersonalityType[] = [
  '独立刚烈', '温婉依附', '刚毅果敢', '圆滑世故', '清高孤傲', '务实沉稳', '热忱理想',
];
const MALE_ORIGINS = [
  '出身嘉兴耕读寒门，厌倦八股空谈，慕杭州万松新学之名跋涉来投。',
  '原为大运河船帮账房先生，精于算盘与物流调度，盼在贾氏实业一展抱负。',
  '系宁波海防匠户后裔，自幼熟习锻铁机械与海图测绘，愿为新式兵工效力。',
  '乃绍兴府落第秀才，通晓大明律例与税政弊病，立志投考新式进士革除旧弊。',
  '早年随商队往来浙闽南洋，眼界开阔，深信实业与商法方为富国之本。',
];
const FEMALE_ORIGINS = [
  '出身苏州织造世家旁支，自幼精通账目与丝织工艺，不甘终身困于深闺。',
  '系湖州落魄书香之女，暗中熟读算学典籍与律法，闻杭州兴办女学特来投奔。',
  '乃钱塘药铺掌柜孤女，熟稔本草化学与账务，仰慕贾氏平等新风愿入府效力。',
  '生于徽州茶商之家，才思敏捷、谈吐不俗，盼凭真才实学经商入仕。',
  '曾于西湖书社女扮男装听讲格物之学，钦佩贾韬变法气魄，毅然投帖拜门。',
];
const TRAIT_POOL_M = [
  '算学天才', '务实技术官僚', '铁面清流', '狂热改革派', '理财圣手', '格物痴迷者', '才思敏捷', '坚韧不拔',
];
const TRAIT_POOL_F = [
  '女权先驱', '算学天才', '实业干才', '理财圣手', '铁面清流', '才思敏捷', '狂热改革派', '坚韧不拔',
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 每次生成 3 名「钱塘招贤榜」候选人（优先取预置名士，后无缝程序化无限生成；学校总等级越高，候选人属性下限越高）
 */
export function generateRecruitCandidates(
  existingNames: Set<string>,
  schoolTotalLevel: number
): RecruitCandidate[] {
  const candidates: RecruitCandidate[] = [];
  const usedNames = new Set(existingNames);

  // 学校品质加成：每级学校提升候选人基础属性下限 +1.5（最高 +14）
  const schoolBonus = Math.min(14, Math.floor(schoolTotalLevel * 1.5));

  const unusedNamed = NAMED_RECRUIT_POOL.filter((p) => !usedNames.has(p.name));

  for (let i = 0; i < 3; i++) {
    // 保证 3 人中尽量男女均衡（至少 1 女 1 男）
    const preferGender: 'male' | 'female' = i === 0 ? 'female' : i === 1 ? 'male' : Math.random() < 0.5 ? 'female' : 'male';
    const namedPick = unusedNamed.find((p) => !usedNames.has(p.name) && p.gender === preferGender)
      ?? unusedNamed.find((p) => !usedNames.has(p.name));

    if (namedPick) {
      usedNames.add(namedPick.name);
      const stats = {
        politics: Math.min(94, randInt(58 + schoolBonus, 82 + Math.floor(schoolBonus / 2))),
        economy: Math.min(94, randInt(56 + schoolBonus, 82 + Math.floor(schoolBonus / 2))),
        engineering: Math.min(94, randInt(56 + schoolBonus, 84 + Math.floor(schoolBonus / 2))),
        integrity: Math.min(96, randInt(72 + Math.floor(schoolBonus / 2), 92)),
      };
      const avg = (stats.politics + stats.economy + stats.engineering + stats.integrity) / 4;
      candidates.push({
        id: `cand_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        name: namedPick.name,
        gender: namedPick.gender,
        age: randInt(17, 25),
        personality: namedPick.personality,
        stats,
        traits: [...namedPick.traits],
        bio: namedPick.bio,
        hireCost: Math.round(240 + Math.max(0, avg - 60) * 8),
      });
    } else {
      const gender = preferGender;
      const givenPool = gender === 'female' ? FEMALE_GIVEN : MALE_GIVEN;
      let fullName = '';
      for (let g = 0; g < 30; g++) {
        const s = SURNAMES[randInt(0, SURNAMES.length - 1)];
        const n = givenPool[randInt(0, givenPool.length - 1)];
        if (!usedNames.has(s + n)) {
          fullName = s + n;
          break;
        }
      }
      if (!fullName) fullName = `浙士${randInt(100, 999)}`;
      usedNames.add(fullName);

      // 随机特长偏科，让候选人各有鲜明定位（如偏经济、偏工程、偏政务）
      const specialty = randInt(0, 2);
      const low = 46 + schoolBonus;
      const high = 76 + Math.floor(schoolBonus * 0.7);
      const stats = {
        politics: Math.min(95, randInt(low, high) + (specialty === 0 ? 12 : 0)),
        economy: Math.min(95, randInt(low, high) + (specialty === 1 ? 12 : 0)),
        engineering: Math.min(95, randInt(low, high) + (specialty === 2 ? 12 : 0)),
        integrity: Math.min(96, randInt(64 + Math.floor(schoolBonus / 2), 92)),
      };
      const traitPool = gender === 'female' ? TRAIT_POOL_F : TRAIT_POOL_M;
      const t1 = traitPool[randInt(0, traitPool.length - 1)];
      let t2 = traitPool[randInt(0, traitPool.length - 1)];
      if (t2 === t1) t2 = traitPool[(traitPool.indexOf(t1) + 1) % traitPool.length];
      const origins = gender === 'female' ? FEMALE_ORIGINS : MALE_ORIGINS;
      const avg = (stats.politics + stats.economy + stats.engineering + stats.integrity) / 4;

      candidates.push({
        id: `cand_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        name: fullName,
        gender,
        age: randInt(17, 27),
        personality: PERSONALITIES[randInt(0, PERSONALITIES.length - 1)],
        stats,
        traits: [t1, t2],
        bio: origins[randInt(0, origins.length - 1)],
        hireCost: Math.round(220 + Math.max(0, avg - 58) * 8),
      });
    }
  }

  return candidates;
}

export const CHILD_SURNAME_MALE_NAMES = [
  '景恒', '承安', '知行', '明哲', '元朗', '维新', '启泰', '思远', '宏毅', '致远',
];

export const CHILD_SURNAME_FEMALE_NAMES = [
  '清漪', '明月', '知夏', '若华', '令仪', '昭宁', '舒窈', '云起', '映微', '嘉禾',
];
