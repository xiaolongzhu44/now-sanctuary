import type { MethodItem } from '../types';

export const BUILTIN_METHODS: MethodItem[] = [
  // ==================== 呼吸法 (breath) — 5 项 ====================
  {
    id: 'box-breathing',
    name: '4-4-4-4 箱式呼吸',
    subtitle: 'Box Breathing · 军事级高压稳态节律',
    category: 'breath',
    durationMinutes: 4,
    difficulty: '即时可用',
    rationale:
      '均等的四拍节律（吸4秒—屏4秒—呼4秒—空4秒）能迅速稳定血液二氧化碳分压，调节脑干蓝斑核（Locus Coeruleus）的去甲肾上腺素分泌，同时让注意力依附于清晰几何节奏，在高压决策或紧张前快速实现「冷静而警觉」的平衡态。',
    steps: [
      {
        title: '调身定锚',
        instruction: '端坐椅面，双脚平踏地板，轻垂双肩，先用嘴缓缓吐尽肺部残余浊气，为第一轮留出空间。',
        durationSeconds: 20,
      },
      {
        title: '第 1–2 轮：建立四拍方阵',
        instruction: '鼻吸 4 秒感受腹部隆起 → 柔和屏息 4 秒不耸肩 → 均匀呼气 4 秒 → 呼尽后静停 4 秒。在心中描绘正方形的四条边。',
        durationSeconds: 45,
      },
      {
        title: '第 3–5 轮：深化平稳节律',
        instruction: '保持 4-4-4-4 均等节奏，不急于抢吸，细察屏息与空停那 4 秒里心跳逐渐放缓的安稳感。',
        durationSeconds: 60,
      },
      {
        title: '第 6–8 轮：觉察清明边界',
        instruction: '继续平稳循环，若杂念升起只需轻轻归回数字「一、二、三、四」，让前额叶恢复清晰主导权。',
        durationSeconds: 60,
      },
      {
        title: '自然收功',
        instruction: '松开数拍控制，恢复自然呼吸，停留片刻感受胸腔开阔与头脑清明，再平稳进入下一项行动。',
        durationSeconds: 25,
      },
    ],
    pitfalls: [
      '屏息时切忌紧绷喉咙或耸肩，应像轻轻关上一扇木门般柔和暂停。',
      '如果 4 秒感到气短，可先调整为 3-3-3-3，切勿憋气至头晕。',
    ],
    bestFor: ['overwhelm', 'future_anxiety', 'seeking_flow'],
    tags: ['高压稳态', '自主神经', '即时急救', '清晰专注'],
  },
  {
    id: 'breath-478',
    name: '4-7-8 副交感安神呼吸',
    subtitle: '4-7-8 Parasympathetic Reset · 快速降温神经警报',
    category: 'breath',
    durationMinutes: 3,
    difficulty: '即时可用',
    rationale:
      '由整合医学先驱安德鲁·韦尔基于古老瑜伽调息法提炼。呼气时长为吸气的两倍（8秒 vs 4秒），能强力刺激迷走神经释放乙酰胆碱，迅速减缓心率并抑制交感神经的战逃反应，是应对焦虑飙升、情绪失控与睡前思绪狂飙的天然镇静剂。',
    steps: [
      {
        title: '舌尖轻抵上颚',
        instruction: '将舌尖轻放在上门牙后方的牙龈脊上，保持全程轻触；先经微张的双唇轻轻发「呼」声吐气清空肺部。',
        durationSeconds: 20,
      },
      {
        title: '第一轮循环（4-7-8）',
        instruction: '闭唇经鼻柔和吸气 4 秒 → 放松肩颈屏息 7 秒 → 经微张嘴唇缓慢匀速呼气 8 秒，伴随轻柔如风的气流声。',
        durationSeconds: 30,
      },
      {
        title: '第二、三轮循环',
        instruction: '保持 4:7:8 的黄金比例，把注意力全部放在长达 8 秒的呼气末端，感受全身肌张力随气流融化。',
        durationSeconds: 50,
      },
      {
        title: '第四轮深层沉降',
        instruction: '完成最后一轮 4-7-8 呼吸，察觉呼气时下颌、眉心与腹部同时松弛，焦虑的尖刺悄然变钝。',
        durationSeconds: 30,
      },
      {
        title: '静息体察',
        instruction: '放下刻意节律，静静体会此刻变慢的心跳与沉入椅背的身体重量，确认「此时此刻我是安全的」。',
        durationSeconds: 25,
      },
    ],
    pitfalls: [
      '关键在于 4:7:8 的相对比例，不必死磕绝对秒数；初练者可稍快计数，熟练后再放慢。',
      '单次练习以 4 轮为宜，避免过度换气导致轻微头晕。',
    ],
    bestFor: ['future_anxiety', 'overwhelm', 'somatic_disconnect'],
    tags: ['迷走神经', '快速安神', '助眠减压', '急救呼吸'],
  },
  {
    id: 'physiological-sigh',
    name: '生理叹息双吸气',
    subtitle: 'Physiological Sigh · 斯坦福神经实验室极速减压法',
    category: 'breath',
    durationMinutes: 2,
    difficulty: '即时可用',
    rationale:
      '斯坦福大学安德鲁·胡伯曼与杰克·费尔德曼团队研究证实：人在紧张时肺部微小肺泡容易塌陷，导致二氧化碳积聚并触发恐慌信号。通过「鼻深吸 + 鼻短补吸」两次连续吸气撑开全部肺泡，再以极长呼气彻底排出废气，仅需 1～3 次就能以生理学最快速度降低实时应激水平。',
    steps: [
      {
        title: '觉察此刻应激点',
        instruction: '暂停眼前正在做的事，快速扫描胸口发紧或呼吸急促的位置，不做评判，准备用呼吸直接给神经系统降温。',
        durationSeconds: 15,
      },
      {
        title: '第一组双吸长呼',
        instruction: '经鼻深深吸气至肺部八成满 → 毫不停顿再经鼻快速短促补吸一口至全满 → 经口极缓慢地长长叹出一口气直至吐净。',
        durationSeconds: 25,
      },
      {
        title: '第二至四组连续释放',
        instruction: '连续进行 3 次「双吸 + 长呼」，每次长呼气时想象肩膀向下沉落两厘米，释放积压在胸膈的紧张。',
        durationSeconds: 45,
      },
      {
        title: '回归自然呼吸',
        instruction: '最后做一次柔和的自然呼吸，对比 1 分钟前与此刻胸口松紧度和思绪清晰度的差异。',
        durationSeconds: 20,
      },
    ],
    pitfalls: [
      '第二口短补吸要轻快自然，只需把顶部肺泡充盈，不必猛力吸到胸口发痛。',
      '呼气务必比两次吸气之和更长、更松弛，这才是触发心率下降的关键开关。',
    ],
    bestFor: ['overwhelm', 'future_anxiety', 'somatic_disconnect'],
    tags: ['斯坦福神经科学', '30秒降压', '实时减压', '随时可用'],
  },
  {
    id: 'anapanasati',
    name: '安般念·数息归元',
    subtitle: 'Anapanasati · 两千五百年经典观息定心法',
    category: 'breath',
    durationMinutes: 8,
    difficulty: '日常修行',
    rationale:
      '源自巴利经典《安般念经》的根本止观法门。不同于强行改变呼吸节律的调息，安般念要求完全尊重呼吸的自然长短，只将微细觉知安放在鼻孔下缘（人中处）气流进出的触感，配合「一至十」轻柔数息，精准锻造前额叶持续专注与元认知监控网络。',
    steps: [
      {
        title: '端身正意',
        instruction: '脊柱如叠铜钱般自然挺直而不僵硬，下颌微收，双手轻搭大腿或结定印，微闭双眼或垂帘看前方一米地面。',
        durationSeconds: 30,
      },
      {
        title: '寻找鼻端触点',
        instruction: '不刻意深呼吸，只细腻感受自然呼吸经过鼻孔边缘的微凉（吸气）与微暖（呼气），找到最清晰的触觉锚点。',
        durationSeconds: 60,
      },
      {
        title: '一至十轻柔数息',
        instruction: '自然吸气，呼气结束时在心里轻声默数「一」；下一次呼气结束数「二」，直至「十」后再从「一」循环。',
        durationSeconds: 120,
      },
      {
        title: '走神即微笑重来',
        instruction: '若数到「三」时思绪飞去想工作或往事，一经察觉立刻温和放下责备，坦然回到「一」重新开始——每一次拉回都是在强健定力。',
        durationSeconds: 120,
      },
      {
        title: '离数纯观',
        instruction: '最后阶段放开数字，只纯然陪伴每一口呼吸如潮水自然来去，感受心湖渐渐澄澈无波。',
        durationSeconds: 90,
      },
      {
        title: '缓缓出定',
        instruction: '轻轻动一动手指脚趾，搓热掌心轻敷双眼，带着这份清澈安稳缓缓睁开眼睛。',
        durationSeconds: 30,
      },
    ],
    pitfalls: [
      '不要因为反复数不到十就懊恼——察觉走神并拉回「一」的那一刹那，正是觉知肌肉增长的黄金瞬间。',
      '避免用大脑控制呼吸长短，只需做忠实的观察者，呼吸长便知其长，短便知其短。',
    ],
    bestFor: ['mind_wandering', 'past_regret', 'seeking_flow'],
    tags: ['安般念', '东方禅修', '持续专注', '元认知'],
  },
  {
    id: 'resonance-breathing',
    name: '5.5 秒心率共振呼吸',
    subtitle: 'Resonance Frequency Breathing · 提升心率变异性 HRV',
    category: 'breath',
    durationMinutes: 6,
    difficulty: '日常修行',
    rationale:
      '现代心肺生理学发现，成年人的心血管压力感受器反射存在约 0.1 Hz（每分钟约 5.5～6 次呼吸）的天然共振频率。以「吸气 5.5 秒、呼气 5.5 秒」的柔和正弦波呼吸，能最大化提升心率变异性（HRV），同步校准血压、自主神经与情绪调节中枢，带来深层而充满韧性的宁静。',
    steps: [
      {
        title: '松肩沉腹预备',
        instruction: '将一只手轻放于肚脐下方，松开腰带或衣领的束缚，准备进入丝滑无顿挫的腹式呼吸波浪。',
        durationSeconds: 25,
      },
      {
        title: '进入 5.5 秒正弦节律',
        instruction: '经鼻柔和、连续地吸气 5.5 秒让腹部如气球缓缓鼓起 → 不屏息，立刻平滑过渡至呼气 5.5 秒。',
        durationSeconds: 90,
      },
      {
        title: '打磨转折点圆润感',
        instruction: '留意吸气顶峰与呼气谷底的转换，像海浪拍岸后顺滑退去一样，消除任何生硬的停顿或急促。',
        durationSeconds: 100,
      },
      {
        title: '心脑共振沉浸',
        instruction: '保持约每分钟 5.5 次的悠长节律，感受胸口泛起温热而稳定的节拍，外界杂音自然退远。',
        durationSeconds: 100,
      },
      {
        title: '平稳收束',
        instruction: '逐渐放开节律引导，享受接下来数小时内自主神经保持高度弹性与安定的余韵。',
        durationSeconds: 30,
      },
    ],
    pitfalls: [
      '吸气量保持平时自然气量即可，无需拼命吸满，否则 5.5 秒节奏容易造成胸腔紧绷。',
      '不要在吸呼之间硬性憋气，重点在于丝滑连续的波浪感。',
    ],
    bestFor: ['future_anxiety', 'overwhelm', 'somatic_disconnect'],
    tags: ['HRV共振', '心肺同步', '情绪韧性', '科学调息'],
  },

  // ==================== 躯体与感官法 (somatic) — 4 项 ====================
  {
    id: 'grounding-54321',
    name: '5-4-3-2-1 感官即时锚定',
    subtitle: '5-4-3-2-1 Sensory Grounding · 切断反刍与惊恐漩涡',
    category: 'somatic',
    durationMinutes: 3,
    difficulty: '即时可用',
    rationale:
      '临床心理学广泛验证的急性接地技术。大脑的默认模式网络（负责过去悔恨与未来灾难化想象）与直接感官体验网络在神经资源上互斥；依次激活视觉、触觉、听觉、嗅觉与内在味觉/体感，能强制将意识从虚幻的心理时间拉回无可辩驳的物理此刻。',
    steps: [
      {
        title: '视觉：看见 5 样细微之物',
        instruction: '缓缓环视四周，在心里具体命名 5 样平时容易忽略的细节（例如桌面的木纹、窗沿的光影、杯口的反光）。',
        durationSeconds: 35,
      },
      {
        title: '触觉：感受 4 种身体接触',
        instruction: '细察 4 种真实的物理触感：双脚踩在鞋底的压力、衣物贴合皮肤的质地、指尖触碰桌面的凉意、脊背依靠椅背的承托。',
        durationSeconds: 35,
      },
      {
        title: '听觉：辨识 3 层环境声音',
        instruction: '轻闭双眼或放松视线，剥离评判地分辨 3 层远近不同的声音（如远处车流、室内空调低鸣、自己细微的呼吸声）。',
        durationSeconds: 35,
      },
      {
        title: '嗅觉：捕捉 2 缕空气气息',
        instruction: '轻吸两口空气，分辨 2 种细微气味（如纸张墨香、茶香、洗衣液淡香或窗外空气的微凉干湿感）。',
        durationSeconds: 30,
      },
      {
        title: '味觉/体觉：锚定 1 处内在实感',
        instruction: '感受口腔内的余味或喝一小口温水滑过喉咙的轨迹，同时默念：「此刻，我完整地存在于这里。」',
        durationSeconds: 30,
      },
    ],
    pitfalls: [
      '切忌草草走马观花地报菜名，每个感官项都要真实停留 3～5 秒去「感受」而非「思考」。',
      '若环境气味极淡，可以凑近手腕、茶杯或衣袖去捕捉真实细微气息。',
    ],
    bestFor: ['overwhelm', 'future_anxiety', 'somatic_disconnect', 'past_regret'],
    tags: ['感官接地', '惊恐急救', '切断反刍', '立刻生效'],
  },
  {
    id: 'body-scan',
    name: '身体扫描觉察',
    subtitle: 'Somatic Body Scan · 唤醒脖子以下的临在智慧',
    category: 'somatic',
    durationMinutes: 10,
    difficulty: '日常修行',
    rationale:
      '乔·卡巴金 MBSR 正念减压的核心基石练习。慢性压力与未消化的情绪会以微小的肌筋膜紧绷长期滞留在咬肌、肩颈与腹部。用如手电筒般温柔、不评判的觉知光束自下而上巡检全身，可显著激活脑岛皮层（内感受中枢），重建身心统一感。',
    steps: [
      {
        title: '安顿姿势与重心落地',
        instruction: '仰卧或靠背端坐，双手自然垂放身侧，感受重力均匀承托全身，做三次缓慢深长的叹气式呼气。',
        durationSeconds: 45,
      },
      {
        title: '双足与双腿扫描',
        instruction: '把觉知光束移至十根脚趾、脚心、脚踝，再缓缓向上扫过小腿、膝盖与大腿，单纯感知温热、麻胀或衣物触感。',
        durationSeconds: 100,
      },
      {
        title: '骨盆、腰背与腹部',
        instruction: '觉察臀部与座椅或床面的接触压力，留意下背部的松紧，再将光束照进随呼吸自然起伏的柔软腹腔。',
        durationSeconds: 100,
      },
      {
        title: '胸腔、双手与肩颈',
        instruction: '感受心脏隐微的搏动与双手指尖的温热脉动；重点照拂极易囤积压力的双肩与颈后，随呼气允许它们柔软下沉。',
        durationSeconds: 110,
      },
      {
        title: '面部微肌群与头顶',
        instruction: '逐一放松紧咬的牙关、舌根、双颊、眼周与紧锁的眉心，最后像温柔的晨光包裹整个头颅。',
        durationSeconds: 90,
      },
      {
        title: '全身一体呼吸',
        instruction: '把聚光灯放大到整具身体，感受从脚底到头顶浑然一体地随着呼吸微弱起伏，安住在这份沉实存在中。',
        durationSeconds: 60,
      },
    ],
    pitfalls: [
      '扫描的目标是「如实觉察」而非「强迫放松」——如果某处酸痛依然紧绷，只需温柔允许它在那里即可。',
      '若过程中感到困倦想睡，可微微睁眼或改采端坐姿，以保持清醒的觉察质感。',
    ],
    bestFor: ['somatic_disconnect', 'overwhelm', 'acceptance'],
    tags: ['MBSR', '脑岛觉察', '释放肌紧张', '睡前修复'],
  },
  {
    id: 'walking-meditation',
    name: '慢速行禅',
    subtitle: 'Mindful Walking / Kinhin · 移动中的当下道场',
    category: 'somatic',
    durationMinutes: 8,
    difficulty: '日常修行',
    rationale:
      '许多思绪极度活跃或久坐疲惫的人很难在静坐中立刻安定。慢速行禅将动态本体感觉（重心转移、足底压力、肌肉微收缩）作为强力锚点，同步促进大脑神经营养因子（BDNF）分泌与淋巴循环，让你在「走向无处可去之地」的每一步里落地此刻。',
    steps: [
      {
        title: '划定短径与站立归零',
        instruction: '在室内或林荫道选一段 5～10 米平直路径。先静立片刻，双脚与肩同宽，感受全身重量稳稳穿过足底落入大地。',
        durationSeconds: 30,
      },
      {
        title: '拆解脚步三拍：提—移—落',
        instruction: '将步速放慢至平时的三分之一。清晰觉察左脚跟「提起」、脚掌向前「移动」、脚底柔和「落地」并承接重心的完整过程。',
        durationSeconds: 110,
      },
      {
        title: '重心无缝交接',
        instruction: '不低头死盯双脚，目光柔和落在前方两米处。体会体重如水流般从一只脚完整转移至另一只脚，双臂自然轻摆或轻叠腹前。',
        durationSeconds: 120,
      },
      {
        title: '端点正念转身',
        instruction: '走到路径尽头时不要机械猛转，先双脚并拢停顿一息，觉察「想要转身」的意图，再分两小步从容转向继续行走。',
        durationSeconds: 110,
      },
      {
        title: '带入日常步伐',
        instruction: '最后两分钟逐步恢复自然步速，同时保留 30% 的注意力停留在双脚触地的踏实节奏上，感受每一步皆是抵达。',
        durationSeconds: 60,
      },
    ],
    pitfalls: [
      '不要为了走得慢而屏住呼吸或走路僵硬像机器人，应保持松弛、优雅且自然的平衡感。',
      '走神时只需暂停半秒，重新感受此刻哪一只脚正承受更多体重即可拉回。',
    ],
    bestFor: ['mind_wandering', 'somatic_disconnect', 'overwhelm'],
    tags: ['动态冥想', '本体感觉', '久坐重启', '一行禅师'],
  },
  {
    id: 'mindful-sipping',
    name: '正念喝茶 / 进食仪式',
    subtitle: 'Mindful Sipping Ritual · 唤醒日常感官的微禅修',
    category: 'somatic',
    durationMinutes: 5,
    difficulty: '即时可用',
    rationale:
      '现代人常常边刷信息流边把一杯好茶或一顿饭在麻木中吞咽殆尽，大脑甚至没有收到「已饱足」的感官回执。通过 5 分钟全感官品饮仪式，激活嗅球、味蕾与迷走神经消化支，把每天必做的小事转化为高密度的当下充电站。',
    steps: [
      {
        title: '净空干扰，双手捧杯',
        instruction: '将手机翻扣到臂长之外，端起一杯温茶、清咖或温水。双手轻握杯身，纯粹感受瓷器或玻璃传来的温度与重量。',
        durationSeconds: 35,
      },
      {
        title: '观色闻香',
        instruction: '注视杯中水汽氤氲与汤色明暗；将杯口凑近鼻端深吸一口，分辨第一层香气与随后散开的尾韵，不急于入口。',
        durationSeconds: 45,
      },
      {
        title: '第一口慢品',
        instruction: '轻啜一小口，先不急着吞咽，让液体在舌尖、舌侧与上颚停留 5 秒，细腻体味温度变化、甘甜、微苦或清冽质感。',
        durationSeconds: 60,
      },
      {
        title: '追踪温热轨迹',
        instruction: '缓缓咽下，用内在觉察追踪那一小股温润水流顺着食道缓缓滑入胃部的轨迹，再自然做一次柔和呼气。',
        durationSeconds: 60,
      },
      {
        title: '心怀感恩放杯',
        instruction: '重复慢品两三口，轻轻将杯子放回桌面，感受这一刻无需追逐任何远方、本身即已丰盈的微小满足。',
        durationSeconds: 60,
      },
    ],
    pitfalls: [
      '切忌边喝边回消息或看视频，哪怕只有 5 分钟也要捍卫纯净的单通道感官体验。',
      '不要在脑中评判「这茶泡得不够专业」，重点是如实品味它此刻真实的味道。',
    ],
    bestFor: ['somatic_disconnect', 'mind_wandering', 'acceptance'],
    tags: ['生活禅', '赵州吃茶', '感官苏醒', '日常微仪式'],
  },

  // ==================== 认知解离法 (cognitive) — 5 项 ====================
  {
    id: 'psych-vs-clock-time',
    name: '心理时间 vs 时钟时间辨析',
    subtitle: 'Psychological vs. Clock Time · 斩断时间幻觉的手术刀',
    category: 'cognitive',
    durationMinutes: 5,
    difficulty: '日常修行',
    rationale:
      '基于埃克哈特·托利的时间辨析与认知行为疗法（CBT）的「事实—推演分离术」。大脑常常把「实用的日程规划（时钟时间）」与「情绪化的灾难预演或旧事反刍（心理时间）」混为一谈。清晰划出二者边界，能瞬间将无解的情绪雾霾转化为可执行的具体微动作。',
    steps: [
      {
        title: '捕获此刻的时间焦虑',
        instruction: '闭眼停顿 20 秒，把此刻最令你烦躁或心慌的念头原样拎出来（例如「周五汇报万一搞砸怎么办」「昨天那句话说得太蠢了」）。',
        durationSeconds: 40,
      },
      {
        title: '一刀切开：时钟 vs 心理',
        instruction: '问自己：「这团念头里，哪一部分是具体可执行的『时钟时间事务』？哪一部分是情绪渲染的『心理时间戏剧』？」',
        durationSeconds: 60,
      },
      {
        title: '为时钟时间提取 1 个微行动',
        instruction: '若存在实际待办，用最冷静的语言写下一个具体时间点与第一步动作（如「明早 9:30 花 20 分钟核对第 3 页数据」），放进日程表。',
        durationSeconds: 60,
      },
      {
        title: '对心理时间按下静音键',
        instruction: '对剩余所有关于面子、后悔与未来灾难的脑补剧场轻声说：「这部分属于心理时间，它无法解决任何问题，我现在撤回对它的关注。」',
        durationSeconds: 60,
      },
      {
        title: '锚定此刻物理现实',
        instruction: '做两次深呼气，把视线落回眼前的房间与手头的这一分钟，确认：「时钟事务已妥善安排，此刻我完全自由。」',
        durationSeconds: 40,
      },
    ],
    pitfalls: [
      '警惕心理时间伪装成「负责任的提前思考」——如果同一件事在 10 分钟内重复想了三遍却没产出新行动，那就是纯粹的心理时间反刍。',
      '提炼出时钟行动后务必立刻记在纸或日历上，否则大脑仍会反复提醒你。',
    ],
    bestFor: ['future_anxiety', 'past_regret', 'overwhelm'],
    tags: ['当下的力量', '认知辨析', '止损内耗', '清晰决策'],
  },
  {
    id: 'thought-labeling',
    name: '念头标签放手法',
    subtitle: 'Thought Labeling · 过去 / 未来 / 评判即时解离',
    category: 'cognitive',
    durationMinutes: 5,
    difficulty: '即时可用',
    rationale:
      '神经成像研究表明，仅仅用简短中性的语言给情绪或念头贴上客观标签（Affect/Thought Labeling），就能在数秒内降低杏仁核激活度并增强右侧腹外侧前额叶（rvLPFC）的调控力。把纠缠的思绪归类为「过去」「未来」或「评判」，即可瞬间跳出念头内容，回到觉知本身。',
    steps: [
      {
        title: '摆好观察姿态',
        instruction: '舒服坐好，把你的心想象成一条安静流淌的小溪，漂过水面的落叶就是不断冒出来的念头，而你只坐在岸边观看。',
        durationSeconds: 30,
      },
      {
        title: '捕获并轻声贴标',
        instruction: '每当一个念头浮现，不跟它辩论，只用最轻柔的中性标签命名它的类型：「这是关于过去的记忆」「这是关于未来的担忧」或「这是一条自我评判」。',
        durationSeconds: 90,
      },
      {
        title: '目送落叶顺流漂远',
        instruction: '贴完标签后，想象把这个念头轻轻放到一片落叶上，看着它顺着溪水自然漂离视线，再把注意力收回到平稳呼吸上。',
        durationSeconds: 90,
      },
      {
        title: '识别重复出现的常客',
        instruction: '如果同一个担忧反复漂来三次，带着一丝幽默感微笑标记：「哦，『担心进度』号老朋友又来打卡了」，不加对抗地再次放流。',
        durationSeconds: 60,
      },
      {
        title: '安住岸边清明',
        instruction: '最后半分钟体会「岸边观察者」的稳固——落叶千变万化，而岸边始终安静、干燥且安稳。',
        durationSeconds: 30,
      },
    ],
    pitfalls: [
      '标签要简短、客观、不带贬义（用「担忧念头」而非「我又在胡思乱想真没用」）。',
      '不要陷入「贴完标签又开始分析为什么会有这个念头」的套娃陷阱，贴完即放手。',
    ],
    bestFor: ['mind_wandering', 'past_regret', 'future_anxiety'],
    tags: ['认知解离', '杏仁核降温', 'ACT疗法', '元认知'],
  },
  {
    id: 'rain-protocol',
    name: 'RAIN 情绪觉察四步法',
    subtitle: 'Recognize · Allow · Investigate · Nurture',
    category: 'cognitive',
    durationMinutes: 7,
    difficulty: '日常修行',
    rationale:
      '由临床心理学家与正念导师塔拉·布莱克系统推广的情绪转化协议。当愧疚、恐慌、委屈或怒火席卷而来时，压抑与爆发都会加重伤害；RAIN 通过「辨认—允许—体察—滋养」四步，将情绪风暴转化为深层的自我理解与副交感安抚。',
    steps: [
      {
        title: 'R · Recognize（清醒辨认）',
        instruction: '停下自动驾驶，温和地问自己：「此时此刻，我内心正在发生什么？」精准命名核心情绪（如焦灼、失落、委屈或恐惧）。',
        durationSeconds: 60,
      },
      {
        title: 'A · Allow（如是允许）',
        instruction: '暂停急着赶走或修复它的冲动，在心里轻声默念「此刻它就在这里，我允许它暂时存在」，放下对抗带来的第二层痛苦。',
        durationSeconds: 70,
      },
      {
        title: 'I · Investigate（温柔体察）',
        instruction: '带着好奇而非批判，将注意力沉入身体：这股情绪藏在身体的哪里（喉咙发哽、胸口发沉、胃部发紧）？它最深处在渴望或害怕什么？',
        durationSeconds: 110,
      },
      {
        title: 'N · Nurture（慈悲滋养）',
        instruction: '将一只手轻放在胸口或腹部感受掌心温热，像安抚一位深感疲惫的挚友那样，对内心脆弱的自己说一句温暖的话（如「这确实不容易，我在这里陪着你」）。',
        durationSeconds: 100,
      },
      {
        title: '雨后澄明驻留',
        instruction: '静坐片刻，感受情绪云层在被真正看见与滋养后留下的开阔感——不再被情绪裹挟，而是安住于清朗的本心。',
        durationSeconds: 60,
      },
    ],
    pitfalls: [
      '在 I（体察）阶段容易滑回大脑讲故事和分析别人对错，请务必把重心锚定在躯体感受与自身需求上。',
      '滋养阶段不必勉强说出肉麻口号，哪怕只是温柔地把手放在心口深呼吸，本身就是极强的神经安抚信号。',
    ],
    bestFor: ['acceptance', 'overwhelm', 'past_regret'],
    tags: ['RAIN四步法', '情绪转化', '自我慈悲', '塔拉布莱克'],
  },
  {
    id: 'worry-container',
    name: '担忧推迟盒协议',
    subtitle: 'Worry Container Protocol · 临床级广泛性焦虑收容术',
    category: 'cognitive',
    durationMinutes: 5,
    difficulty: '日常修行',
    rationale:
      '源自宾夕法尼亚州立大学托马斯·博尔科韦茨团队的认知行为干预技术。大脑抗拒「绝对不准想」的压抑指令（白熊效应），但极易接受「推迟到固定时间再专门处理」的契约。把全天零散的焦虑打包收容进每天 15 分钟的专属担忧窗口，可立竿见影夺回其余 23 小时 45 分钟的当下专注。',
    steps: [
      {
        title: '设定今日「专属担忧窗口」',
        instruction: '在心中或日程表选定一个每天固定的 15 分钟时段（例如傍晚 18:30，切忌选在临睡前），郑重确立这是今天唯一允许担忧的时间。',
        durationSeconds: 40,
      },
      {
        title: '将此刻杂忧倾倒入盒',
        instruction: '拿出一张纸或本应用的觉察记录，用极简短语把盘旋在脑海里的未来担忧逐条卸下（只写标题，绝不展开推演细节）。',
        durationSeconds: 80,
      },
      {
        title: '盖上盒盖，签订推迟契约',
        instruction: '合上纸页，对大脑清晰宣告：「我已经认真记下这些事项，绝不会遗漏；现在我把它们封存在盒子里，傍晚 18:30 再打开逐一审视。」',
        durationSeconds: 45,
      },
      {
        title: '演练日间拦截话术',
        instruction: '在脑中预演：今天若担忧再次偷偷冒头，立刻礼貌提醒自己「谢谢提醒，这归 18:30 的担忧盒管，现在回到手头此刻」。',
        durationSeconds: 50,
      },
      {
        title: '轻装重返当下',
        instruction: '伸展双肩做一次长呼气，体验工作记忆被瞬间清空后的轻盈感，把全部清晰心力投入眼前正在做的事。',
        durationSeconds: 35,
      },
    ],
    pitfalls: [
      '到了约定的担忧窗口时，务必真的打开清单看一眼（你会惊讶地发现，届时超过 70% 的担忧已经自动显得无关紧要），这能建立大脑对契约的信任。',
      '不要把担忧窗口设在睡前两小时内，以免激活交感神经影响入睡。',
    ],
    bestFor: ['future_anxiety', 'mind_wandering', 'overwhelm'],
    tags: ['CBT临床工具', '破除白熊效应', '担忧收容', '夺回专注'],
  },
  {
    id: 'sky-and-clouds',
    name: '观察者视角抽离：天空与流云',
    subtitle: 'Sky & Clouds Witnessing · 退回恒常不动的觉知之座',
    category: 'cognitive',
    durationMinutes: 6,
    difficulty: '深度训练',
    rationale:
      '融合古老不二禅观与现代接纳承诺疗法（ACT）的「以景为我（Self-as-Context）」训练。痛苦来源于我们把自己等同于瞬息万变的念头风暴；通过空间意象化训练，在意识中区分「如云般生灭的体验」与「如天般澄明恒常的觉知主体」，从根源松开情绪绑架。',
    steps: [
      {
        title: '展开无垠苍穹',
        instruction: '闭眼端坐，想象头顶与四周的墙壁缓缓消融，你的觉知本身是一片辽阔无边、深邃澄澈的蔚蓝天空。',
        durationSeconds: 50,
      },
      {
        title: '观照白昼浮云与乌云',
        instruction: '把此刻脑海里的计划、懊恼、疲惫或刺耳的自我批评，全部看作形态各异的云朵——有的轻盈如絮，有的厚重如雷雨云，正缓缓飘入你的视野。',
        durationSeconds: 80,
      },
      {
        title: '体会天空的不染与不动',
        instruction: '向内细察：无论乌云多么浓密、闪电多么猛烈，天空本身有没有被淋湿、被划伤或被挤走哪怕一寸？天空只是静静容纳它经过。',
        durationSeconds: 90,
      },
      {
        title: '后退半步，认出自己即是天空',
        instruction: '每当发觉自己又钻进了某朵乌云里开始演戏，轻柔地在意识中向后退半步，重新确认：「我不是那阵焦躁的风雨，我是看见风雨的那片天空。」',
        durationSeconds: 90,
      },
      {
        title: '带着开阔视野回归',
        instruction: '缓缓睁眼，不缩小这份内在空间感，把此刻眼前的一切人、事、屏幕都安放在这片辽阔从容的觉知天空之下。',
        durationSeconds: 40,
      },
    ],
    pitfalls: [
      '不要急着把乌云吹散——急于赶走乌云本身就是又一朵名为「抗拒」的云；天空从不挑剔云的种类。',
      '保持身体脊柱自然舒展，躯体的开阔感会极大增强意识空间的体验。',
    ],
    bestFor: ['overwhelm', 'acceptance', 'past_regret', 'future_anxiety'],
    tags: ['观察者视角', 'ACT疗法', '天空隐喻', '心智解脱'],
  },

  // ==================== 深度心流法 (flow) — 4 项 ====================
  {
    id: 'ultradian-flow',
    name: '90 分钟超昼夜深度心流协议',
    subtitle: 'Ultradian Deep Flow · 顺应大脑黄金节律的巅峰专注',
    category: 'flow',
    durationMinutes: 6,
    difficulty: '深度训练',
    rationale:
      '睡眠与节律研究先驱纳撒尼尔·克莱特曼发现，人类在清醒时同样遵循约 90 分钟的「超昼夜节律（Ultradian Rhythm）」：大脑能维持高浓度乙酰胆碱与去甲肾上腺素聚焦的生理上限约为 90 分钟，前 15 分钟是冲破摩擦力的启动期，随后进入深层心流，结束后必须给予 15～20 分钟低刺激休息方能满血重启。',
    steps: [
      {
        title: '物理结界清空（净场）',
        instruction: '将手机调为飞行模式并放到视线不可及处，关闭电脑一切与当前任务无关的标签页与消息客户端，桌面上只保留必要工具与一杯水。',
        durationSeconds: 60,
      },
      {
        title: '锁定唯一可验证产出',
        instruction: '在纸上用一句话写下这 90 分钟的「唯一胜利标准」（例如「完成方案前两章初稿」），杜绝模糊的「随便看看资料」。',
        durationSeconds: 45,
      },
      {
        title: '视觉定焦 60 秒（唤醒去甲肾上腺素）',
        instruction: '将目光柔和而稳定地凝视眼前工作区域的一个静止点 45～60 秒，配合 4 次平稳深呼吸——视觉聚焦会直接驱动认知焦点收束。',
        durationSeconds: 60,
      },
      {
        title: '预演「15 分钟启动摩擦期」',
        instruction: '提前告诉自己：最初 10～15 分钟大脑感到些许抗拒、想找借口查资料是完全正常的生理爬坡，只需平稳度过，心流随后自然接管。',
        durationSeconds: 45,
      },
      {
        title: '备好「杂念泊车纸」并启程',
        instruction: '在手边放一张空白便利贴：专注期间若冒出无关灵感或待办，用 3 秒速记其上立刻回归，绝不切换任务。现在，启动 90 分钟专注计时！',
        durationSeconds: 45,
      },
    ],
    pitfalls: [
      '不要企图连续硬撑 3 小时不休息——超过 90 分钟强行透支会导致后半段效率断崖下跌并诱发报复性刷屏。',
      '90 分钟结束后的休息千万不要用来刷短视频，应改用远眺、闭目、拉伸或喝茶让大脑真正整合记忆。',
    ],
    bestFor: ['seeking_flow', 'mind_wandering'],
    tags: ['超昼夜节律', '90分钟心流', '深度工作', '巅峰产出'],
  },
  {
    id: 'single-task-ritual',
    name: '单任务启动仪式',
    subtitle: 'Single-Tasking Ignition · 3 分钟粉碎拖延与启动阻力',
    category: 'flow',
    durationMinutes: 3,
    difficulty: '即时可用',
    rationale:
      '行为神经科学发现，拖延并非懒惰，而是杏仁核把「庞大、模糊或怕做不好」的任务标记为情绪威胁。通过极简的环境仪式、情绪接纳与「2 分钟极小切口」，可在不消耗意志力的前提下平滑触发基底神经节的惯性启动引擎。',
    steps: [
      {
        title: '合拢其余战线',
        instruction: '承认此刻你只需要对「这一件事」负责。将桌面其余无关物品移开，只把唯一要推进的文档、书籍或工具放在视野正中央。',
        durationSeconds: 30,
      },
      {
        title: '放下完美主义魔咒',
        instruction: '对自己大声或默念：「接下来 25 分钟我允许自己先写/做出一个粗糙的 60 分草稿，我只对『全神贯注开始』负责。」',
        durationSeconds: 30,
      },
      {
        title: '定义微不可见的第一个动作',
        instruction: '把任务缩减到毫无心理压力的第一笔（如「只写出第一个小标题」「只读完第一页并画两行线」），让大脑不再触发逃避警报。',
        durationSeconds: 35,
      },
      {
        title: '三息点火，即刻落笔',
        instruction: '端正坐姿做三次清醒深呼吸，第三次呼气结束的瞬间双手立刻触碰键盘或纸笔，零犹豫迈出第一步。',
        durationSeconds: 30,
      },
    ],
    pitfalls: [
      '切忌在启动前花半小时「整理完美歌单、研究效率工具或把桌面擦到反光」——那是伪装成准备的精致拖延。',
      '一旦度过前 3 分钟顺利开动，顺势继续推进 25～45 分钟，不要在势头正好时打断自己。',
    ],
    bestFor: ['seeking_flow', 'overwhelm', 'mind_wandering'],
    tags: ['反拖延', '单线程', '启动仪式', '微切口'],
  },
  {
    id: 'attention-residue-shutdown',
    name: '注意力残留清空术',
    subtitle: 'Attention Residue Shutdown · 彻底闭环工作，把夜晚还给当下',
    category: 'flow',
    durationMinutes: 5,
    difficulty: '日常修行',
    rationale:
      '基于蔡格尼克效应（未完成任务会在大脑后台持续消耗认知内存）与卡尔·纽波特的「收工仪式」。若每天没有清晰的认知边界，未竟的工作就会像后台泄露内存的程序，让你在晚餐、陪伴家人甚至入睡时依旧心神不宁。5 分钟结构化卸载即可彻底释放大脑后台。',
    steps: [
      {
        title: '最后一次全局收件箱扫描',
        instruction: '快速扫视今日待办、邮件与消息，把任何突然想起的未尽事项全部写到统一清单上，绝不凭脑子硬记。',
        durationSeconds: 70,
      },
      {
        title: '为每项未竟之事标注「下一落脚点」',
        instruction: '对今天未做完的项目，用一句话写明「明天从哪一步接着干」并排入明日或本周日历——一旦有明确计划，蔡格尼克警报即刻解除。',
        durationSeconds: 80,
      },
      {
        title: '物理归位与屏幕闭合',
        instruction: '关闭所有工作标签页，合上笔记本电脑或锁屏，把纸笔摆正归位，用明确的视觉变化告诉大脑「工作空间已关闭」。',
        durationSeconds: 40,
      },
      {
        title: '口头收工宣言',
        instruction: '站起身做一次大大的舒展与长呼气，清晰地说出你的专属结束暗号（例如「今日收工，圆满闭环」），正式把工作留在原地。',
        durationSeconds: 30,
      },
      {
        title: '感官切换入生活模式',
        instruction: '用温水洗一把脸或泡一杯无咖啡因花草茶，把注意力完整交还给今晚的微风、饭菜香气与真实生活。',
        durationSeconds: 50,
      },
    ],
    pitfalls: [
      '收工仪式完成后，切忌睡前又「忍不住顺手看一眼工作群」——一次破戒就会立刻重新点亮整个工作焦虑回路。',
      '哪怕当天任务完成度只有 60%，也依然要坦然闭环，接受人类精力的真实边界。',
    ],
    bestFor: ['past_regret', 'future_anxiety', 'overwhelm'],
    tags: ['蔡格尼克效应', '收工仪式', '工作生活边界', '清零后台'],
  },
  {
    id: 'dopamine-reset-walk',
    name: '多巴胺基线重置散步',
    subtitle: 'Low-Stimulation Reset · 退出高刺激麻木，恢复感官鲜活度',
    category: 'flow',
    durationMinutes: 15,
    difficulty: '日常修行',
    rationale:
      '结合安娜·伦布克《多巴胺国度》的神经稳态理论与视觉神经科学的「全景视觉光流效应」。在无耳机、无屏幕的低刺激户外步行中，眼睛接收迎面而来的全景光流（Optic Flow）会直接抑制杏仁核活跃，同时让被碎片信息过载压低的多巴胺基线自然回升，重燃对深度思考与平凡之美的敏锐度。',
    steps: [
      {
        title: '留机室内，空手出门',
        instruction: '把手机留在桌面（或彻底静音放进背包最底层），摘下耳机，拒绝任何播客、音乐与有声书，给大脑一次彻底的「零信息输入」假期。',
        durationSeconds: 45,
      },
      {
        title: '打开全景柔焦视野',
        instruction: '走入户外，不要死盯脚下或单一物体，刻意放松眼肌，将视线延展至左右两侧的余光全景——感受风景自然向两侧流逝的光流效应。',
        durationSeconds: 120,
      },
      {
        title: '忍耐前 5 分钟的轻微无聊',
        instruction: '前几分钟大脑可能会因多巴胺戒断而感到轻微焦躁或想掏手机，带着微笑觉察这阵冲动浪潮，不迎合它，继续轻快步行。',
        durationSeconds: 120,
      },
      {
        title: '允许良性心智漫游与感官复苏',
        instruction: '渐渐地，你会发现风吹过耳廓的声音、树叶间漏下的光斑变得格外立体，困扰许久的难题灵感往往在此刻不请自来。',
        durationSeconds: 120,
      },
      {
        title: '带着清澈基线返程',
        instruction: '返回室内前在门外停留 20 秒，深吸一口室外空气，珍惜这份清冽、饱满且不被算法劫持的大脑清醒态。',
        durationSeconds: 40,
      },
    ],
    pitfalls: [
      '最常见的失败是「戴着耳机听干货播客」——那依然在持续轰炸前额叶工作记忆，无法完成真正的多巴胺重置。',
      '不要带着「我必须在这 15 分钟里想出一个绝妙创意」的KPI去散步，彻底放手反而最容易收获洞见。',
    ],
    bestFor: ['mind_wandering', 'seeking_flow', 'somatic_disconnect', 'overwhelm'],
    tags: ['多巴胺重置', '全景光流', '低刺激留白', '灵感复苏'],
  },
];
