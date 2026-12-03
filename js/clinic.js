// ============================================================================
// Clinical Simulation Mode: 本番臨床実習（ホメオスタシス全6症例）
// - リアルタイム心電図モニター（Canvas PQRST波形・HR連動・徐脈/頻脈対応）
// - 表情変化する患者ポートレート（苦痛 → 治療中 → 回復）
// - 4ステップ本格診療：①問診・診察 → ②臨床検査 → ③鑑別診断 → ④治療プロトコル
// ============================================================================
(function () {
  'use strict';

  const CLINICAL_CASES = [
    {
      id: 'hm_case1',
      no: 'CASE 01',
      dept: 1,
      difficulty: '★☆☆',
      urgency: '外来・血液内科',
      title: '部活中の激しい息切れとめまい！赤血球と体液バランスの異変',
      patient: {
        name: '佐藤 凛',
        age: '16歳・女性（高校1年 陸上部）',
        avatarKind: 'anemia',
        chiefComplaint: '「最近、少し走っただけで息切れと動悸がすごくて、朝礼でも立ちくらみがします…夕方になると足もむくみやすいんです…」',
        recoveredLine: '「視界が明るくなって、走っても息切れしなくなりました！赤血球のヘモグロビンに鉄がこんなに大切だったなんて…食事と治療をしっかり続けます！」'
      },
      initialVitals: { hr: 112, bpSys: 96, bpDia: 58, spo2: 96, temp: 36.5, stability: 58, status: 'warning' },
      recoveredVitals: { hr: 72, bpSys: 114, bpDia: 70, spo2: 99, temp: 36.6, stability: 96, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '生活習慣と食事内容を聞く',
          speaker: '患者（佐藤さん）',
          text: '「減量のためにここ数ヶ月、肉や魚・レバーなどを避けてサラダとおにぎりばかり食べていました。練習量は毎日ハードです。」',
          clue: '鉄分・タンパク質の極端な摂取不足＋激しい運動による需要増'
        },
        {
          id: 'h2', icon: '🩺', label: '眼瞼結膜（まぶたの裏）と下肢を視診',
          speaker: '身体診察所見',
          text: '下まぶたの裏（眼瞼結膜）が白っぽい（貧血所見）。足首を指で押すと跡が残る軽度のむくみ（浮腫＝組織液の貯留）あり。',
          clue: '眼瞼結膜の蒼白（ヘモグロビン低下）＋組織液の貯留による軽度浮腫'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🩸', label: '血算・ヘモグロビン濃度＆血球顕微鏡観察',
          keyTest: true,
          summary: 'ヘモグロビン 7.8 g/dL（基準12〜15を大幅下回り低下！）／ 赤血球が小さく色が淡い（小球性低色素性）',
          detail: '赤血球中のヘモグロビン（ヘム鉄を含む）が大きく不足しており、肺から組織へ十分な酸素を運べていない！',
          barData: [
            { label: 'ヘモグロビン (Hb)', pct: 32, val: '7.8 g/dL (著明低下↓↓)', alert: true },
            { label: '血清鉄・フェリチン', pct: 12, val: '枯渇状態 ↓↓', alert: true }
          ]
        },
        {
          id: 't2', icon: '🧪', label: '血しょうアルブミン（タンパク質）測定',
          keyTest: true,
          summary: '血しょうアルブミン 3.1 g/dL（やや低下）／ 白血球・血小板数は正常',
          detail: '血しょうタンパク質の低下により、組織液が毛細血管へ戻りにくくなり軽いむくみが起きている。',
          barData: [
            { label: '血しょうアルブミン', pct: 46, val: '3.1 g/dL (軽度低下↓)', alert: true },
            { label: '白血球・血小板', pct: 65, val: '正常範囲', alert: false }
          ]
        }
      ],
      diagnosisPrompt: '問診と血液検査から、佐藤さんの息切れ・めまいの主原因を診断せよ！',
      diagnoses: [
        {
          text: '鉄欠乏性貧血（ヘム鉄不足による赤血球のヘモグロビン減少と酸素運搬能の低下）',
          correct: true,
          feedback: '大正解！赤血球のヘモグロビンは「鉄（Fe）」を含むヘム色素とタンパク質から成ります。鉄が不足すると酸素運搬能が落ち、代償的に心拍数が増えて動悸・息切れが起こります！'
        },
        {
          text: '血小板の欠乏による血液凝固不全',
          correct: false,
          feedback: '血小板数は正常で出血傾向はありません。低下しているのはヘモグロビンと鉄分です！'
        },
        {
          text: '白血球の異常増殖による感染症',
          correct: false,
          feedback: '発熱もなく白血球数も正常範囲です。赤血球とヘモグロビンの数値に注目しよう！'
        },
        {
          text: '鎖骨下静脈の閉塞による動脈血栓症',
          correct: false,
          feedback: '血管の閉塞ではなく、ヘモグロビン 7.8 g/dL という著明な貧血が主原因です！'
        }
      ],
      treatmentPrompt: '骨髄での正常な赤血球・ヘモグロビン造血と体液バランスを回復する治療を実行せよ！',
      treatments: [
        {
          text: '💊 鉄剤の処方 ＋ タンパク質・鉄分を含むバランスの良い食事指導（骨髄の造血をサポート）',
          correct: true,
          actionLabel: '鉄剤補充と栄養指導により骨髄での赤血球・Hb造血をサポート中…',
          feedback: '完璧な対応！骨髄の造血幹細胞からヘモグロビンたっぷりの赤血球が作られるようになり、血しょうタンパク質も回復してむくみも解消しました！'
        },
        {
          text: '💉 クエン酸ナトリウムを静脈注射してカルシウムイオンを除く',
          correct: false,
          feedback: '超危険！クエン酸Naは採血管内でCa²⁺を除いて血液凝固を防ぐ試薬で、体内に大量注射すると低カルシウム血症や出血の危険があります！'
        },
        {
          text: '🏃‍♀️ 酸素不足に慣れるためさらに激しいランニングを課す',
          correct: false,
          feedback: '危険！ヘモグロビン7.8の重度貧血で激しい運動をすると心臓に過度な負担がかかり失神の恐れがあります！'
        },
        {
          text: '💧 蒸留水（低張液）を静脈から急速点滴する',
          correct: false,
          feedback: '絶対NG！真水（蒸留水）を血管に入れると浸透圧差で赤血球が吸水・破裂（溶血）してしまい、貧血が致命的に悪化します！'
        }
      ],
      conferenceNote: '【プリント No.1・No.5：血球・造血と体液バランス】赤血球は骨髄の造血幹細胞から作られ、脱核して中央がくぼんだ円盤状になり、鉄を含むヘモグロビンで酸素を運びます（寿命約120日、肝臓・ひ臓で破壊）。また毛細血管からしみ出た組織液は大部分が毛細血管へ戻り、一部がリンパ管を経て鎖骨下静脈へ合流します！'
    },

    {
      id: 'hm_case2',
      no: 'CASE 02',
      dept: 2,
      difficulty: '★★☆',
      urgency: '超緊急・救急循環器',
      title: '長距離フライト直後の突然の胸痛と息苦しさ！血管内にできた「招かれざる血ぺい」',
      patient: {
        name: '高橋 健一',
        age: '48歳・男性（会社員）',
        avatarKind: 'clot',
        chiefComplaint: '「12時間の飛行機でずっと窓際に座りっぱなしでした…空港で立ち上がった瞬間、急に強い息苦しさと胸の痛みが！左のふくらはぎもパンパンに腫れてます…」',
        recoveredLine: '「息ができるようになりました！足でできた血の塊が肺の動脈まで飛んでいたなんて…これからは水分補給と足の運動を欠かしません！」'
      },
      initialVitals: { hr: 128, bpSys: 86, bpDia: 54, spo2: 87, temp: 36.8, stability: 40, status: 'critical' },
      recoveredVitals: { hr: 78, bpSys: 122, bpDia: 74, spo2: 98, temp: 36.7, stability: 94, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: 'フライト中の過ごし方と水分摂取を聞く',
          speaker: '患者（高橋さん）',
          text: '「トイレに立つのが面倒で、12時間ほとんど水も飲まず足を動かさずに眠っていました。着陸前から左ふくらはぎが張っていたんです。」',
          clue: '長時間の同一姿勢＋脱水により下肢の静脈血流がうっ滞 → 血管内で血栓形成のリスク極大！'
        },
        {
          id: 'h2', icon: '🩺', label: '下肢の診察と呼吸状態の確認',
          speaker: '身体診察所見',
          text: '左ふくらはぎに明らかな腫脹と圧痛あり。SpO₂ 87%と急激な低酸素血症、頻脈(HR 128)を認める。',
          clue: '下肢静脈でできた血栓が下大静脈→右心房→右心室を通って肺動脈へ飛んだ疑い！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🧪', label: '血液凝固・線溶マーカー（Dダイマー）検査',
          keyTest: true,
          summary: 'Dダイマー（フィブリン分解産物）：18.4 μg/mL（基準 1.0 未満を圧倒的に超過！！）',
          detail: '体内で大量のフィブリン血栓が形成され、同時にプラスミンによる線溶が激しく起きている証拠！',
          barData: [
            { label: 'Dダイマー(血栓指標)', pct: 96, val: '18.4 μg/mL (超異常↑↑)', alert: true },
            { label: 'SpO2 酸素飽和度', pct: 42, val: '87% (重度低酸素↓)', alert: true }
          ]
        },
        {
          id: 't2', icon: '🩻', label: '造影CT（肺動脈＆下肢静脈）',
          keyTest: true,
          summary: '両側「肺動脈」の分岐部に巨大な血栓（血ぺい）が詰まり血流を遮断！！左大腿静脈にも深部静脈血栓あり！',
          detail: '下肢の静脈でできた血栓が、下大静脈 → 右心房 → 右心室 → 肺動脈 と流れて肺のガス交換を塞いでいる！',
          barData: [
            { label: '肺動脈 血流開通率', pct: 28, val: '重度閉塞 ↓↓', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '検査所見と血液循環のルートから、高橋さんの命を脅かす病態を確定せよ！',
      diagnoses: [
        {
          text: 'エコノミークラス症候群（深部静脈血栓が肺動脈を塞いだ「肺血栓塞栓症」）',
          correct: true,
          feedback: '完璧な診断！下肢静脈のうっ滞で生じたフィブリン血栓が、下大静脈→右心房→右心室→「肺動脈」に詰まる恐ろしい病気です！血液凝固のしくみと循環ルートが直結しています！'
        },
        {
          text: '血小板とフィブリノーゲンが足りず出血が止まらない血友病',
          correct: false,
          feedback: '出血ではなく、逆に血管の中で「血ぺい（血栓）」ができすぎて肺動脈を詰まらせています！'
        },
        {
          text: '左心室から肝門脈へ逆流した貧血発作',
          correct: false,
          feedback: '造影CTで詰まっているのは「肺動脈」であり、Dダイマーも異常高値です！'
        },
        {
          text: '腎臓の糸球体ろ過量が増えすぎた脱水症のみ',
          correct: false,
          feedback: '脱水は引き金ですが、直接の危機は肺動脈を塞ぐ巨大な「血栓」です！'
        }
      ],
      treatmentPrompt: 'これ以上の血栓成長を止め、肺動脈のフィブリン血栓を溶かす緊急治療を実行せよ！',
      treatments: [
        {
          text: '💉 酸素投与 ＋ 抗凝固薬「ヘパリン」（トロンビン阻害）＆ 血栓溶解薬（プラスミンによる線溶を促進）',
          correct: true,
          actionLabel: '高流量酸素・ヘパリン静注（トロンビン阻害）＆線溶療法を実行中…',
          feedback: '見事な救命プロトコル！肝臓由来の抗凝固因子でもある「ヘパリン」でトロンビン生成・活性を抑えて新たな凝固を止めつつ、プラスミンによる「線溶」でフィブリンを分解して肺血流を再開させました！'
        },
        {
          text: '🧪 カルシウムイオン（Ca²⁺）とトロンビンを大量投与して血栓を固める',
          correct: false,
          feedback: '超危険！！Ca²⁺とトロンビンは血液凝固をさらに加速させ、肺動脈が完全に詰まって心停止してしまいます！'
        },
        {
          text: '🧊 患者の体を氷水で冷やして血液を低温に保つだけで待つ',
          correct: false,
          feedback: '試験管の凝固防止法「低温」を人間に行うと重度の低体温症になります！すでに詰まった肺動脈血栓には抗凝固薬ヘパリンと線溶療法が必要です！'
        },
        {
          text: '🏃‍♂️ 血行を良くするため今すぐ病棟をダッシュさせる',
          correct: false,
          feedback: '厳禁！足の静脈に残った別の血栓がさらに剥がれて肺へ飛び、突然死する恐れがあります！'
        }
      ],
      conferenceNote: '【プリント No.2・No.4：血液凝固の制御・ヘパリン・線溶】傷口の止血に必要な血液凝固も、健康な血管内で暴走すると血栓症（エコノミークラス症候群・脳梗塞・心筋梗塞）を起こします。治療にはトロンビンの生成・活性を阻害する「ヘパリン」や、フィブリンを分解する酵素「プラスミン」を活性化する線溶療法が活躍します！'
    },

    {
      id: 'hm_case3',
      no: 'CASE 03',
      dept: 3,
      difficulty: '★★☆',
      urgency: '超緊急・循環器内科',
      title: '心拍数 36回/分！？洞房結節からの指令が心室へ届かない！',
      patient: {
        name: '中村 茂',
        age: '68歳・男性（元教師）',
        avatarKind: 'heart',
        chiefComplaint: '「今朝、庭で水をまいていたら急に目の前が真っ暗になって倒れました…体が鉛のように重くて、脈がすごくゆっくりドク…ドク…と打つんです…」',
        recoveredLine: '「ふらつきがピタッと消えて、頭まで血が巡っている感じがします！ペースメーカーが僕のリズムを守ってくれるんですね、安心しました！」'
      },
      initialVitals: { hr: 36, bpSys: 82, bpDia: 48, spo2: 94, temp: 36.4, stability: 44, status: 'critical' },
      recoveredVitals: { hr: 72, bpSys: 124, bpDia: 74, spo2: 99, temp: 36.6, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '失神時の様子と最近の症状を聞く',
          speaker: '患者（中村さん）',
          text: '「ここ1週間、階段でひどく息切れし、今日ついに数秒意識を失いました。胸の激痛はありませんが、手首の脈をとるとすごく遅いんです。」',
          clue: '著明な徐脈（HR 36）に伴う脳血流不足（失神・めまい）'
        },
        {
          id: 'h2', icon: '🩺', label: '心音の聴診と頸動脈の触診',
          speaker: '身体診察所見',
          text: '脈拍は規則的だが極端に遅い（36回/分）。末梢はやや冷たく血圧も低下（82/48 mmHg）。',
          clue: '1分間の心拍出量が大幅低下しており、全身・脳への動脈血供給が危機的！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '📈', label: '12誘導心電図（刺激伝導系解析）',
          keyTest: true,
          summary: 'P波（心房の興奮：75回/分）は正常に出ているのに、QRS波（心室の興奮：36回/分）がバラバラで連動していない！！',
          detail: '右心房上部の「洞房結節」は正常に興奮しているが、心房から心室へ伝える「房室結節」付近で電気信号が完全に途絶えている（完全房室ブロック）！',
          barData: [
            { label: '洞房結節(P波)リズム', pct: 75, val: '75回/分 (正常)', alert: false },
            { label: '房室伝導→心室(QRS)', pct: 18, val: '36回/分 (完全遮断↓↓)', alert: true }
          ]
        },
        {
          id: 't2', icon: '🫀', label: '心エコー（左心室収縮・1回拍出量）',
          keyTest: false,
          summary: '1回拍出量 70 mL（正常）だが、心拍数 36回/分 のため 1分間の心拍出量が通常の半分（2.5 L/分）に激減！',
          detail: '心筋の壁や弁自体は保たれているが、刺激伝導の途絶により拍動回数が極端に不足している。',
          barData: [
            { label: '分時心拍出量', pct: 35, val: '2.5 L/分 (半分以下↓↓)', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '心電図のP波とQRS波の解離から、中村さんの心臓の異常を診断せよ！',
      diagnoses: [
        {
          text: '完全房室ブロック（洞房結節の興奮が「房室結節」で途絶え、心室へ伝わらない刺激伝導系障害）',
          correct: true,
          feedback: '完璧な診断！正常なら「洞房結節→心房収縮→房室結節（少し遅延）→プルキンエ繊維→心室収縮」と伝わります。房室結節で信号が途絶えると心室がゆっくりしか拍動できず失神を起こします！'
        },
        {
          text: '左心室の壁が右心室より薄い先天性異常',
          correct: false,
          feedback: '正常なヒトでは全身へ送る左心室の壁が最も厚く、エコーでも心筋構造は保たれています。原因は「刺激伝導系」です！'
        },
        {
          text: '静脈弁の破損によるリンパ浮腫',
          correct: false,
          feedback: '心電図で心房と心室の興奮が連動していない（HR 36）のが核心です！'
        },
        {
          text: '血液の緩衝作用低下による貧血',
          correct: false,
          feedback: '原因は心電図に明確に出ている心臓の電気伝導（房室結節）のブロックです！'
        }
      ],
      treatmentPrompt: '心拍数 36回/分 の危険な徐脈を改善し、心房と心室の協調拍動を取り戻す治療を実行せよ！',
      treatments: [
        {
          text: '⚡ 緊急体外ペーシング ＆ 人工ペースメーカー植込み（洞房結節のリズムに同期して心室へ電気刺激を送る）',
          correct: true,
          actionLabel: '人工ペースメーカーによる刺激伝導サポートを実行中… HR 36 → 72 bpm!',
          feedback: '大成功！！人工ペースメーカーが途絶えた房室結節の橋渡しを行い、心拍数が 72 bpm に回復！血圧も脳血流も劇的に安定しました！'
        },
        {
          text: '💉 心拍数をさらに下げる鎮静薬を大量投与する',
          correct: false,
          feedback: '超危険！ただでさえ心拍数36の重度徐脈なのに、さらに拍動を遅くすると心停止してしまいます！'
        },
        {
          text: '🩸 イヌリンを注射して原尿量を測定する',
          correct: false,
          feedback: 'イヌリンは腎臓の原尿量測定に使う糖であり、心臓の徐脈や房室ブロックは治療できません！'
        },
        {
          text: '🧊 胸部を冷やして安静にするだけで退院させる',
          correct: false,
          feedback: '完全房室ブロックは突然死のリスクがある緊急疾患です！ペースメーカーによる電気的サポートが不可欠です！'
        }
      ],
      conferenceNote: '【プリント No.3：心臓の自動性と刺激伝導系】心臓は脳の指令がなくても自動拍動する「自動性」をもちます。右心房上部の「洞房結節（ペースメーカー）」が周期的に興奮→心房収縮→「房室結節」で少し興奮を遅らせて心室に血液を十分に満たし→プルキンエ繊維を経て心室全体が一気に収縮します！'
    },

    {
      id: 'hm_case4',
      no: 'CASE 04',
      dept: 4,
      difficulty: '★★☆',
      urgency: '専門外来・小児循環器',
      title: '運動すると唇が青紫色に！？動脈血と静脈血が混ざる「心臓の壁の穴」',
      patient: {
        name: '鈴木 陸',
        age: '13歳・男性（中学1年）',
        avatarKind: 'circ',
        chiefComplaint: '「体育の持久走をするとすぐに息が上がって、友達に『唇が紫っぽいよ』って言われました…小さい頃から心雑音があると言われてて…」',
        recoveredLine: '「走っても唇がピンク色のまま！息も全然苦しくなくなりました！左右の心室がちゃんと分かれているおかげで鮮紅色の動脈血が全身に届くんですね！」'
      },
      initialVitals: { hr: 104, bpSys: 108, bpDia: 64, spo2: 89, temp: 36.6, stability: 56, status: 'warning' },
      recoveredVitals: { hr: 74, bpSys: 112, bpDia: 68, spo2: 99, temp: 36.6, stability: 97, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '症状が出るタイミングを聞く',
          speaker: '患者（鈴木さん）',
          text: '「安静にしているときは大丈夫ですが、走ったり階段を駆け上がったりすると急に息切れして爪や唇が暗赤色〜青紫色（チアノーゼ）になります。」',
          clue: '運動時に動脈血の酸素割合が低下（脱酸素ヘモグロビン増加によるチアノーゼ）'
        },
        {
          id: 'h2', icon: '🩺', label: '心臓の聴診を行う',
          speaker: '身体診察所見',
          text: '胸骨左縁に「ザーッ」という明瞭な収縮期心雑音を聴取。唇に軽度のチアノーゼあり。',
          clue: '左右の心室を隔てる壁（心室中隔）に異常な血流（シャント）が疑われる！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🫀', label: 'カラードプラ心エコー（心腔の血流観察）',
          keyTest: true,
          summary: '左心室（動脈血）と右心室（静脈血）を隔てる「心室中隔」に欠損孔あり！右心室圧の上昇に伴い運動時に静脈血が左心室側へ混入（右→左シャント）！',
          detail: '本来は左心室圧の方が高いが、肺高血圧を伴う心室中隔欠損では右心室から左心室側へ静脈血が混ざり（両生類・は虫類の2心房1心室のように混合）、大動脈の酸素濃度が低下してしまう！',
          barData: [
            { label: '大動脈 SpO2', pct: 52, val: '89% (静脈血混入↓)', alert: true },
            { label: '心室中隔の分離度', pct: 35, val: '欠損孔あり (シャント)', alert: true }
          ]
        },
        {
          id: 't2', icon: '🩸', label: '肺静脈・大動脈の血液ガス比較',
          keyTest: true,
          summary: '肺静脈血（肺を出た直後）：O₂飽和度 98%（正常な鮮紅色） ／ 大動脈血：89%（低下！）',
          detail: '肺でのガス交換は完全に正常！肺静脈→左心房→左心室と来た鮮紅色の動脈血に、右心室の暗赤色の静脈血が混ざったことが原因と確定！',
          barData: [
            { label: '肺静脈 (肺の出口)', pct: 98, val: '98% (肺は完全正常!)', alert: false },
            { label: '大動脈 (全身への出口)', pct: 54, val: '89% (心室で低下↓)', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '肺静脈と大動脈の酸素飽和度の差および心エコーから、陸くんの病態を診断せよ！',
      diagnoses: [
        {
          text: '心室中隔欠損（2心房2心室の隔壁に穴があり、肺循環と体循環の動脈血・静脈血が混ざっている）',
          correct: true,
          feedback: '素晴らしい推論！鳥類・哺乳類が「2心房2心室」に進化した最大の意義は、動脈血と静脈血を完全に分離して全身へ高濃度の酸素を届けること！肺静脈が98%なのに大動脈が89%なのが決定的証拠です！'
        },
        {
          text: '肺動脈に動脈血が流れていることによる過剰酸素症',
          correct: false,
          feedback: '正常でも肺動脈には「静脈血」、肺静脈には「動脈血」が流れます。今回は心室中隔の穴で動脈血に静脈血が混ざって酸素不足になっています！'
        },
        {
          text: '開放血管系による組織液の完全消失',
          correct: false,
          feedback: 'ヒト（脊椎動物）は毛細血管をもつ「閉鎖血管系」です！異常があるのは心臓の左心室と右心室の間の壁です！'
        },
        {
          text: '肝静脈での尿素合成停止',
          correct: false,
          feedback: '肝臓や尿素ではなく、心エコーで確認された心室中隔の欠損（動脈血と静脈血の混合）が原因です！'
        }
      ],
      treatmentPrompt: '動脈血と静脈血の混合を解消し、正常な2心房2心室の完全分離循環を取り戻す治療を実行せよ！',
      treatments: [
        {
          text: '🩺 カテーテル閉鎖栓／外科的パッチによる「心室中隔欠損孔の閉鎖」＋ 酸素管理',
          correct: true,
          actionLabel: '心室中隔欠損孔の閉鎖処置を実施中… 動脈血・静脈血を完全分離！',
          feedback: '大成功！！左心室と右心室が完全に分離され、肺静脈から来た98%の鮮紅色動脈血がそのまま大動脈から全身へ送り出されるようになりました！'
        },
        {
          text: '💊 肺静脈を縛って肺からの血流を止める',
          correct: false,
          feedback: '超危険！！肺静脈は肺で酸素を取り込んだ動脈血を左心房へ戻す命綱の血管です。絶対に塞いではいけません！'
        },
        {
          text: '🧪 抗凝固薬ヒルジンを大量に飲ませて静脈血を薄める',
          correct: false,
          feedback: 'ヒルジンは血液凝固を防ぐ物質であり、心臓の壁の穴（心室中隔欠損）は塞げません！'
        },
        {
          text: '🥤 高張食塩水を点滴して赤血球を収縮させる',
          correct: false,
          feedback: '高張液で赤血球を収縮させても心臓の穴は治らず、かえって脱水・浸透圧異常を招きます！'
        }
      ],
      conferenceNote: '【プリント No.4：肺循環・体循環と心臓の進化】魚類（1心房1心室）→ 両生類・は虫類（2心房1心室・一部混合）→ 鳥類・哺乳類（2心房2心室・完全分離）と進化することで、高い代謝に必要な酸素を効率よく全身へ運べるようになりました。肺動脈＝静脈血、肺静脈＝動脈血（O₂最多）の鉄則もセットで押さえよう！'
    },

    {
      id: 'hm_case5',
      no: 'CASE 05',
      dept: 5,
      difficulty: '★★★',
      urgency: '超緊急・中毒救急',
      title: '密室ストーブで意識朦朧！ヘモグロビンが酸素を運べない「見えない罠」',
      patient: {
        name: '田中 翔',
        age: '24歳・男性（キャンプ場管理人）',
        avatarKind: 'co',
        chiefComplaint: '「雪の日に閉め切った小屋で炭火ストーブをつけて寝てしまって…激しい頭痛と吐き気で立てません…顔は赤いのにすごく息苦しくて意識が遠い…」',
        recoveredLine: '「頭痛も霧が晴れたように消えました！一酸化炭素がヘモグロビンを200倍以上の強さで占領していたなんて…換気って本当に命に関わるんですね！」'
      },
      initialVitals: { hr: 124, bpSys: 100, bpDia: 62, spo2: 98, temp: 36.7, stability: 38, status: 'critical' },
      recoveredVitals: { hr: 76, bpSys: 118, bpDia: 72, spo2: 99, temp: 36.6, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '発生現場の環境を同行者から聞く',
          speaker: '救助した同僚',
          text: '「換気をせずに窓を閉め切った小屋の中で、七輪の炭火を焚いたまま横になっていました。呼びかけにも反応が鈍く救急搬送しました！」',
          clue: '密閉空間での不完全燃焼（炭火ストーブ）→ 一酸化炭素（CO）発生の典型状況！'
        },
        {
          id: 'h2', icon: '🩺', label: '顔色とパルスオキシメーターの罠を確認',
          speaker: '身体診察所見',
          text: '意識レベル低下・激しい頭痛・めまいがあるのに、顔色や粘膜はむしろ鮮やかな赤色（桜色）。通常のSpO₂計は「98%」と正常っぽく表示されている！',
          clue: '普通のSpO₂計は CO-Hb（一酸化炭素ヘモグロビン）を HbO₂ と誤認して高く出してしまう危険な落とし穴！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🧪', label: '動脈血ガス分析（CO-Hb 濃度精密測定）',
          keyTest: true,
          summary: '一酸化炭素ヘモグロビン（CO-Hb）：34％（正常2％未満 → 重症CO中毒！！）',
          detail: 'COは酸素（O₂）の200〜250倍も強くヘモグロビンと結合！O₂が結合できない上、残ったO₂も解離曲線が左（上）へズレて組織へ放せなくなっている！',
          barData: [
            { label: 'CO-Hb (一酸化炭素結合)', pct: 92, val: '34% (重症中毒↑↑)', alert: true },
            { label: '組織への実質O₂供給', pct: 24, val: '重度組織低酸素 ↓↓', alert: true }
          ]
        },
        {
          id: 't2', icon: '🔬', label: '血中乳酸値（組織の酸素不足チェック）',
          keyTest: true,
          summary: '血中乳酸値：6.8 mmol/L（著明上昇！）',
          detail: '脳や筋肉の細胞に酸素が届かず、酸素を使わない代謝が暴走している切迫したサイン！',
          barData: [
            { label: '血中乳酸値', pct: 85, val: '6.8 mmol/L (酸欠↑↑)', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '密室炭火・CO-Hb 34％・組織低酸素から、田中さんの危機的状態を診断せよ！',
      diagnoses: [
        {
          text: '重症一酸化炭素（CO）中毒（COがO₂の200倍以上の親和性でヘモグロビンを占領し、酸素運搬と解離を阻害！）',
          correct: true,
          feedback: '圧巻の診断力！一酸化炭素はヘモグロビンと強烈に結合して HbO₂ 形成を妨げるだけでなく、残りの酸素解離曲線も左（上）へずらして組織で酸素を放させなくする二重の罠を持っています！'
        },
        {
          text: 'SpO₂が98%なので酸素は十分足りており、単なる寝不足である',
          correct: false,
          feedback: '最大の臨床トラップ！普通のパルスオキシメーターはCO-HbとHbO₂を見分けられないため98%と誤表示されます。CO-Hb 34%の超危険な中毒です！'
        },
        {
          text: '高地順応によりミオグロビンが増えすぎた状態',
          correct: false,
          feedback: 'ミオグロビン増加ではなく、炭火の不完全燃焼で生じたCOがヘモグロビンを占領しています！'
        },
        {
          text: '二酸化炭素（CO₂）不足による血液凝固亢進',
          correct: false,
          feedback: '二酸化炭素（CO₂）ではなく、不完全燃焼で発生する猛毒ガス「一酸化炭素（CO）」が原因です！'
        }
      ],
      treatmentPrompt: 'ヘモグロビンからCOを素早く追い出し、脳と組織へ酸素を届ける緊急治療を実行せよ！',
      treatments: [
        {
          text: '🫁 新鮮な空気へ退避 ＋ 100％高濃度酸素マスク投与（必要に応じて高気圧酸素療法でCO解離を劇的に加速！）',
          correct: true,
          actionLabel: '100％高濃度酸素投与を実行中… CO-Hbを急速に追い出し HbO₂ を回復！',
          feedback: '完璧な救命処置！！肺胞の酸素分圧（O₂濃度）を極限まで高めることで、Hb ＋ O₂ ⇄ HbO₂ の平衡を右へ押し戻し、COをヘモグロビンから追い出す半減期を約4分の1以下に短縮して救命しました！'
        },
        {
          text: '💨 二酸化炭素（CO₂）100%ガスを吸わせて解離曲線を右へずらす',
          correct: false,
          feedback: '超危険！！CO₂ 100%を吸わせたら窒息して即座に命を落とします！必要なのは極限まで高い「酸素（O₂）」です！'
        },
        {
          text: '💊 鉄剤を1錠飲ませて翌日まで様子を見る',
          correct: false,
          feedback: 'CO-Hb 34%は脳障害や心停止を起こす超緊急事態！今すぐ高濃度酸素を投与しないと間に合いません！'
        },
        {
          text: '💉 ヘパリンを投与して血液をサラサラにするだけにする',
          correct: false,
          feedback: '血栓症ではないためヘパリンではヘモグロビンから一酸化炭素を追い出せません！'
        }
      ],
      conferenceNote: '【プリント No.5：ヘモグロビンと酸素解離曲線】ヘモグロビン（Hb）は O₂濃度が高い肺で HbO₂ になり、O₂濃度が低く CO₂濃度が高い組織で O₂ を解離します。一酸化炭素（CO）はO₂の200倍以上も強くHbと結合してしまうため、治療には100％高濃度酸素や高気圧酸素でO₂濃度を極限まで高めてCOを追い出します！'
    },

    {
      id: 'hm_case6',
      no: 'CASE 06',
      dept: 7,
      difficulty: '★★★',
      urgency: '高度専門・腎臓＆代謝総合',
      title: '【最終症例】尿に糖もタンパク質も出現！？ネフロン限界突破と安全な等張液補液',
      patient: {
        name: '山本 誠二',
        age: '52歳・男性（長距離ドライバー）',
        avatarKind: 'kidney',
        chiefComplaint: '「ここ半年、異常な喉の渇きと頻尿が続いていて、最近は尿がすごく泡立って顔や足もパンパンにむくんできました…ふらついて脱水気味です…」',
        recoveredLine: '「だるさとむくみがスーッと引きました！健康なら尿に出ないはずのグルコースもタンパク質も出ていたなんて…ネフロンを守るため本気で治療します！」'
      },
      initialVitals: { hr: 108, bpSys: 152, bpDia: 94, spo2: 97, temp: 36.7, stability: 46, status: 'critical' },
      recoveredVitals: { hr: 76, bpSys: 124, bpDia: 76, spo2: 99, temp: 36.6, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '尿の回数・泡立ち・過去の健診結果を聞く',
          speaker: '患者（山本さん）',
          text: '「5年前の健診で『血糖値が高い』と言われていたのに放置してしまいました。最近はおしっこの泡が全然消えず、夜も何度もトイレに行きます。」',
          clue: '長期未治療の高血糖 ＋ 持続する尿の泡立ち（タンパク尿の典型サイン！）'
        },
        {
          id: 'h2', icon: '🩺', label: 'むくみと脱水サインを診察',
          speaker: '身体診察所見',
          text: '口の中が乾いている（浸透圧利尿による脱水）一方、下肢に強い圧痕性浮腫（血しょうタンパク質喪失によるむくみ）あり。',
          clue: '糸球体のフィルター障害（タンパク漏出）＋ 細尿管グルコース再吸収限界超過の両方を疑う！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🧪', label: '血液・尿の精密成分比較（プリントNo.6・7方式）',
          keyTest: true,
          summary: '血糖値 3.8 mg/mL（380 mg/dL・超異常高値！）／ 尿中グルコース（＋＋＋）／ 尿中タンパク質（＋＋）！！',
          detail: '①高血糖すぎて細尿管のグルコース再吸収の限界（約300mg/分）を超え尿に漏出（高知大グラフのb曲線）！②さらに高血糖で傷んだ糸球体の網目から、本来ろ過されない「タンパク質」まで漏れている！',
          barData: [
            { label: '血糖値 (血しょう)', pct: 95, val: '3.8 mg/mL (超異常↑↑)', alert: true },
            { label: '尿中グルコース', pct: 86, val: '強陽性 (再吸収限界超過!)', alert: true },
            { label: '尿中タンパク質', pct: 78, val: '陽性 (糸球体フィルター障害!)', alert: true }
          ]
        },
        {
          id: 't2', icon: '🔬', label: '腎機能クリアランス（原尿生成能）評価',
          keyTest: true,
          summary: '1日原尿生成量が正常（約180L）から低下傾向・強い脱水合併 → 体液と等しい浸透圧の安全な点滴が急務！',
          detail: '赤血球が破裂（溶血）も収縮もしない「等張液（0.9％生理食塩水）」で安全に体液量を補正する必要がある！',
          barData: [
            { label: '腎ろ過機能維持率', pct: 48, val: '低下傾向 ↓ (要保護)', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '尿糖と尿タンパクの同時出現から、山本さんの腎臓（ネフロン）で起きている異常を診断せよ！',
      diagnoses: [
        {
          text: '糖尿病性腎症（細尿管のグルコース再吸収限界の超過 ＋ 糸球体フィルター障害によるタンパク尿）',
          correct: true,
          feedback: 'パーフェクトな総合診断！！健康なヒトでは「タンパク質＝糸球体でろ過されない」「グルコース＝細尿管で100%再吸収」のためどちらも尿に出ません。両方出たことで糸球体と細尿管両方の異変を完璧に見抜きました！'
        },
        {
          text: 'イヌリンを飲みすぎたことによる無害な生理現象',
          correct: false,
          feedback: 'イヌリンは尿に出ますが、今回は血糖 3.8 mg/mL の異常高血糖に加え、尿中グルコースと尿中タンパク質の両方が陽性です！'
        },
        {
          text: '尿素が細尿管で100%再吸収されたことによる尿素不足',
          correct: false,
          feedback: '尿素は細尿管で一部（約44％）が再吸収されるものの、半分以上が老廃物として濃縮排出されます。異常なのはグルコースの再吸収限界超過と糸球体からのタンパク漏出です！'
        },
        {
          text: '集合管で水分が100%再吸収された無尿症',
          correct: false,
          feedback: '頻尿・多尿と脱水があり、さらに尿糖とタンパク尿が陽性です！'
        }
      ],
      treatmentPrompt: '赤血球を溶血させずに脱水を安全に補正し、高血糖とネフロン障害を治療する最適プロトコルを実行せよ！',
      treatments: [
        {
          text: '💧 生理食塩水（体液と浸透圧が等しい等張液：約0.9％NaCl）で安全に補液 ＋ 血糖管理・腎保護治療',
          correct: true,
          actionLabel: '等張液（0.9％生理食塩水）の安全補液 ＆ 血糖・腎保護プロトコル実行中…',
          feedback: '最高レベルのホメオスタシス医療！！体液と等張な生理食塩水なら赤血球が収縮も溶血もせず安全に補液でき、血糖を下げて細尿管のグルコース再吸収限界内へ戻すことで大切なネフロンを守り抜きました！'
        },
        {
          text: '🚰 純粋な蒸留水（低張液：0％NaCl）を静脈から一気に点滴して脱水を治す',
          correct: false,
          feedback: '超危険！！蒸留水（極端な低張液）を血管へ入れると、赤血球に水が流入して膨張・破裂（溶血）を起こし命に関わります！点滴は必ず「等張液」！'
        },
        {
          text: '🧂 10％の高張食塩水を大量点滴して尿を濃くする',
          correct: false,
          feedback: '危険！！高張液を点滴すると赤血球や細胞から水が奪われて収縮し、脱水と高血圧が致命的に悪化します！'
        },
        {
          text: '🍬 高濃度ブドウ糖液を追加点滴して尿のグルコースを増やす',
          correct: false,
          feedback: '厳禁！！すでに血糖 3.8 mg/mL で細尿管の再吸収限界を大きく超えています！'
        }
      ],
      conferenceNote: '【プリント No.6・No.7 総合：ネフロン・再吸収限界・浸透圧と溶血】健康ならタンパク質は糸球体でろ過されず、グルコースは細尿管で100%再吸収されます（ただし高知大入試グラフのように高血糖で再吸収能力の上限を超えると尿に出ます！）。また点滴では赤血球が収縮（高張）も膨張・溶血（低張）も起こさない「等張液（約0.9%生理食塩水）」を使うのが絶対の鉄則です！'
    }
  ];

  let sim = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanup() {
    if (sim) {
      if (sim.ecgRaf) cancelAnimationFrame(sim.ecgRaf);
      if (sim.scanTimer) clearTimeout(sim.scanTimer);
      sim = null;
    }
  }

  function renderPatientSVG(kind, mood, size) {
    const sz = size || 124;
    const isOk = mood === 'recovered';
    const isWarn = mood === 'distressed';
    const bgMap = {
      anemia: isOk ? '#e3f7ef' : '#e0f2fe',
      clot:   isOk ? '#e3f7ef' : '#fee2e2',
      heart:  isOk ? '#e3f7ef' : '#f3e8ff',
      circ:   isOk ? '#e3f7ef' : '#ede9fe',
      co:     isOk ? '#e3f7ef' : '#ffedd5',
      kidney: isOk ? '#e3f7ef' : '#fef3c7'
    };
    const hairMap = {
      anemia: '#3b271c', clot: '#2f241c', heart: '#64748b',
      circ: '#2b2b36', co: '#332924', kidney: '#4a4744'
    };
    const shirtMap = {
      anemia: '#f472b6', clot: '#3b82f6', heart: '#65a30d',
      circ: '#2563eb', co: '#f59e0b', kidney: '#0d9488'
    };
    const bg = bgMap[kind] || '#f5efe6';
    const hair = hairMap[kind] || '#3c2f24';
    const shirt = shirtMap[kind] || '#5ea3d0';

    const longHair = kind === 'anemia'
      ? '<path d="M28 56 C24 84 26 106 34 114 L86 114 C94 106 96 84 92 56 Z" fill="' + hair + '" stroke="#3c2f24" stroke-width="2.2"/>'
      : '';
    const eyes = isOk
      ? '<path d="M44 62 Q48 56 52 62" fill="none" stroke="#3c2f24" stroke-width="2.8" stroke-linecap="round"/>'
        + '<path d="M68 62 Q72 56 76 62" fill="none" stroke="#3c2f24" stroke-width="2.8" stroke-linecap="round"/>'
      : (isWarn
        ? '<path d="M43 58 L53 62 L43 65" fill="none" stroke="#3c2f24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M77 58 L67 62 L77 65" fill="none" stroke="#3c2f24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<circle cx="48" cy="61" r="3" fill="#3c2f24"/><circle cx="72" cy="61" r="3" fill="#3c2f24"/>');

    const mouth = isOk
      ? '<path d="M51 74 Q60 83 69 74" fill="none" stroke="#c95550" stroke-width="2.8" stroke-linecap="round"/>'
      : (isWarn
        ? '<path d="M52 78 Q60 72 68 78" fill="none" stroke="' + (kind === 'circ' ? '#6366f1' : '#3c2f24') + '" stroke-width="2.8" stroke-linecap="round"/>'
        : '<path d="M53 76 Q60 74 67 76" fill="none" stroke="#3c2f24" stroke-width="2.4" stroke-linecap="round"/>');

    const skinColor = (!isOk && kind === 'anemia') ? '#fef3e7'
      : ((!isOk && kind === 'co') ? '#fecaca' : '#fde2c8');

    let symptomOverlay = '';
    if (!isOk) {
      symptomOverlay += '<path d="M88 46 Q92 54 88 58 Q84 54 88 46 Z" fill="#60a5fa" stroke="#2563eb" stroke-width="1.4"/>';
      const iconMap = { anemia: '💫', clot: '✈️', heart: '⚡', circ: '🫀', co: '🔥', kidney: '💧' };
      symptomOverlay += '<text x="92" y="34" font-size="16">' + (iconMap[kind] || '🩺') + '</text>';
    } else {
      symptomOverlay += '<text x="16" y="30" font-size="15">✨</text><text x="92" y="30" font-size="15">✨</text>';
    }

    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 120 120" class="clinic-patient-svg" aria-label="患者イラスト">'
      + '<circle cx="60" cy="60" r="56" fill="' + bg + '" stroke="#d4b48c" stroke-width="3"/>'
      + longHair
      + '<path d="M24 116 C28 92 42 86 60 86 C78 86 92 92 96 116 Z" fill="' + shirt + '" stroke="#3c2f24" stroke-width="2.4"/>'
      + '<path d="M51 86 L60 98 L69 86" fill="#fffdf8" stroke="#3c2f24" stroke-width="1.8"/>'
      + '<rect x="53" y="78" width="14" height="12" rx="5" fill="' + skinColor + '" stroke="#3c2f24" stroke-width="2"/>'
      + '<ellipse cx="60" cy="60" rx="26" ry="27" fill="' + skinColor + '" stroke="#3c2f24" stroke-width="2.5"/>'
      + '<path d="M33 56 C33 32 87 32 87 56 C80 45 70 43 60 44 C49 43 40 46 33 56 Z" fill="' + hair + '" stroke="#3c2f24" stroke-width="2.2"/>'
      + (isOk ? '<ellipse cx="42" cy="70" rx="5" ry="3" fill="#fca5a5" opacity="0.65"/><ellipse cx="78" cy="70" rx="5" ry="3" fill="#fca5a5" opacity="0.65"/>' : '')
      + eyes + mouth + symptomOverlay + '</svg>';
  }

  function startEcgLoop() {
    if (!sim) return;
    if (sim.ecgRaf) cancelAnimationFrame(sim.ecgRaf);

    const drawFrame = function (ts) {
      if (!sim) return;
      const canvas = document.getElementById('clinicEcgCanvas');
      if (!canvas) {
        sim.ecgRaf = requestAnimationFrame(drawFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const v = sim.vitals;

      ctx.fillStyle = '#071422';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = v.status === 'critical' ? 'rgba(239, 68, 68, 0.16)' : 'rgba(52, 211, 153, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 20) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 16) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const bpm = Math.max(32, Math.min(165, v.hr || 75));
      const beatPeriodPx = Math.max(54, Math.min(240, (60 / bpm) * 115));
      const scrollPx = (ts * 0.095) % beatPeriodPx;
      const midY = h * 0.56;
      const amp = v.status === 'critical' ? h * 0.36 : h * 0.32;

      const waveColor = v.status === 'critical' ? '#f87171' : (v.status === 'warning' ? '#fbbf24' : '#34d399');
      const glowColor = v.status === 'critical' ? 'rgba(248, 113, 113, 0.45)' : (v.status === 'warning' ? 'rgba(251, 191, 36, 0.4)' : 'rgba(52, 211, 153, 0.45)');

      const ecgSample = function (phase) {
        if (phase > 0.10 && phase < 0.18) return -0.16 * Math.sin(((phase - 0.10) / 0.08) * Math.PI);
        if (phase >= 0.22 && phase < 0.25) return 0.18 * ((phase - 0.22) / 0.03);
        if (phase >= 0.25 && phase < 0.29) return 0.18 - 1.18 * ((phase - 0.25) / 0.04);
        if (phase >= 0.29 && phase < 0.33) return -1.0 + 1.32 * ((phase - 0.29) / 0.04);
        if (phase >= 0.33 && phase < 0.36) return 0.32 * (1 - (phase - 0.33) / 0.03);
        if (phase > 0.44 && phase < 0.58) return -0.26 * Math.sin(((phase - 0.44) / 0.14) * Math.PI);
        return 0;
      };

      ctx.save();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const phase = ((x + scrollPx) % beatPeriodPx) / beatPeriodPx;
        const y = midY + ecgSample(phase) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const phase = ((x + scrollPx) % beatPeriodPx) / beatPeriodPx;
        const y = midY + ecgSample(phase) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const headX = (ts * 0.14) % w;
      const headPhase = ((headX + scrollPx) % beatPeriodPx) / beatPeriodPx;
      const headY = midY + ecgSample(headPhase) * amp;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = waveColor;
      ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
      ctx.fillText('II  ECG LIVE', 8, 13);

      sim.ecgRaf = requestAnimationFrame(drawFrame);
    };
    sim.ecgRaf = requestAnimationFrame(drawFrame);
  }

  function openMenu() {
    if (window.FujimiApp && window.FujimiApp.isClinicUnlocked && !window.FujimiApp.isClinicUnlocked()) {
      if (window.playTone) window.playTone('ng');
      if (window.goLobby) window.goLobby();
      return;
    }
    cleanup();
    if (window.FujimiApp && window.FujimiApp.stopOtherModes) window.FujimiApp.stopOtherModes('clinic');
    if (window.playTone) window.playTone('tap');
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('clinic');

    const state = window.FujimiApp.state;
    const clinicBest = state.clinicBest || {};
    const clearedCount = CLINICAL_CASES.filter(function (c) { return !!clinicBest[c.id]; }).length;

    const cardsHtml = CLINICAL_CASES.map(function (c) {
      const best = clinicBest[c.id];
      const rankHtml = best
        ? '<span class="rank-badge rank-' + esc(best.rank) + '">' + esc(best.rank) + '</span>'
        : '<span class="rank-badge rank-none">未診察</span>';
      return '<div class="clinic-case-card ' + (best ? 'is-cleared' : '') + '">'
        + '<div class="clinic-case-top">'
        + '<div class="clinic-case-avatar">' + renderPatientSVG(c.patient.avatarKind, best ? 'recovered' : 'distressed', 72) + '</div>'
        + '<div style="flex:1;min-width:0;">'
        + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">'
        + '<span class="clinic-case-no">' + esc(c.no) + '</span>'
        + '<span class="clinic-urgency-pill">' + esc(c.urgency) + '</span>'
        + '<span style="font-size:11px;font-weight:900;color:var(--amber-dark);">' + esc(c.difficulty) + '</span>'
        + '</div>'
        + '<h3 class="clinic-case-title">' + esc(c.title) + '</h3>'
        + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">患者：' + esc(c.patient.name) + '（' + esc(c.patient.age) + '）</div>'
        + '</div>'
        + rankHtml
        + '</div>'
        + '<div class="clinic-case-foot">'
        + '<span style="font-size:11.5px;font-weight:800;color:var(--oak-dark);">プリント No.' + c.dept + ' 関連症例' + (best ? ' ／ 最高 ' + best.score + '点' : '') + '</span>'
        + '<button class="btn btn-coral btn-sm" onclick="FujimiClinic.startCase(\'' + c.id + '\')">🩺 診察室へ入る →</button>'
        + '</div>'
        + '</div>';
    }).join('');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);">🏥 富士見中高附属病院 ／ 本格ホメオスタシス臨床シミュレーション</div>'
      + '<h2 style="margin:2px 0 0;font-size:20px;font-weight:900;color:var(--ink);">🩺 ふじじか先生と行く！本番臨床実習！（クリア ' + clearedCount + ' / ' + CLINICAL_CASES.length + ' 症例）</h2>'
      + '</div>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'
      + '<div class="sensei-bar">'
      + '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(56) + '</div>'
      + window.FujimiArt.getFujijikaHTML('happy', 56)
      + '</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);line-height:1.55;">'
      + '<strong style="color:var(--coral-dark);">ふじじか指導医：</strong>「ここは実際の患者さんを <strong>①問診・診察 → ②検査オーダー → ③鑑別診断 → ④緊急治療</strong> の流れで救う本格シミュレーションだよ！リアルタイム心電図モニターと電子カルテを見ながら、体内環境と恒常性の知識で命を救おう！」'
      + '</div>'
      + '</div>'
      + '<div class="clinic-case-grid">' + cardsHtml + '</div>'
      + '</div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startCase(caseId) {
    if (window.FujimiApp && window.FujimiApp.isClinicUnlocked && !window.FujimiApp.isClinicUnlocked()) {
      if (window.playTone) window.playTone('ng');
      if (window.goLobby) window.goLobby();
      return;
    }
    cleanup();
    const c = CLINICAL_CASES.find(function (x) { return x.id === caseId; }) || CLINICAL_CASES[0];
    if (window.playTone) window.playTone('fanfare');
    if (window.FujimiAudio) {
      window.FujimiAudio.playSceneBgm(c.initialVitals.status === 'critical' ? 'er' : 'battle');
    }

    const shuffleArr = function (list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    };

    sim = {
      c: c,
      step: 1,
      vitals: Object.assign({}, c.initialVitals),
      doneInterviews: {},
      doneTests: {},
      clues: [],
      log: [
        { speaker: '🚑 救急受付・電子カルテ', text: c.patient.name + 'さん（' + c.patient.age + '）が診察室へ搬入されました。まずは問診・身体診察で手がかりを集めましょう！', kind: 'sys' },
        { speaker: '🗣 患者の訴え（主訴）', text: c.patient.chiefComplaint, kind: 'patient' }
      ],
      scanningLabel: null,
      diagChoices: shuffleArr(c.diagnoses),
      treatChoices: shuffleArr(c.treatments),
      diagWrongIdx: {},
      treatWrongIdx: {},
      diagSolved: false,
      treatSolved: false,
      mistakes: 0,
      alertMsg: null,
      alertType: 'ng',
      flashRed: false,
      treatingAnim: false,
      resultData: null,
      ecgRaf: null,
      scanTimer: null
    };

    renderSim();
    startEcgLoop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function doInterview(interviewId) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    const item = sim.c.interviews.find(function (x) { return x.id === interviewId; });
    if (!item || sim.doneInterviews[interviewId]) return;
    sim.doneInterviews[interviewId] = true;
    sim.clues.push(item.clue);
    sim.log.push({ speaker: item.icon + ' ' + item.speaker, text: item.text, kind: 'info' });
    sim.alertMsg = null;
    if (window.playTone) window.playTone('ok');
    renderSim();
  }

  function goToStep(stepNum) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    if (stepNum === 2 && Object.keys(sim.doneInterviews).length === 0) {
      if (window.playTone) window.playTone('ng');
      sim.alertMsg = 'まずは最低1つ「問診・身体診察」を行って患者さんの状態を確認しましょう！';
      sim.alertType = 'ng';
      renderSim();
      return;
    }
    if (stepNum === 3 && Object.keys(sim.doneTests).length === 0) {
      if (window.playTone) window.playTone('ng');
      sim.alertMsg = 'まずは最低1つ「臨床検査」をオーダーして客観的なデータを確認しましょう！';
      sim.alertType = 'ng';
      renderSim();
      return;
    }
    sim.step = stepNum;
    sim.alertMsg = null;
    if (window.playTone) window.playTone('tap');
    renderSim();
  }

  function orderTest(testId) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    const item = sim.c.tests.find(function (x) { return x.id === testId; });
    if (!item || sim.doneTests[testId]) return;

    sim.scanningLabel = item.icon + ' ' + item.label + ' を緊急解析中…';
    sim.alertMsg = null;
    if (window.playTone) window.playTone('drop');
    renderSim();

    sim.scanTimer = setTimeout(function () {
      if (!sim) return;
      sim.scanningLabel = null;
      sim.doneTests[testId] = true;
      sim.clues.push('【検査】' + item.summary);
      sim.log.push({
        speaker: item.icon + ' 検査結果：' + item.label,
        text: item.summary + ' ―― ' + item.detail,
        kind: 'lab'
      });
      if (window.playTone) window.playTone('ok');
      renderSim();
    }, 520);
  }

  function pickDiagnosis(idx) {
    if (!sim || sim.diagSolved || sim.treatingAnim) return;
    const ch = sim.diagChoices[idx];
    if (!ch || sim.diagWrongIdx[idx]) return;

    if (ch.correct) {
      sim.diagSolved = true;
      sim.alertMsg = '📋 鑑別診断 確定！ ―― ' + ch.feedback;
      sim.alertType = 'ok';
      sim.log.push({ speaker: '✅ 鑑別診断 確定', text: ch.text, kind: 'ok' });
      if (window.playTone) window.playTone('crit');
      renderSim();
    } else {
      sim.mistakes += 1;
      sim.diagWrongIdx[idx] = true;
      sim.flashRed = true;
      sim.vitals.stability = Math.max(18, sim.vitals.stability - 10);
      sim.alertMsg = '⚠️ 再考しよう！ ―― ' + ch.feedback;
      sim.alertType = 'ng';
      if (window.playTone) window.playTone('ng');
      renderSim();
      setTimeout(function () { if (sim) { sim.flashRed = false; } }, 450);
    }
  }

  function pickTreatment(idx) {
    if (!sim || sim.treatSolved || sim.treatingAnim) return;
    const ch = sim.treatChoices[idx];
    if (!ch || sim.treatWrongIdx[idx]) return;

    if (ch.correct) {
      sim.treatSolved = true;
      sim.treatingAnim = true;
      sim.scanningLabel = '🩺 ' + (ch.actionLabel || '治療プロトコルを実行中…');
      sim.alertMsg = null;
      if (window.playTone) window.playTone('heal');
      renderSim();

      sim.scanTimer = setTimeout(function () {
        if (!sim) return;
        sim.treatingAnim = false;
        sim.scanningLabel = null;
        sim.vitals = Object.assign({}, sim.c.recoveredVitals);
        sim.step = 5;
        sim.log.push({ speaker: '💊 治療成功！', text: ch.feedback, kind: 'ok' });
        sim.log.push({ speaker: '😊 ' + sim.c.patient.name + 'さん', text: sim.c.patient.recoveredLine, kind: 'patient' });
        completeCase(ch.feedback);
      }, 900);
    } else {
      sim.mistakes += 1;
      sim.treatWrongIdx[idx] = true;
      sim.flashRed = true;
      sim.vitals.stability = Math.max(12, sim.vitals.stability - 15);
      sim.vitals.status = 'critical';
      sim.alertMsg = '🚨 指導医ストップ！処置を再選択してください ―― ' + ch.feedback;
      sim.alertType = 'ng';
      if (window.playTone) window.playTone('heartbeat');
      renderSim();
      setTimeout(function () { if (sim) { sim.flashRed = false; } }, 450);
    }
  }

  function completeCase(treatFeedback) {
    if (!sim) return;
    const c = sim.c;
    const state = window.FujimiApp.state;
    const keyTestsTotal = c.tests.filter(function (t) { return t.keyTest; }).length;
    const keyTestsDone = c.tests.filter(function (t) { return t.keyTest && sim.doneTests[t.id]; }).length;
    const thoroughBonus = (Object.keys(sim.doneInterviews).length >= 2 && keyTestsDone >= keyTestsTotal) ? 10 : 0;
    const score = Math.max(40, Math.min(100, 90 + thoroughBonus - sim.mistakes * 15));
    const rank = score >= 95 ? 'S' : (score >= 80 ? 'A' : (score >= 65 ? 'B' : 'C'));

    const prevBest = state.clinicBest && state.clinicBest[c.id];
    const isFirstClear = !prevBest;
    const rankOrder = { C: 1, B: 2, A: 3, S: 4 };
    if (!state.clinicBest) state.clinicBest = {};
    if (!prevBest || score > prevBest.score || (rankOrder[rank] > rankOrder[prevBest.rank])) {
      state.clinicBest[c.id] = { rank: rank, score: score };
    }

    const diffBonus = c.difficulty === '★★★' ? 45 : (c.difficulty === '★★☆' ? 20 : 0);
    const coinGain = (rank === 'S' ? 140 : (rank === 'A' ? 110 : 80)) + diffBonus + (isFirstClear ? 50 : 0);
    state.coins = (state.coins || 0) + coinGain;
    state.totalAnswered += 2;
    state.totalCorrect += Math.max(0, 2 - Math.min(2, sim.mistakes));
    window.FujimiApp.recordDeptStat(c.dept, sim.mistakes === 0);

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'clinic',
        title: '🩺 ' + c.no + ' ' + c.patient.name + 'さん',
        detail: '評価 ' + score + '点（ミス' + sim.mistakes + '回）' + (isFirstClear ? '・初救命!' : ''),
        rank: rank,
        coins: coinGain
      });
    } else {
      window.FujimiApp.saveState();
    }

    if (window.playTone) window.playTone('bossDefeat');
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');

    sim.resultData = {
      score: score,
      rank: rank,
      coinGain: coinGain,
      isFirstClear: isFirstClear,
      treatFeedback: treatFeedback
    };
    renderSim();
  }

  function renderSim() {
    if (!sim) return;
    const app = document.getElementById('app');
    if (!app) return;

    const c = sim.c;
    const v = sim.vitals;
    const mood = sim.step === 5 ? 'recovered' : (v.status === 'critical' ? 'distressed' : 'treating');
    const statusLabel = v.status === 'critical' ? '🚨 危篤・緊急対応要' : (v.status === 'warning' ? '⚠️ 要注意・観察中' : '✅ バイタル安定');
    const statusCls = 'status-' + v.status;

    const stepsMeta = [
      { n: 1, label: '1. 問診・診察' },
      { n: 2, label: '2. 臨床検査' },
      { n: 3, label: '3. 鑑別診断' },
      { n: 4, label: '4. 治療実行' }
    ];
    const stepBarHtml = '<div class="clinic-step-bar">' + stepsMeta.map(function (s) {
      const cls = sim.step === s.n ? 'active' : (sim.step > s.n ? 'done' : '');
      const clickable = (sim.step < 5 && s.n <= Math.max(sim.step, 2) && !(s.n === 4 && !sim.diagSolved))
        ? ' onclick="FujimiClinic.goToStep(' + s.n + ')"'
        : '';
      return '<button class="clinic-step-pill ' + cls + '"' + clickable + '>'
        + (sim.step > s.n ? '✓ ' : '') + s.label + '</button>';
    }).join('') + '</div>';

    const monitorHtml = ''
      + '<div class="clinic-monitor ' + statusCls + (sim.flashRed ? ' monitor-alarm' : '') + '">'
      + '<div class="clinic-monitor-top">'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<span class="clinic-case-badge">' + esc(c.no) + '</span>'
      + '<strong style="color:#f8fafc;font-size:13.5px;">' + esc(c.patient.name) + '（' + esc(c.patient.age) + '）</strong>'
      + '</div>'
      + '<span class="clinic-status-chip ' + statusCls + '">' + statusLabel + '</span>'
      + '</div>'
      + '<div class="clinic-monitor-body">'
      + '<div class="clinic-ecg-wrap">'
      + '<canvas id="clinicEcgCanvas" width="380" height="72"></canvas>'
      + '<div class="clinic-stab-row">'
      + '<span>患者安定度</span>'
      + '<div class="clinic-stab-track"><div class="clinic-stab-fill ' + statusCls + '" style="width:' + v.stability + '%;"></div></div>'
      + '<strong>' + v.stability + '%</strong>'
      + '</div>'
      + '</div>'
      + '<div class="clinic-vitals-grid">'
      + '<div class="vital-cell"><span class="vital-k">HR 心拍</span><strong class="vital-v ' + (v.hr >= 110 || v.hr <= 50 ? 'v-alert' : 'v-ok') + '">' + v.hr + '</strong><span class="vital-u">bpm</span></div>'
      + '<div class="vital-cell"><span class="vital-k">BP 血圧</span><strong class="vital-v ' + (v.bpSys < 90 || v.bpSys > 140 ? 'v-alert' : 'v-ok') + '">' + v.bpSys + '/' + v.bpDia + '</strong><span class="vital-u">mmHg</span></div>'
      + '<div class="vital-cell"><span class="vital-k">SpO2</span><strong class="vital-v ' + (v.spo2 < 94 ? 'v-alert' : 'v-sky') + '">' + v.spo2 + '%</strong><span class="vital-u">酸素</span></div>'
      + '<div class="vital-cell"><span class="vital-k">BT 体温</span><strong class="vital-v ' + (v.temp >= 37.8 ? 'v-warn' : 'v-ok') + '">' + v.temp.toFixed(1) + '</strong><span class="vital-u">℃</span></div>'
      + '</div>'
      + '</div>'
      + '</div>';

    const latestLogs = sim.log.slice(-5);
    const logHtml = latestLogs.map(function (entry) {
      return '<div class="clinic-log-entry kind-' + entry.kind + '">'
        + '<div class="clinic-log-sp">' + esc(entry.speaker) + '</div>'
        + '<div class="clinic-log-tx">' + esc(entry.text) + '</div>'
        + '</div>';
    }).join('');

    const cluesHtml = sim.clues.length > 0
      ? '<div class="clinic-clues-box">'
        + '<div style="font-size:11px;font-weight:900;color:var(--oak-dark);margin-bottom:4px;">📌 電子カルテ重要所見（' + sim.clues.length + '件）</div>'
        + sim.clues.map(function (cl) { return '<div class="clinic-clue-item">・' + esc(cl) + '</div>'; }).join('')
        + '</div>'
      : '';

    const completedTestObjs = c.tests.filter(function (t) { return !!sim.doneTests[t.id]; });
    const labBarsHtml = completedTestObjs.length > 0
      ? '<div class="clinic-lab-bars">'
        + '<div style="font-size:11.5px;font-weight:900;color:var(--sky-dark);margin-bottom:6px;">📊 臨床検査データパネル</div>'
        + completedTestObjs.map(function (t) {
            return (t.barData || []).map(function (b) {
              return '<div class="lab-bar-row">'
                + '<span class="lab-bar-label">' + esc(b.label) + '</span>'
                + '<div class="lab-bar-track"><div class="lab-bar-fill ' + (b.alert ? 'is-alert' : 'is-normal') + '" style="width:' + b.pct + '%;"></div></div>'
                + '<span class="lab-bar-val ' + (b.alert ? 'is-alert' : '') + '">' + esc(b.val) + '</span>'
                + '</div>';
            }).join('');
          }).join('')
        + '</div>'
      : '';

    const scanHtml = sim.scanningLabel
      ? '<div class="clinic-scan-box pop-in">'
        + '<div style="font-size:14px;font-weight:900;color:var(--sky-dark);margin-bottom:8px;">' + esc(sim.scanningLabel) + '</div>'
        + '<div class="clinic-scan-track"><div class="clinic-scan-bar"></div></div>'
        + '</div>'
      : '';

    const alertHtml = sim.alertMsg
      ? '<div class="explain-box ' + sim.alertType + '" style="margin:10px 0;">'
        + '<div class="explain-body" style="font-weight:800;">' + esc(sim.alertMsg) + '</div>'
        + '</div>'
      : '';

    let actionHtml = '';
    if (sim.scanningLabel) {
      actionHtml = scanHtml;
    } else if (sim.step === 1) {
      const doneCnt = Object.keys(sim.doneInterviews).length;
      actionHtml = ''
        + '<div class="clinic-deck-head">🩺 STEP 1：問診 ＆ 身体診察</div>'
        + '<div class="clinic-cmd-grid">'
        + c.interviews.map(function (it) {
            const done = !!sim.doneInterviews[it.id];
            return '<button class="clinic-cmd-btn ' + (done ? 'is-done' : '') + '" onclick="FujimiClinic.doInterview(\'' + it.id + '\')" ' + (done ? 'disabled' : '') + '>'
              + '<span class="clinic-cmd-icon">' + it.icon + '</span>'
              + '<span class="clinic-cmd-label">' + esc(it.label) + '</span>'
              + '<span class="clinic-cmd-state">' + (done ? '✓ 聴取済' : '実行する') + '</span>'
              + '</button>';
          }).join('')
        + '</div>'
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-sky btn-lg" onclick="FujimiClinic.goToStep(2)" ' + (doneCnt === 0 ? 'disabled' : '') + '>🔬 STEP 2：臨床検査オーダーへ進む →</button>'
        + '</div>';
    } else if (sim.step === 2) {
      const doneTestsCnt = Object.keys(sim.doneTests).length;
      actionHtml = ''
        + '<div class="clinic-deck-head">🔬 STEP 2：臨床検査オーダー</div>'
        + '<div class="clinic-cmd-grid">'
        + c.tests.map(function (t) {
            const done = !!sim.doneTests[t.id];
            return '<button class="clinic-cmd-btn cmd-lab ' + (done ? 'is-done' : '') + '" onclick="FujimiClinic.orderTest(\'' + t.id + '\')" ' + (done ? 'disabled' : '') + '>'
              + '<span class="clinic-cmd-icon">' + t.icon + '</span>'
              + '<span class="clinic-cmd-label">' + esc(t.label) + '</span>'
              + '<span class="clinic-cmd-state">' + (done ? '✓ 結果済' : '検査オーダー') + '</span>'
              + '</button>';
          }).join('')
        + '</div>'
        + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;">'
        + '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.goToStep(1)">← 問診に戻る</button>'
        + '<button class="btn btn-amber btn-lg" onclick="FujimiClinic.goToStep(3)" ' + (doneTestsCnt === 0 ? 'disabled' : '') + '>📋 STEP 3：鑑別診断を確定する →</button>'
        + '</div>';
    } else if (sim.step === 3) {
      const letters = ['A', 'B', 'C', 'D'];
      actionHtml = ''
        + '<div class="clinic-deck-head">📋 STEP 3：鑑別診断（Diagnosis）</div>'
        + '<div class="q-text" style="font-size:15.5px;margin-bottom:10px;">' + esc(c.diagnosisPrompt) + '</div>'
        + '<div class="stack-sm">'
        + sim.diagChoices.map(function (ch, idx) {
            let cls = 'choice-btn';
            let mark = '';
            if (sim.diagSolved && ch.correct) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
            else if (sim.diagWrongIdx[idx]) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
            else if (sim.diagSolved) { cls += ' dimmed'; }
            const disabled = sim.diagSolved || !!sim.diagWrongIdx[idx];
            return '<button class="' + cls + '" ' + (disabled ? 'disabled' : 'onclick="FujimiClinic.pickDiagnosis(' + idx + ')"') + '>'
              + '<span class="choice-letter">' + letters[idx] + '</span>'
              + '<span class="choice-text">' + esc(ch.text) + '</span>' + mark + '</button>';
          }).join('')
        + '</div>'
        + (sim.diagSolved && window.FujimiWrongReasons
          ? window.FujimiWrongReasons.renderBreakdownHTML(sim.diagChoices.map(function (ch, idx) {
              return { label: letters[idx], text: ch.text, isCorrect: !!ch.correct, isPicked: !!sim.diagWrongIdx[idx], reason: ch.feedback };
            }), { compact: true })
          : '')
        + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;">'
        + (!sim.diagSolved ? '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.goToStep(2)">← 検査を追加する</button>' : '<span></span>')
        + (sim.diagSolved ? '<button class="btn btn-coral btn-lg pop-in" onclick="FujimiClinic.goToStep(4)">💉 STEP 4：治療プロトコルへ進む →</button>' : '')
        + '</div>';
    } else if (sim.step === 4) {
      const letters = ['A', 'B', 'C', 'D'];
      actionHtml = ''
        + '<div class="clinic-deck-head">💉 STEP 4：緊急治療・処置プロトコル（Treatment）</div>'
        + '<div class="q-text" style="font-size:15.5px;margin-bottom:10px;">' + esc(c.treatmentPrompt) + '</div>'
        + '<div class="stack-sm">'
        + sim.treatChoices.map(function (ch, idx) {
            let cls = 'choice-btn';
            let mark = '';
            if (sim.treatWrongIdx[idx]) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
            const disabled = !!sim.treatWrongIdx[idx];
            return '<button class="' + cls + '" ' + (disabled ? 'disabled' : 'onclick="FujimiClinic.pickTreatment(' + idx + ')"') + '>'
              + '<span class="choice-letter">' + letters[idx] + '</span>'
              + '<span class="choice-text">' + esc(ch.text) + '</span>' + mark + '</button>';
          }).join('')
        + '</div>';
    } else if (sim.step === 5 && sim.resultData) {
      const r = sim.resultData;
      const currIdx = CLINICAL_CASES.findIndex(function (x) { return x.id === c.id; });
      const nextCase = CLINICAL_CASES[(currIdx + 1) % CLINICAL_CASES.length];
      actionHtml = ''
        + '<div class="clinic-conference-card pop-in">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<div style="display:flex;align-items:center;gap:10px;">'
        + '<span class="rank-badge rank-' + r.rank + '" style="width:48px;height:48px;font-size:24px;">' + r.rank + '</span>'
        + '<div>'
        + '<div style="font-size:12px;font-weight:900;color:var(--mint-dark);">🎉 患者救命・診療完了！</div>'
        + '<div style="font-size:19px;font-weight:900;color:var(--ink);">臨床評価スコア ' + r.score + ' / 100 点</div>'
        + '</div>'
        + '</div>'
        + '<span class="coin-pill">🪙 報酬 +' + r.coinGain + ' HM' + (r.isFirstClear ? '（初クリア+50込）' : '') + '</span>'
        + '</div>'
        + '<div class="explain-box ok" style="margin:8px 0 12px;">'
        + '<div class="explain-head">🩺 ふじじか指導医の臨床カンファレンス解説</div>'
        + '<div class="explain-body">' + esc(c.conferenceNote) + '</div>'
        + (window.FujimiWrongReasons && Array.isArray(sim.treatChoices)
          ? window.FujimiWrongReasons.renderBreakdownHTML(sim.treatChoices.map(function (ch, idx) {
              return { label: ['A', 'B', 'C', 'D'][idx] || '', text: ch.text, isCorrect: !!ch.correct, isPicked: !!sim.treatWrongIdx[idx], reason: ch.feedback };
            }), { compact: true })
          : '')
        + '</div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiClinic.startCase(\'' + nextCase.id + '\')">次の症例へ（' + esc(nextCase.no) + '）→</button>'
        + '<button class="btn btn-sky" onclick="FujimiClinic.openMenu()">症例一覧へ</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
        + '</div>'
        + '</div>';
    }

    app.innerHTML = ''
      + '<div class="chart-card pop-in clinic-shell">'
      + '<div class="quiz-header" style="margin-bottom:10px;">'
      + '<div>'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--coral-dark);">🏥 ふじじか先生と行く！本番臨床実習！ ／ ' + esc(c.no) + '</div>'
      + '<div style="font-size:16.5px;font-weight:900;color:var(--ink);">' + esc(c.title) + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + c.dept + ')">📖 プリントNo.' + c.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.openMenu()">症例一覧</button>'
      + '</div>'
      + '</div>'
      + stepBarHtml
      + monitorHtml
      + '<div class="clinic-room-grid">'
      + '<div class="clinic-patient-stage">'
      + '<div class="clinic-portrait-wrap">' + renderPatientSVG(c.patient.avatarKind, mood, 118) + '</div>'
      + '<div class="clinic-doctor-duo">'
      + '<div class="avatar-medallion avatar-medallion-sm" title="担当実習医（あなた）">' + window.FujimiAvatar.render(48, { moodOverride: sim.step === 5 ? 'sparkle' : 'smile' }) + '</div>'
      + '<div style="font-size:11px;font-weight:900;color:var(--oak-dark);line-height:1.3;">担当医：あなた<br><span style="color:var(--mint-dark);">指導医：ふじじか先生</span></div>'
      + '</div>'
      + cluesHtml
      + '</div>'
      + '<div class="clinic-chart-col">'
      + '<div class="clinic-log-panel">'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);margin-bottom:6px;">💻 電子カルテ ＆ 診察ログ</div>'
      + logHtml
      + '</div>'
      + labBarsHtml
      + '</div>'
      + '</div>'
      + alertHtml
      + '<div class="clinic-action-deck">' + actionHtml + '</div>'
      + '</div>';
  }

  window.FujimiClinic = {
    CASES: CLINICAL_CASES,
    openMenu: openMenu,
    startCase: startCase,
    doInterview: doInterview,
    orderTest: orderTest,
    goToStep: goToStep,
    pickDiagnosis: pickDiagnosis,
    pickTreatment: pickTreatment,
    cleanup: cleanup,
    isActive: function () { return !!(sim && !sim.resultData); }
  };
})();
