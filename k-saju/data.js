/* =====================================================================
   K-SAJU — data.js
   Bilingual (English / 日本語) content: elements, Day Master archetypes,
   2027 Red Fire Sheep preview, Korean name suggestions, UI strings.
   ===================================================================== */
window.KSajuData = (function () {
  'use strict';

  var elementOrder = ['mok', 'hwa', 'to', 'geum', 'su'];

  var elements = {
    mok: {
      hanja: '木', en: 'Wood', ja: '木', color: '#3F7D5B',
      nameWhyEn: 'Wood (木) is the energy of spring — growth, creativity and the courage to begin. In Korean naming it is drawn from characters with the 木 or 艹 root, and it is fed by green, by trees and by books. A name carrying Wood gives you a first step when you hesitate.',
      nameWhyJa: '木は春の気。成長、創造、そして始める勇気を表します。韓国の命名では木や艹の部首を持つ漢字を用い、緑や樹木、読書がその気を養うとされます。木の名は、踏み出せないときに最初の一歩をくれます。'
    },
    hwa: {
      hanja: '火', en: 'Fire', ja: '火', color: '#B4492F',
      nameWhyEn: 'Fire (火) is the energy of summer — warmth, expression and visibility. Naming masters draw it from the 火, 灬 and 日 roots. A name carrying Fire adds the courage to be seen and warmth to the way you speak.',
      nameWhyJa: '火は夏の気。温かさ、表現力、人前に立つ勇気を表します。火・灬・日などの部首を持つ漢字が用いられ、赤や灯り、日の光がその気を養います。火の名は、見られることへの勇気と言葉の温かさを添えます。'
    },
    to: {
      hanja: '土', en: 'Earth', ja: '土', color: '#9A7B3F',
      nameWhyEn: 'Earth (土) is the center — trust, home and the ground that holds everything. Naming masters draw it from the 土, 山 and 圭 roots. A name carrying Earth steadies you: it turns ideas into foundations.',
      nameWhyJa: '土は中央の気。信頼、家庭、すべてを受け止める大地を表します。土・山・圭などの部首を持つ漢字が用いられます。土の名は人を落ち着かせ、思いつきを確かな土台に変えます。'
    },
    geum: {
      hanja: '金', en: 'Metal', ja: '金', color: '#6E7785',
      nameWhyEn: 'Metal (金) is the energy of autumn — clarity, boundaries and the resolve to finish. Naming masters draw it from the 金 and 玉 roots. A name carrying Metal sharpens decisions and brings endings that last.',
      nameWhyJa: '金は秋の気。明晰さ、境界線、やり遂げる決意を表します。金・玉などの部首を持つ漢字が用いられます。金の名は決断を研ぎ澄まし、最後まで形にする力を与えます。'
    },
    su: {
      hanja: '水', en: 'Water', ja: '水', color: '#2E5E8C',
      nameWhyEn: 'Water (水) is the energy of winter — wisdom, flow and adaptability. Naming masters draw it from the 水, 氵 and 雨 roots. A name carrying Water helps you move with the current instead of breaking against it.',
      nameWhyJa: '水は冬の気。知恵、流れ、柔軟さを表します。水・氵・雨などの部首を持つ漢字が用いられます。水の名は、流れに逆らって砕けるのではなく、流れとともに進む力をくれます。'
    }
  };

  /* Ten Gods (십신) — stem label in each language */
  var tenGods = {
    '비견': { en: 'Peer', ja: '比肩' },
    '겁재': { en: 'Rival', ja: '劫財' },
    '식신': { en: 'Eating God', ja: '食神' },
    '상관': { en: 'Hurting Officer', ja: '傷官' },
    '편재': { en: 'Indirect Wealth', ja: '偏財' },
    '정재': { en: 'Direct Wealth', ja: '正財' },
    '편관': { en: 'Seven Killings', ja: '偏官' },
    '정관': { en: 'Direct Officer', ja: '正官' },
    '편인': { en: 'Indirect Resource', ja: '偏印' },
    '정인': { en: 'Direct Resource', ja: '正印' }
  };

  /* ---------- Day Master archetypes (stem 0..9) ---------- */
  var dayMasters = [
    { /* 0 甲 Yang Wood */
      hanja: '甲',
      en: {
        name: 'Yang Wood', title: 'The Tall Cedar',
        poetic: 'You stand like a cedar on a ridge — growing upward, sheltering others, and finding it hard to bend.',
        desc: 'Yang Wood is the strength of a tree that breaks through stone to reach the sun. You lead by example, value fairness, and would rather stand tall than ask for help.',
        strengths: ['Natural leadership', 'Generosity that shelters others', 'Principled, long-range vision'],
        cautions: ['Too proud to bend', 'Slow to ask for help'],
        kw: 'Your words turn into money',
        preview: [
          'In 2027 the Red Fire Sheep brings the Hurting Officer over Direct Wealth: your ideas, voice and writing convert directly into income — speaking, teaching, content and negotiation open doors.',
          'It is a year for brilliant expression, not confrontation. Speaking back to a superior or partner can cost you the very gain you just earned.',
          'Money comes through steady, contracted sources rather than sudden windfalls — build the stream you already have before chasing a new one.'
        ]
      },
      ja: {
        name: '陽の木', title: '天を目指す杉',
        poetic: '尾根に立つ杉のように、上へ伸び、人を陰で包み、なかなか折れようとしません。',
        desc: '陽の木は、石を割ってでも太陽へ届こうとする樹の力。自ら手本を示し、公平を重んじ、助けを求めるより高く立とうとします。',
        strengths: ['生まれ持った統率力', '人を包み込む寛大さ', '筋を通す長期の視野'],
        cautions: ['折れることを知らない誇り', '助けを求めるのが遅い'],
        kw: '言葉がお金に変わる年',
        preview: [
          '2027丁未年は「傷官」が「正財」の上に立つ年。言葉・アイデア・文章がそのまま収入に変わり、講演、指導、発信、交渉が扉を開きます。',
          '表現が冴えわたる年ですが、目上の人やパートナーに正面から反論すると、せっかく手にした実りを失います。',
          'お金は一攫千金ではなく、契約や継続収入の形で入ります。新しい話より、すでにある収入の流れを太くしましょう。'
        ]
      }
    },
    { /* 1 乙 Yin Wood */
      hanja: '乙',
      en: {
        name: 'Yin Wood', title: 'The Willow Vine',
        poetic: 'Graceful and flexible, you wrap around obstacles and keep growing where the wind leaves others bare.',
        desc: 'Yin Wood is the vine, the flower, the grass — soft outside, tenacious inside. You read a room in seconds and make the world greener by noticing what others miss.',
        strengths: ['Adaptable and diplomatic', 'Aesthetic, creative sense', 'Quiet persistence'],
        cautions: ['Overthinking your place', 'Bending too far for others'],
        kw: 'What you make becomes money',
        preview: [
          '2027 places the Eating God over Indirect Wealth: whatever you make with your hands, voice or craft turns directly into income — content, classes, writing, products.',
          'The year rewards rhythm and output. Publish, teach or create every week, and a first result appears in the first half of the year.',
          'Indirect Wealth is generous but leaky — sales rise and so does spending, so move 30% of what comes in somewhere you will not touch.'
        ]
      },
      ja: {
        name: '陰の木', title: 'しなやかな蔦と花',
        poetic: 'しなやかに障害を巻き越え、風が他の木々を裸にしても、なお伸び続けます。',
        desc: '陰の木は蔦、花、草。外はやわらかく、内は粘り強い。場の空気を一瞬で読み、人が見落とすものに気づいて世界に緑を増やします。',
        strengths: ['適応力と人当たりの良さ', '美意識と創造力', '静かな粘り強さ'],
        cautions: ['自分の立場を考えすぎる', '人のために曲がりすぎる'],
        kw: 'つくったものがお金になる年',
        preview: [
          '2027年は「食神」が「偏財」の上に立つ年。手でつくり、声で届け、技で生み出したものが、そのまま収入につながります。コンテンツ、教室、記事、商品。',
          'この年はリズムと発信量に報いる年。毎週なにかを世に出せば、上半期に最初の成果が現れます。',
          '偏財は気前よく入るぶん、こぼれやすい気。売上が伸びるほど支出も増えるので、入ったお金の30%は手をつけない口座へ先に移しましょう。'
        ]
      }
    },
    { /* 2 丙 Yang Fire */
      hanja: '丙',
      en: {
        name: 'Yang Fire', title: 'The Sun',
        poetic: 'You are the sun — bright, open-handed, impossible to ignore; and even the sun must set to rise again.',
        desc: 'Yang Fire radiates. You bring warmth and visibility to any room, speak with conviction, and hate being hidden. Your gift is to inspire; your lesson is to let others shine too.',
        strengths: ['Magnetic presence', 'Generous heart', 'Courage to begin'],
        cautions: ['Emotions written plainly on your face', 'Burnout from giving too much'],
        kw: 'Shining means competition',
        preview: [
          '2027 brings the Rival over the Hurting Officer: when you step into the spotlight, competitors follow — attention rises, and so does spending.',
          'Your words and stage presence win the year, but jealousy and gossip travel beside applause. Never make a decision while your temper is hot.',
          'Guard your wallet from guarantees, co-investments and lending — and never buy something just to show it.'
        ]
      },
      ja: {
        name: '陽の火', title: '太陽',
        poetic: 'あなたは太陽。明るく惜しみなく、誰にも隠せない。けれど太陽も沈んで、また昇ります。',
        desc: '陽の火は放射する力。どんな場にも温もりと注目を集め、信念をもって語り、隠されることを嫌います。人を奮い立たせる才能の持ち主。その学びは、人にも光を譲ることです。',
        strengths: ['圧倒的な存在感', '惜しみない心', '始める勇気'],
        cautions: ['感情がすぐ顔に出る', '与えすぎによる燃え尽き'],
        kw: '輝くほど競争が生まれる年',
        preview: [
          '2027年は「劫財」が「傷官」の上に立つ年。前に出れば注目を集めるぶん、ライバルもついてきます。注目が上がるほど出費も増える年です。',
          '言葉と舞台映えで一年を勝ち取れますが、拍手のそばには嫉妬と噂も寄り添います。怒っているときに決断してはいけません。',
          '保証、共同出資、貸し借りから財布を守り、見せびらかすためだけの買い物を避けましょう。'
        ]
      }
    },
    { /* 3 丁 Yin Fire */
      hanja: '丁',
      en: {
        name: 'Yin Fire', title: 'The Candle Flame',
        poetic: 'A steady candle — warm, focused, holding one room’s attention long after the fireworks fade.',
        desc: 'Yin Fire is the flame of a lamp: intimate, devoted, guided by intuition. You notice subtleties, remember details about people, and keep burning long after louder flames go out.',
        strengths: ['Deep intuition', 'Warmth that puts people at ease', 'Focused mastery of what you love'],
        cautions: ['Carrying others’ burdens alone', 'Quietly keeping score'],
        kw: 'Win under your own name',
        preview: [
          '2027 doubles your own energy with the Peer over the Eating God: a year to put your own name on the work — solo, independent, a personal brand.',
          'What you publish and make now becomes your reputation. The year rewards owning your lane instead of sharing credit or accounts.',
          'With Peer energy, money flows sideways — avoid joint accounts and partnerships, and write down your share before you begin.'
        ]
      },
      ja: {
        name: '陰の火', title: '蝋燭の灯',
        poetic: '花火が消えたあとも、一室の注目を静かに集め続ける、温かく集中した灯。',
        desc: '陰の火は灯の炎。親密で、一途で、直感に導かれます。小さな機微に気づき、人の細かなことを覚えていて、大きな炎が消えたあとも燃え続けます。',
        strengths: ['深い直感', '人を安心させる温かさ', '好きなことへの集中と熟達'],
        cautions: ['人の荷をひとりで背負う', '黙って点数をつける'],
        kw: '自分の名前で勝つ年',
        preview: [
          '2027年は「比肩」が「食神」の上に立ち、自分の気が二重になる年。個人の名前を掲げて、ひとりで進む仕事が実を結びます。',
          'いま世に出すもの、つくるものがそのまま評判になります。功績や口座を分け合うより、自分の持ち場をしっかり持つほうが報われます。',
          '比肩の気がある年はお金が横へ流れやすいもの。共同口座や共同事業は避け、取り分は始める前に書面に残しましょう。'
        ]
      }
    },
    { /* 4 戊 Yang Earth */
      hanja: '戊',
      en: {
        name: 'Yang Earth', title: 'The Mountain',
        poetic: 'You are the mountain — slow to change, impossible to move, and a shelter for everyone below your ridge.',
        desc: 'Yang Earth is the massif: dependable, steady, deeply protective. People rest on you, build on you and come back to you. You measure life in years, not moods.',
        strengths: ['Reliability others build on', 'Patience and endurance', 'Deep sense of responsibility'],
        cautions: ['Stubbornness disguised as loyalty', 'Carrying too much for too long'],
        kw: 'Credentials come; guarantees go',
        preview: [
          '2027 places Direct Resource over the Rival: documents, qualifications, study and the support of a mentor or senior are strongly favored.',
          'A year to sit an exam, earn a license, formalize a contract or strengthen your credentials — the first half is especially favorable for study.',
          'The Rival quietly drains the wallet behind the scenes. Refuse guarantees, family loans and unspoken partnerships without a second thought — you will not regret it.'
        ]
      },
      ja: {
        name: '陽の土', title: '山',
        poetic: 'あなたは山。ゆっくりとしか変わらず、押しても動かず、尾根の下のすべてを抱く避難所です。',
        desc: '陽の土は大山。頼れる存在で、揺るがず、誰をも守ります。人はあなたに休み、あなたの上に築き、また戻ってきます。人生を気分ではなく年単位で測る人です。',
        strengths: ['人が頼って築ける安定感', '忍耐と持久力', '深い責任感'],
        cautions: ['忠誠心に見える頑固さ', '長く背負いすぎる'],
        kw: '資格は来て、保証は去る年',
        preview: [
          '2027年は「正印」が「劫財」の上に立つ年。書類、資格、学び、そして目上の人や恩師の後押しが強く働きます。',
          '試験に挑み、免許を取り、契約を正式に交わし、信頼を固めるのに良い年。特に上半期は学びに追い風が吹きます。',
          '劫財は陰で財布からお金を持ち去る気。保証、家族への貸付、あいまいな共同事業は迷わず断ってよい年です。後悔しません。'
        ]
      }
    },
    { /* 5 己 Yin Earth */
      hanja: '己',
      en: {
        name: 'Yin Earth', title: 'The Garden Soil',
        poetic: 'You are garden soil — quiet, fertile, and the reason things grow, though you rarely take the credit.',
        desc: 'Yin Earth is the cultivated field: subtle, nurturing, endlessly adaptable. You absorb what others need, plan in silence, and turn ideas into something that actually grows.',
        strengths: ['Quiet, practical wisdom', 'Nurturing and diplomatic', 'Attention to detail'],
        cautions: ['Too much thinking, too little telling', 'Shutting the door when hurt'],
        kw: 'Think deeply, decide once',
        preview: [
          '2027 brings Indirect Resource over Peer: a year of rich inner life, planning, study and independent decision-making.',
          'Ideas and research come easily and you prefer to do things your own way — but you must turn them into action, or the year passes in thought.',
          'With Peer beside it, money leaks sideways: skip co-ownership and partnerships, and trust your own arithmetic over other people’s tips.'
        ]
      },
      ja: {
        name: '陰の土', title: '庭の土',
        poetic: 'あなたは庭の土。静かで肥え、物事が育つ理由そのもの。けれどその功績を名乗ることはめったにありません。',
        desc: '陰の土は耕された畑。さりげなく、育てる力に長け、どこまでも適応します。人が何を必要としているかを吸収し、黙って計画し、アイデアを実際に育つものへ変えます。',
        strengths: ['静かで実用的な知恵', '思いやりと調整力', '細部への注意力'],
        cautions: ['考えすぎて言葉に出さない', '傷つくと扉を閉ざす'],
        kw: '深く考え、一度で決める年',
        preview: [
          '2027年は「偏印」が「比肩」の上に立つ年。内面が豊かになり、企画、研究、学び、そして自分の意志で決めることがテーマになります。',
          'アイデアや調べものは自然に進み、自分のやり方を好みますが、実行に移さなければ一年が思考だけで過ぎてしまいます。',
          '比肩が並ぶ年はお金が横へ漏れやすいもの。共同名義や共同事業は避け、人の情報より自分の計算を信じましょう。'
        ]
      }
    },
    { /* 6 庚 Yang Metal */
      hanja: '庚',
      en: {
        name: 'Yang Metal', title: 'The Forged Blade',
        poetic: 'You are forged steel — decisive, direct, built to cut through what others leave tangled.',
        desc: 'Yang Metal is the blade: sharp, principled and loyal to what is right. You decide quickly, speak plainly and carry a strong inner code. Your edge is a gift once it is aimed at the right problem.',
        strengths: ['Decisiveness', 'Inner code and loyalty', 'Finishing what others abandon'],
        cautions: ['Cutting with words', 'Impatience with hesitation'],
        kw: 'The year of official favor',
        preview: [
          '2027 brings Direct Officer over Direct Resource — the classic pairing of official favor: promotion, exams, licenses, contracts and public recognition are strongly supported.',
          'This is the most auspicious Day Master of 2027 for organizational life. Step forward for promotion, examinations, certifications and official proceedings.',
          'Do not bend the rules to get ahead, and do not chase speculation — your largest gains come through status and legitimate advancement.'
        ]
      },
      ja: {
        name: '陽の金', title: '鍛えた鋼の刃',
        poetic: 'あなたは鍛えられた鋼。決断が速く、まっすぐで、人が絡ませたものを断ち切るために生まれました。',
        desc: '陽の金は刃。鋭く、筋を通し、正しいことに忠実です。決めるのが早く、はっきり語り、内に強い規範を持ちます。その切れ味は、正しい的へ向けたときに才能になります。',
        strengths: ['決断力', '内なる規範と忠誠', '人が途中で捨てることをやり遂げる力'],
        cautions: ['言葉の刃で人を切る', 'ためらいへの苛立ち'],
        kw: '官の運がつく年',
        preview: [
          '2027年は「正官」が「正印」の上に立つ年。官印相生の典型的な吉運で、昇進、試験、免許、契約、公的な評価が強く後押しされます。',
          '組織の中で最も運が良い日干がこの陽の金。昇進、試験、資格取得、正式な手続きに正面から挑みましょう。',
          '近道のために規則を曲げず、投機にも走らないこと。最大の実りは地位と正当な前進から生まれます。'
        ]
      }
    },
    { /* 7 辛 Yin Metal */
      hanja: '辛',
      en: {
        name: 'Yin Metal', title: 'The Polished Jewel',
        poetic: 'You are the polished jewel — refined, exacting, and made more beautiful by pressure.',
        desc: 'Yin Metal is the jewel and the scalpel: sensitive to the slightest flaw, elegant in taste, precise in speech. You notice what everyone else overlooks and refuse to settle for almost right.',
        strengths: ['Refinement and taste', 'Precision and discernment', 'Grace under pressure'],
        cautions: ['Self-criticism that wears you down', 'Perfectionism that delays decisions'],
        kw: 'Pressure becomes authority',
        preview: [
          '2027 brings Seven Killings over Indirect Resource: pressure, exams, audits and evaluations cluster — and those who walk through them emerge holding real authority.',
          'Do not expect comfort this year; expect a test. Passing it changes your seat at the table.',
          'Invest in credentials, licenses and contracts — the paper you earn now stays with you — and protect your sleep and health first.'
        ]
      },
      ja: {
        name: '陰の金', title: '磨かれた宝石',
        poetic: 'あなたは磨かれた宝石。洗練され、妥協を知らず、圧力を受けるほど美しくなります。',
        desc: '陰の金は宝石でありメス。わずかな傷にも敏感で、趣味は上品、言葉は正確です。誰もが見落とすものに気づき、「だいたい良い」では満足しません。',
        strengths: ['洗練とセンス', '精密さと見る目', '重圧の下での落ち着き'],
        cautions: ['自分を責めて消耗する', '完璧主義が決断を遅らせる'],
        kw: '重圧が権限に変わる年',
        preview: [
          '2027年は「偏官」が「偏印」の上に立つ年。試験、監査、評価といった重圧が重なりますが、それをくぐり抜けた人だけが本当の権限を手にします。',
          '楽な一年は期待しないこと。試練が来る年です。それを通過すれば、あなたの席は変わります。',
          '資格、免許、契約に投資を。いま得る書類はあなたに残ります。そして何より睡眠と健康を守りましょう。'
        ]
      }
    },
    { /* 8 壬 Yang Water */
      hanja: '壬',
      en: {
        name: 'Yang Water', title: 'The Ocean',
        poetic: 'You are the open ocean — deep, curious, wide enough to hold a hundred currents at once.',
        desc: 'Yang Water is the sea and the great river: intelligent, mobile, impossible to confine. You read systems quickly, see the big picture, and flow around barriers others break against.',
        strengths: ['Strategic intelligence', 'Adaptability and reach', 'Charisma that draws people in'],
        cautions: ['Restless, always eyeing the next horizon', 'Emotions that rise like tides'],
        kw: 'Money calls your position',
        preview: [
          '2027 brings Direct Wealth over Direct Officer: steady income and official position arrive together in a clean cycle where wealth feeds status.',
          'A rare year for formalizing what matters — marriage, contracts, promotion, applications — and for putting savings, loans and entitlements in order.',
          'Opportunities gather around July–August and are confirmed late in the year. Stay transparent in money and keep the rules on your side.'
        ]
      },
      ja: {
        name: '陽の水', title: '大海',
        poetic: 'あなたは開かれた海。深く、好奇心に満ち、百の流れを同時に抱えられる広さを持ちます。',
        desc: '陽の水は海と大河。聡明で、よく動き、閉じ込められることを嫌います。仕組みを素早く読み、全体を見渡し、人がぶつかって砕ける障壁を流れるように越えていきます。',
        strengths: ['戦略的な知性', '適応力と広い視野', '人を引き寄せる魅力'],
        cautions: ['落ち着かず次の地平ばかり見る', '潮のように満ちる感情'],
        kw: 'お金が立場を呼ぶ年',
        preview: [
          '2027年は「正財」が「正官」の上に立つ年。安定した収入と公的な立場が、財が官を生むきれいな流れで一緒にやってきます。',
          '結婚、契約、昇進、申請など、大切なことを正式にするのに貴重な年。貯蓄やローンの整理にも向きます。',
          '好機は7〜8月ごろに集まり、年末にかけて確定します。お金は透明に、規則は味方につけましょう。'
        ]
      }
    },
    { /* 9 癸 Yin Water */
      hanja: '癸',
      en: {
        name: 'Yin Water', title: 'The Rain & Dew',
        poetic: 'You are morning rain — gentle, everywhere at once, and the quiet reason things begin to bloom.',
        desc: 'Yin Water is the rain, the mist and the dew: intuitive, imaginative, attuned to what is unspoken. You feel the weather of a room before anyone speaks and bring life to dry ground.',
        strengths: ['Empathy and intuition', 'Imagination and original thought', 'Quiet resilience'],
        cautions: ['Worrying in circles', 'Absorbing other people’s stress'],
        kw: 'Money comes, pressure follows',
        preview: [
          '2027 brings Indirect Wealth over Seven Killings: the money that arrives this year comes tied to responsibility and pressure.',
          'Defense beats expansion in 2027 — cut fixed costs first, and grow only with money you can afford to lose.',
          'Ambition is supported, but the year asks you to protect what you have rather than gamble it. Large expenses tend to land in spring and autumn, so set them aside in advance.'
        ]
      },
      ja: {
        name: '陰の水', title: '雨と露',
        poetic: 'あなたは朝の雨。やさしく、どこにでもあり、物事が芽吹き始める静かな理由です。',
        desc: '陰の水は雨、霧、露。直感的で想像力豊かで、語られないものに敏感です。誰かが口を開く前に場の天気を感じ取り、乾いた大地に命を吹き込みます。',
        strengths: ['共感と直感', '想像力と独創的な思考', '静かな回復力'],
        cautions: ['堂々巡りの心配', '人のストレスを吸い込む'],
        kw: 'お金が来て、重圧がついてくる年',
        preview: [
          '2027年は「偏財」が「偏官」の上に立つ年。入ってくるお金には、責任と重圧がついてまわります。',
          '2027年は拡大より守り。まず固定費を削り、増やすのは失っても構わないお金だけで行いましょう。',
          '志は後押しされますが、この年は賭けるより持っているものを守るよう求められます。大きな出費は春と秋に偏るので、前もって取り分けておきましょう。'
        ]
      }
    }
  ];

  /* ---------- 2027 未 relation with the Day branch ---------- */
  var relations = {
    yukhap: {
      en: 'Your Day branch forms a Six Harmony with 未 — relationships and contracts lock together. A good year to make things official.',
      ja: '日支が2027年の未と六合。人と契約が結びつく年です。関係を正式にするのに良い一年になります。'
    },
    samhap: {
      en: 'Your Day branch joins 未 in a Three Harmony — things grow through people. Say yes to introductions and gatherings.',
      ja: '日支が未と三合。人を介して物事が大きくなります。紹介や集まりを避けないことです。'
    },
    chung: {
      en: 'Your Day branch clashes with 未 — home base may shift: moving, changing jobs, parting. Do not force the change; check dates carefully.',
      ja: '日支が未と沖。引っ越し、転職、別れなど生活の基盤が揺れやすい年です。変化を無理に止めず、日取りを丁寧に確認しましょう。'
    },
    hyung: {
      en: 'Your Day branch forms a Punishment with 未 — documents, family and health need care. Read contract clauses twice.',
      ja: '日支が未と刑。書類、家族、健康に気を配る年です。契約書の細かな条項は二度読みましょう。'
    },
    hae: {
      en: 'Your Day branch forms a Harm with 未 — misunderstandings or gossip from those close to you. Do not send messages when emotional.',
      ja: '日支が未と害。近い人との誤解や陰口に気をつけて。感情的になったときはメッセージを送らないことです。'
    },
    same: {
      en: 'Your Day branch is the same character as 未 — stubbornness and fatigue overlap. Do not carry everything alone.',
      ja: '日支が未と同じ文字。頑固さと疲れが重なります。すべてをひとりで背負わないでください。'
    }
  };

  /* ---------- Korean names by element and style ---------- */
  var names = {
    mok: {
      neutral: [
        { ko: '유림', hanja: '柳林', rom: 'Yu-rim', en: 'Willow grove — 柳 (willow) and 林 (forest) both belong to Wood: flexible yet deeply rooted.', ja: '柳と林、どちらも木の気を持つ「柳の森」。しなやかで、深く根を張る名です。' },
        { ko: '한솔', hanja: '松', rom: 'Han-sol', en: 'A pure Korean name meaning “one great pine”. The pine (松) stays green through winter.', ja: '「一本の大きな松」を意味する純韓国語の名。松は冬も緑を保つ木です。' },
        { ko: '린', hanja: '林', rom: 'Rin', en: 'Forest — a short, modern name built on 林. Simple, green, quietly confident.', ja: '「森」を意味する林の一字名。短く現代的で、緑のように静かで自信に満ちた名です。' }
      ],
      feminine: [
        { ko: '예솔', hanja: '藝松', rom: 'Ye-sol', en: 'Art (藝) and pine (松) — a creative spirit that grows slowly and stays true.', ja: '芸（藝）と松。ゆっくり伸びて揺るがない、創造の才を表す名です。' },
        { ko: '예린', hanja: '藝琳', rom: 'Ye-rin', en: 'Art (藝) and jade-like forest (琳) — grace that blooms like spring leaves.', ja: '芸（藝）と琳。春の若葉のように咲く優雅さを表します。' },
        { ko: '초원', hanja: '草原', rom: 'Cho-won', en: 'A meadow — wide green grass (艹). Gentle, open, full of spring light.', ja: '草原。広い緑（艹）のように穏やかで開かれた、春の光のような名です。' }
      ],
      masculine: [
        { ko: '태림', hanja: '泰林', rom: 'Tae-rim', en: 'A great forest — steady growth that shelters others.', ja: '大きな森。泰然と伸び、人を包む木の名です。' },
        { ko: '승림', hanja: '承林', rom: 'Seung-rim', en: 'One who carries the forest onward — strength that keeps growing upward.', ja: '森を受け継ぐ者。上へと伸び続ける力を表します。' },
        { ko: '서림', hanja: '瑞林', rom: 'Seo-rim', en: 'Auspicious forest — 瑞 (auspicious) and 林 (forest), both carrying Wood: a blessed grove that grows steadily.', ja: '瑞と林（めでたい森）。どちらも木の気を持つ、祝福に包まれてすくすくと伸びる名です。' }
      ]
    },
    hwa: {
      neutral: [
        { ko: '연우', hanja: '然祐', rom: 'Yeon-woo', en: '然 carries the fire radical 灬 — the warmth of a bright flame; 祐 adds quiet blessings.', ja: '然には火の部首「灬」があり、明るい炎の温もりを表します。祐は静かな恵みを添えます。' },
        { ko: '지환', hanja: '智煥', rom: 'Ji-hwan', en: 'Wisdom (智) and brilliance (煥) — a light that comes from understanding.', ja: '知（智）と輝き（煥）。理解から生まれる光を表す名です。' },
        { ko: '도연', hanja: '道然', rom: 'Do-yeon', en: 'The way of the flame (道然) — warm, natural and self-lit.', ja: '道と然。自然に灯る温かな炎のような名です。' }
      ],
      feminine: [
        { ko: '소연', hanja: '昭然', rom: 'So-yeon', en: 'Clear and bright (昭然) — the quiet radiance of early sunlight.', ja: '昭然。朝日の静かな輝きを表します。' },
        { ko: '나연', hanja: '娜然', rom: 'Na-yeon', en: 'Graceful (娜) and warm (然) — a soft flame that draws people near.', ja: '娜と然。そばに人を引き寄せる、やわらかな炎の名です。' },
        { ko: '다희', hanja: '多熙', rom: 'Da-hui', en: 'Abundant brightness (熙) — cheerful, sunny and generous with warmth.', ja: '明るさに満ちた熙。太陽のように明るく、温かさを分け与える名です。' }
      ],
      masculine: [
        { ko: '찬영', hanja: '燦榮', rom: 'Chan-yeong', en: 'Shining brightly (燦) and flourishing (榮) — a flame that also grows.', ja: '燦と榮。輝きながら豊かに伸びる炎の名です。' },
        { ko: '준희', hanja: '俊熙', rom: 'Jun-hui', en: 'Brilliant (俊) and bright (熙) — a sharp mind and a warm heart.', ja: '俊と熙。鋭い知性と温かな心を併せ持つ名です。' },
        { ko: '시환', hanja: '時煥', rom: 'Si-hwan', en: 'A fire that lights the hour (時煥) — a presence that warms any room.', ja: '時と煥。その場を照らし温める存在を表します。' }
      ]
    },
    to: {
      neutral: [
        { ko: '지안', hanja: '地安', rom: 'Ji-an', en: 'The peace of the earth (地安) — grounded, calm and hard to shake.', ja: '地と安。大地の安らぎのように落ち着き、揺るぎにくい名です。' },
        { ko: '바우', hanja: '巖', rom: 'Bau', en: 'A pure Korean name meaning “rock” — Earth in its most solid form.', ja: '「岩」を意味する純韓国語の名。土の中で最も固い形を表します。' },
        { ko: '산이', hanja: '山', rom: 'San-i', en: 'Mountain child — a pure Korean name; 山 is the strongest Earth.', ja: '「山の子」を意味する純韓国語の名。山は土の気の最も強い形です。' }
      ],
      feminine: [
        { ko: '다은', hanja: '多垠', rom: 'Da-eun', en: 'Vast land (垠) — a horizon of earth, unshaken and generous.', ja: '垠（広い大地）。揺るがず寛大な地平線のような名です。' },
        { ko: '가은', hanja: '佳垠', rom: 'Ga-eun', en: 'Beautiful field (佳垠) — gentle, fertile ground.', ja: '佳と垠。穏やかで肥えた大地の名です。' },
        { ko: '은서', hanja: '垠瑞', rom: 'Eun-seo', en: 'Auspicious earth (垠瑞) — good fortune standing on solid ground.', ja: '垠と瑞。固い大地に立つ幸運を表します。' }
      ],
      masculine: [
        { ko: '준혁', hanja: '埈赫', rom: 'Jun-hyuk', en: 'High land (埈) and bright renown (赫) — ambition on a solid base.', ja: '埈と赫。確かな土台の上の高い志を表します。' },
        { ko: '규민', hanja: '圭民', rom: 'Gyu-min', en: '圭 is the jade tablet of a nobleman — a trustworthy person (民).', ja: '圭は貴人の持つ玉の板。信頼できる人（民）を表します。' },
        { ko: '성준', hanja: '城俊', rom: 'Seong-jun', en: 'A fortress of talent (城俊) — dependable strength.', ja: '城と俊。頼れる強さを表す名です。' }
      ]
    },
    geum: {
      neutral: [
        { ko: '시현', hanja: '時鉉', rom: 'Si-hyeon', en: '鉉 is the bronze handle of a ritual vessel — quiet importance in the smallest parts.', ja: '鉉は祭器の青銅の取っ手。小さな部分に宿る、静かな重みを表します。' },
        { ko: '은성', hanja: '銀成', rom: 'Eun-seong', en: 'Silver (銀) that completes (成) — integrity polished over time.', ja: '銀と成。時をかけて磨かれる誠実さを表します。' },
        { ko: '진우', hanja: '鎭祐', rom: 'Jin-woo', en: 'Steady and calming (鎭) — the centered presence of forged metal.', ja: '鎭と祐。鍛えられた金属のような、落ち着いた存在感を表します。' }
      ],
      feminine: [
        { ko: '은채', hanja: '銀彩', rom: 'Eun-chae', en: 'Silver (銀) and color (彩) — clear, bright and refined.', ja: '銀と彩。澄んで明るく洗練された名です。' },
        { ko: '서진', hanja: '瑞鎭', rom: 'Seo-jin', en: 'Auspicious and firm (瑞鎭) — soft outside, steel inside.', ja: '瑞と鎭。外はやわらかく、内に鋼を持つ名です。' },
        { ko: '다현', hanja: '多鉉', rom: 'Da-hyeon', en: 'Much of the quiet strength of 鉉 — modest power that holds things together.', ja: '鉉の静かな力を多く備える名。控えめに場を支えます。' }
      ],
      masculine: [
        { ko: '민석', hanja: '珉錫', rom: 'Min-seok', en: 'A gem (珉) and bronze (錫) — bright and resilient.', ja: '珉と錫。輝きと粘り強さを併せ持つ名です。' },
        { ko: '현우', hanja: '鉉祐', rom: 'Hyeon-woo', en: 'The handle of a sacred vessel (鉉) — a person whose work carries weight.', ja: '神聖な器の取っ手（鉉）。仕事に重みのある人を表します。' },
        { ko: '진호', hanja: '鎭浩', rom: 'Jin-ho', en: 'Calm (鎭) as deep water (浩) — the steadiness forged by steel.', ja: '鎭と浩。鋼で鍛えられた静けさを表す名です。' }
      ]
    },
    su: {
      neutral: [
        { ko: '윤슬', hanja: '水', rom: 'Yun-seul', en: 'The shimmer of sunlight on water — a pure Korean name for light dancing on the river.', ja: '水面に揺れる陽の光を意味する純韓国語の名。川に踊る光そのものです。' },
        { ko: '해원', hanja: '海元', rom: 'Hae-won', en: 'The source of the sea (海元) — deep beginnings.', ja: '海と元。海の源のような、深い始まりを表します。' },
        { ko: '하진', hanja: '河鎭', rom: 'Ha-jin', en: 'A calm river (河) — gentle, yet strong enough to cut stone.', ja: '河。穏やかでありながら石をも穿つ川の名です。' }
      ],
      feminine: [
        { ko: '하윤', hanja: '河潤', rom: 'Ha-yoon', en: 'River (河) and nourishing rain (潤) — double Water; life flows with ease.', ja: '河と潤。水の気が重なる、流れの豊かな名です。' },
        { ko: '수아', hanja: '洙雅', rom: 'Su-a', en: '洙 is the historic river of learning — grace (雅) carried by water.', ja: '洙は学びの川の名。水が運ぶ優雅さ（雅）を表します。' },
        { ko: '청하', hanja: '清河', rom: 'Cheong-ha', en: 'Clear river (清河) — pure and unhurried.', ja: '清河。澄んで、急がない流れの名です。' }
      ],
      masculine: [
        { ko: '준호', hanja: '俊浩', rom: 'Jun-ho', en: 'Brilliant (俊) and vast (浩) — like a great lake.', ja: '俊と浩。大きな湖のような広さを持つ名です。' },
        { ko: '해준', hanja: '海俊', rom: 'Hae-jun', en: 'The sea (海) and excellence (俊) — a mind as wide as the ocean.', ja: '海と俊。海のように広い心を持つ名です。' },
        { ko: '윤호', hanja: '潤浩', rom: 'Yun-ho', en: 'Rain (潤) and vast water (浩) — a steady, nourishing strength.', ja: '潤と浩。潤し、育む確かな力を表します。' }
      ]
    }
  };

  /* ---------- static UI strings ---------- */
  var i18n = {
    en: {
      htmlLang: 'en',
      docTitle: 'K-SAJU — Free Korean Four Pillars Reading · 2027 Red Fire Sheep',
      metaDesc: 'Free Korean Four Pillars (Saju) reading — your birth chart, Five Elements balance, Day Master and 2027 Red Fire Sheep forecast, plus your authentic Korean name. No sign-up, nothing stored.',
      skip: 'Skip to content',
      brandSub: 'Korean Four Pillars · 2027 Fire Sheep',
      pillarsEyebrow: 'Saju Palja · Eight Characters',
      modalTitle: 'Opening soon',
      modalText: 'Opening soon — follow for launch updates!',
      modalSub: 'One-time payment · No subscription · Instant PDF delivery',
      modalClose: 'Close',
      navReading: 'Reading', navNames: 'Korean Name', navReports: 'Reports', navFaq: 'FAQ',
      kicker: '2027 丁未 · Year of the Red Fire Sheep',
      h1: 'Four Pillars, written in <em>your</em> birth.',
      heroSub: 'Enter your birth date and read the classical Korean map of your character — the Four Pillars, your Five Elements, the year ahead, and the Korean name that completes your chart.',
      trust1: 'No sign-up', trust2: 'Calculated in your browser', trust3: 'Free reading',
      duoLabel: 'Guided by two masters',
      wolhaName: 'Master Wolha', wolhaRole: 'Wealth · Career · Destiny',
      wolhaQuote: '“Don’t listen to guesses. Read it in your own four characters.”',
      seoyeonName: 'Master Seoyeon', seoyeonRole: 'Love · Compatibility · Timing',
      seoyeonQuote: '“Good people and good days are chosen at the right moment.”',
      formTitle: 'Your birth date', formSub: 'All we need is the day you were born. The hour is optional.',
      lblYear: 'Year', lblMonth: 'Month', lblDay: 'Day', lblCal: 'Calendar',
      calSolar: 'Solar', calLunar: 'Lunar', lblLeap: 'Leap month', leapHint: 'Tick only if you were born in a leap lunar month.',
      lblHour: 'Hour of birth', lblHourHint: 'Optional — adds the Hour pillar for a fuller chart.',
      btnCalc: 'Reveal my Four Pillars', formFoot: 'Free forever · No email · Nothing stored',
      errPickDate: 'Please choose your year, month and day.',
      errInvalidDate: 'That date does not exist. Please check your birth date.',
      errRange: 'Please enter a birth year between 1900 and 2100.',
      errLunarRange: 'Lunar conversion is supported for 1900–2050. Please enter the Solar date instead.',
      errLunarDay: 'A lunar day falls between 1 and 30.',
      noteNoLeap: 'There was no leap month {m} in {y}; read as a regular month.',
      noteClamped: 'Lunar {y}-{m} ends on day {maxD}; read with day {maxD}.',
      resEyebrow: 'Your reading', resTitle: 'Your Four Pillars',
      resSolar: 'Solar', resLunar: 'Lunar', resHourUnknown: 'Hour unknown', resHourLabel: 'Hour of birth',
      newReading: 'Read another birth date',
      pillarsTitle: 'Four Pillars', pillarsSub: 'The eight characters of your birth moment — four Heavenly Stems over four Earthly Branches.',
      colYear: 'Year', colMonth: 'Month', colDay: 'Day', colHour: 'Hour',
      rowPillar: 'Pillar', rowStem: 'Heavenly Stem', rowBranch: 'Earthly Branch', rowTenGod: 'Ten God',
      dayMasterTag: 'Day Master', hourBlank: '—', hourBlankNote: 'Hour not given — the Hour pillar is left blank (three-pillar reading).',
      dmEyebrow: 'Day Master · Daily Self', dmTitle: 'Who you are at the core',
      lblStrengths: 'Strengths', lblCautions: 'Watch for',
      elEyebrow: 'Five Elements', elTitle: 'Five Elements Balance',
      elSub: 'Wood · Fire · Earth · Metal · Water across the characters of your chart.',
      elAllPresent: 'All five elements are present — a naturally balanced chart.',
      elMissingOne: 'Missing from your chart: {el}.',
      elMissingMany: 'Missing from your chart: {list}.',
      elStrongest: 'Strongest', elWeakest: 'Weakest', elOfTotal: '{n} of {t}',
      y2027Eyebrow: '2027 丁未 · Red Fire Sheep', y2027Title: 'Your 2027 preview',
      y2027Sub: 'The year’s stem and branch — Fire over Earth — meet your Day Master {hanja}.',
      y2027Keyword: '2027 theme', y2027Rel: 'With your Day branch',
      y2027Loop: 'This is the free preview. The full 2027 report maps month-by-month timing, wealth doors and cautions for your exact chart.',
      y2027LoopCta: 'See the full report →',
      nameEyebrow: 'Your Korean name', nameTitle: 'Find your authentic Korean name',
      nameSubLacking: 'Korean naming has balanced the Five Elements for centuries: a name lends its bearer the element the chart lacks. Your chart is missing {el} — these real Korean names carry it.',
      nameSubWeakest: 'Your chart already holds all five elements. Rather than adding a missing one, these names strengthen your weakest element — {el}.',
      lblStyle: 'Name style', styleNeutral: 'Neutral', styleFeminine: 'Feminine', styleMasculine: 'Masculine',
      lblElement: 'Element', nameWhyTitle: 'Why {el}?', nameTagHangul: 'Hangul', nameTagRomaja: 'Romanization',
      copyBtn: 'Copy My K-Saju Card', copyDone: 'Copied to your clipboard ✦', copyFail: 'Could not copy — please select the text instead.',
      copyCardTitle: '✦ My K-Saju · 2027 Red Fire Sheep ✦',
      copyCardName: 'My Korean name', copyCardLink: 'Find your Four Pillars free →',
      repEyebrow: 'Full readings', repTitle: 'Go deeper when you are ready',
      repSub: 'Written readings from Wolha and Seoyeon, delivered as a PDF the moment payment clears.',
      repBadge: 'Coming soon', rep1Title: 'Full 2027 Life, Wealth & Career Report', rep1Price: '$19',
      rep1Desc: 'A full year of the Red Fire Sheep for your exact chart — month-by-month luck, wealth timing, career moves, relationship windows and personal lucky keys.',
      rep1Features: ['12-month fortune timeline', 'Wealth & career strategy', 'Love & relationship forecast', 'Lucky colors, numbers & directions', 'Instant PDF download'],
      rep2Title: 'Couple Compatibility & Timing Report', rep2Price: '$29',
      rep2Desc: 'Two birth charts read together — the current between you, the friction points, and the best dates for a proposal, wedding or new beginning.',
      rep2Features: ['Five-element compatibility map', 'Strengths & friction points of the pair', 'Best dates for milestones (timing)', 'Instant PDF download'],
      repBtn: 'Reserve access', repNote: 'One-time payment · No subscription · Instant PDF delivery · Payments via Lemon Squeezy / Gumroad',
      toastComing: 'Opening soon — follow for launch updates!',
      faqEyebrow: 'Good to know', faqTitle: 'Frequently asked questions',
      faqQ1: 'What are the Four Pillars (Saju)?', faqA1: 'Saju (사주) means “four pillars”. It is the Korean form of the Four Pillars of Destiny: the year, month, day and hour of birth are each written as a Heavenly Stem and an Earthly Branch — eight characters that describe your elemental make-up and how the energy of a year meets your chart.',
      faqQ2: 'Is the reading really free? Do I need to sign up?', faqA2: 'Yes. The Four Pillars table, Five Elements chart, Day Master reading, 2027 preview and Korean name suggestions are completely free. No sign-up and no email are required.',
      faqQ3: 'Where is my birth date stored?', faqA3: 'Nowhere. Every calculation runs inside your browser. Your date, hour of birth and results are never sent to a server and never saved.',
      faqQ4: 'Do I need my exact birth hour?', faqA4: 'No. Without the hour we read three pillars instead of four and leave the Hour pillar blank. With it, the chart becomes fuller and the reading more precise.',
      faqQ5: 'Who are Wolha and Seoyeon?', faqA5: 'Two Korean saju masters of the Barun Saju school. Master Wolha reads wealth, career and destiny; Master Seoyeon reads love, compatibility and timing.',
      faqQ6: 'Why suggest a Korean name?', faqA6: 'In Korea a name is chosen with the care of a blessing. For centuries naming masters have picked characters that supply the elements a chart lacks. Our suggestions use real, natural Korean names built on the element your chart needs.',
      faqQ7: 'Can I make big decisions from this?', faqA7: 'K-Saju is an entertainment and cultural self-reflection experience rooted in traditional East Asian metaphysics. It is not medical, legal, financial or psychological advice. Please make important decisions with your own judgment and qualified professionals.',
      discTitle: 'A note on reading', discText: 'K-Saju is offered for entertainment and cultural self-reflection, drawing on traditional Korean and Chinese metaphysics. Nothing here is medical, legal, financial or psychological advice. Your date of birth is processed only in your browser.',
      footTagline: 'Korean Four Pillars · 2027 Red Fire Sheep', footPrivacy: 'Privacy', footKorean: 'Barun Saju (Korean)', footHome: 'Free reading', footReports: 'Reports',
      footerRight: 'Calculated in your browser. No accounts, no tracking of your birth data.',
      hourNames: { ja: 'Hour of the Rat · 23:00–01:00', chuk: 'Hour of the Ox · 01:00–03:00', in: 'Hour of the Tiger · 03:00–05:00', myo: 'Hour of the Rabbit · 05:00–07:00', jin: 'Hour of the Dragon · 07:00–09:00', sa: 'Hour of the Snake · 09:00–11:00', o: 'Hour of the Horse · 11:00–13:00', mi: 'Hour of the Goat · 13:00–15:00', sin: 'Hour of the Monkey · 15:00–17:00', yu: 'Hour of the Rooster · 17:00–19:00', sul: 'Hour of the Dog · 19:00–21:00', hae: 'Hour of the Pig · 21:00–23:00', unknown: 'I don’t know' },
      calSolarLong: 'Solar', calLunarLong: 'Lunar', leapWord: 'leap',
      shareCopied: 'copied',
      copyTitle: 'My K-Saju'
    },
    ja: {
      htmlLang: 'ja',
      docTitle: 'K-SAJU — 無料・韓国四柱推命｜2027 丁未（赤い羊の年）の運勢',
      metaDesc: '生年月日を入れるだけ、無料の韓国四柱推命。四柱（年・月・日・時）の命式、五行バランス、日干のタイプ、2027丁未年のプレビュー、そして命式を補う韓国名まで。登録不要・データは保存しません。',
      skip: '本文へスキップ',
      brandSub: '四柱推命 · 2027 赤い羊の年',
      pillarsEyebrow: '四柱八字 · 八文字',
      modalTitle: '近日公開',
      modalText: '近日公開 — リリース情報をお待ちください！',
      modalSub: '一回払い · サブスクなし · PDF即時お届け',
      modalClose: '閉じる',
      navReading: '鑑定', navNames: '韓国名', navReports: 'レポート', navFaq: 'よくある質問',
      kicker: '2027 丁未 · 赤い羊の年',
      h1: '生まれた日に、<em>四つの柱</em>が書かれている。',
      heroSub: '生年月日を入れるだけで、韓国の伝統的な四柱推命があなたの本質を読み解きます。四柱、五行のバランス、2027年の流れ、そして命式に足りない気を補う韓国名まで。無料です。',
      trust1: '登録不要', trust2: 'ブラウザ内で計算', trust3: '無料鑑定',
      duoLabel: '二人の先生が読み解きます',
      wolhaName: '月下先生', wolhaRole: '財運・仕事・運命',
      wolhaQuote: '「人の噂ではなく、あなた自身の四文字で確かめなさい。」',
      seoyeonName: 'ソヨン先生', seoyeonRole: '恋愛・相性・日取り',
      seoyeonQuote: '「良いご縁も、良い日も、巡り来るその時に選びます。」',
      formTitle: '生年月日を入力', formSub: '必要なのは生まれた日だけ。出生時刻は任意です。',
      lblYear: '年', lblMonth: '月', lblDay: '日', lblCal: '暦',
      calSolar: '新暦', calLunar: '旧暦', lblLeap: '閏月（うるうづき）', leapHint: '旧暦の閏月生まれの方だけチェックしてください。',
      lblHour: '出生時刻', lblHourHint: '任意 — 入力すると時柱を加えた詳しい命式になります。',
      btnCalc: '四柱を鑑定する', formFoot: 'ずっと無料 · メール不要 · データは保存しません',
      errPickDate: '年・月・日をすべて選んでください。',
      errInvalidDate: '存在しない日付です。生年月日をもう一度確認してください。',
      errRange: '生年は1900年から2100年の間で入力してください。',
      errLunarRange: '旧暦の変換は1900〜2050年に対応しています。新暦の日付を入力してください。',
      errLunarDay: '旧暦の日は1〜30日の間です。',
      noteNoLeap: '{y}年には閏{m}月がないため、平月として計算しました。',
      noteClamped: '旧暦{y}年{m}月は{maxD}日までなので、{maxD}日として計算しました。',
      resEyebrow: 'あなたの鑑定', resTitle: 'あなたの四柱',
      resSolar: '新暦', resLunar: '旧暦', resHourUnknown: '時刻不明', resHourLabel: '出生時刻',
      newReading: '別の生年月日で鑑定する',
      pillarsTitle: '四柱（しちゅう）', pillarsSub: '生まれた瞬間の八文字 — 四つの天干と四つの地支。',
      colYear: '年柱', colMonth: '月柱', colDay: '日柱', colHour: '時柱',
      rowPillar: '柱', rowStem: '天干', rowBranch: '地支', rowTenGod: '通変星',
      dayMasterTag: '日干', hourBlank: '—', hourBlankNote: '出生時刻が未入力のため、時柱は空欄です（三柱での鑑定）。',
      dmEyebrow: '日干 · 本質', dmTitle: 'あなたの本質',
      lblStrengths: '強み', lblCautions: '気をつけたいこと',
      elEyebrow: '五行', elTitle: '五行バランス',
      elSub: '命式の八文字に含まれる木・火・土・金・水のバランスです。',
      elAllPresent: '五行すべてが揃っています — 自然とバランスの取れた命式です。',
      elMissingOne: '命式にない気：{el}。',
      elMissingMany: '命式にない気：{list}。',
      elStrongest: '最も強い', elWeakest: '最も弱い', elOfTotal: '{t}文字中 {n}',
      y2027Eyebrow: '2027 丁未 · 赤い羊の年', y2027Title: '2027年のプレビュー',
      y2027Sub: '2027年の干支は火の丁・土の未。あなたの日干{hanja}とどう巡り合うか。',
      y2027Keyword: '2027年のテーマ', y2027Rel: '日支との関係',
      y2027Loop: 'ここまでが無料プレビューです。有料レポートでは、月ごとの運気のタイミング、財の扉、注意すべき時期をあなたの命式に合わせて詳しく読み解きます。',
      y2027LoopCta: '詳しいレポートを見る →',
      nameEyebrow: '韓国名', nameTitle: '命式を補う韓国名を探す',
      nameSubLacking: '韓国の命名は何世紀にもわたって五行のバランスを大切にしてきました。名前は、命式に足りない気を与えるものです。あなたの命式に足りないのは「{el}」— その気を持つ、自然で美しい韓国名を三つ選びました。',
      nameSubWeakest: 'あなたの命式には五行すべてが揃っています。足りない気を足す代わりに、最も弱い「{el}」の気を強める名前を選びました。',
      lblStyle: '名前の雰囲気', styleNeutral: '中性', styleFeminine: '女性的', styleMasculine: '男性的',
      lblElement: '五行', nameWhyTitle: 'なぜ「{el}」なのか', nameTagHangul: 'ハングル', nameTagRomaja: 'ローマ字',
      copyBtn: 'K‑SAJUカードをコピー', copyDone: 'クリップボードにコピーしました ✦', copyFail: 'コピーできませんでした。テキストを選択してコピーしてください。',
      copyCardTitle: '✦ 私のK‑SAJU · 2027 赤い羊の年 ✦',
      copyCardName: '韓国名', copyCardLink: '無料で四柱を鑑定する →',
      repEyebrow: '詳しいレポート', repTitle: 'もっと深く知りたくなったら',
      repSub: '月下先生とソヨン先生による書き下ろしの鑑定書を、お支払い完了後すぐにPDFでお届けします。',
      repBadge: '近日公開', rep1Title: '2027年 総合・財運・仕事レポート', rep1Price: '$19',
      rep1Desc: 'あなたの命式に合わせた丁未年の一年を詳細に — 月ごとの運気、財のタイミング、仕事の動き、恋愛の時期、個人のラッキー要素まで。',
      rep1Features: ['12か月の運気タイムライン', '財運・仕事の戦略', '恋愛・人間関係の予測', 'ラッキーカラー・数字・方位', 'PDFをすぐにダウンロード'],
      rep2Title: '二人の相性・日取りレポート', rep2Price: '$29',
      rep2Desc: '二つの命式を重ねて読む — 二人の間の流れ、すれ違いやすい点、プロポーズや結婚式、新たな出発に最適な日取りまで。',
      rep2Features: ['五行の相性マップ', '二人の強みと注意点', '節目の日の最適な日取り', 'PDFをすぐにダウンロード'],
      repBtn: '近日公開のお知らせ', repNote: '一回払い · サブスクなし · PDF即時お届け · 決済は Lemon Squeezy / Gumroad',
      toastComing: '近日公開 — リリース情報をお待ちください！',
      faqEyebrow: '知っておきたいこと', faqTitle: 'よくある質問',
      faqQ1: '四柱（サジュ）とは何ですか？', faqA1: '四柱（サジュ）は「四つの柱」という意味で、生まれた年・月・日・時をそれぞれ天干と地支の二文字で表し、合計八文字でその人の五行の構成と、年の気との巡り合いを読み解く東アジアの伝統的な命理術です。',
      faqQ2: '本当に無料ですか？登録は必要ですか？', faqA2: 'はい。四柱の表、五行チャート、日干の鑑定、2027年のプレビュー、韓国名の提案まですべて無料です。登録もメールアドレスも不要です。',
      faqQ3: '生年月日はどこに保存されますか？', faqA3: 'どこにも保存されません。計算はすべてお使いのブラウザの中で完結します。生年月日や出生時刻、結果がサーバーへ送られることも、記録されることもありません。',
      faqQ4: '出生時刻がわからなくても大丈夫ですか？', faqA4: '大丈夫です。時刻がわからない場合は四柱ではなく三柱で読み、時柱は空欄になります。時刻がわかると命式がより詳しくなります。',
      faqQ5: '月下先生とソヨン先生はどんな方ですか？', faqA5: '韓国・バルンサジュ流派の四柱推命の先生です。月下先生は財運・仕事・運命を、ソヨン先生は恋愛・相性・日取りを読み解きます。',
      faqQ6: 'なぜ韓国名を提案するのですか？', faqA6: '韓国では名前を祝福のように大切に選びます。命名の先生は何世紀も前から、その人の命式に足りない五行を補う漢字を選んできました。ここでは、あなたの命式に必要な気を持つ、自然で美しい韓国名を提案します。',
      faqQ7: '人生の大きな決断の参考にできますか？', faqA7: 'K‑SAJUは東アジアの伝統的な命理に基づくエンターテインメントであり、文化的な自己対話のためのものです。医療・法律・投資・心理の助言ではありません。大切な決断は、ご自身の判断と専門家の助言で行ってください。',
      discTitle: 'お読みいただく前に', discText: 'K‑SAJUは韓国・中国の伝統的な命理に基づくエンターテインメントおよび文化的な自己対話として提供しています。医療・法律・金融・心理的な助言ではありません。生年月日はブラウザ内でのみ処理されます。',
      footTagline: '韓国四柱推命 · 2027 赤い羊の年', footPrivacy: 'プライバシー', footKorean: 'バルンサジュ（韓国語）', footHome: '無料鑑定', footReports: 'レポート',
      footerRight: '計算はすべてブラウザ内で。アカウント不要、生年月日の記録なし。',
      hourNames: { ja: '子の刻 · 23:00–01:00', chuk: '丑の刻 · 01:00–03:00', in: '寅の刻 · 03:00–05:00', myo: '卯の刻 · 05:00–07:00', jin: '辰の刻 · 07:00–09:00', sa: '巳の刻 · 09:00–11:00', o: '午の刻 · 11:00–13:00', mi: '未の刻 · 13:00–15:00', sin: '申の刻 · 15:00–17:00', yu: '酉の刻 · 17:00–19:00', sul: '戌の刻 · 19:00–21:00', hae: '亥の刻 · 21:00–23:00', unknown: 'わからない' },
      calSolarLong: '新暦', calLunarLong: '旧暦', leapWord: '閏',
      shareCopied: 'コピー済み',
      copyTitle: '私のK‑SAJU'
    }
  };

  return {
    elementOrder: elementOrder, elements: elements, tenGods: tenGods,
    dayMasters: dayMasters, relations: relations, names: names, i18n: i18n
  };
})();
