window.TABI_CATEGORIES = [
  {
    id: 'airport',
    name: '공항·교통',
    shortName: '공항·교통',
    icon: '✈️',
    color: '#2563EB',
    desc: '입국심사, 수하물, 지하철·버스·택시, 길 묻기'
  },
  {
    id: 'hotel',
    name: '호텔·숙소',
    shortName: '호텔',
    icon: '🏨',
    color: '#7C3AED',
    desc: '체크인·아웃, 짐 보관, 객실 요청'
  },
  {
    id: 'restaurant',
    name: '식당·카페',
    shortName: '식당·카페',
    icon: '🍜',
    color: '#D97706',
    desc: '웨이팅, 인원수, 주문, 알레르기, 계산'
  },
  {
    id: 'izakaya',
    name: '이자카야·술집',
    shortName: '이자카야',
    icon: '🍺',
    color: '#DC2626',
    desc: '오토시, 생맥주·하이볼, 추가 주문, 계산'
  },
  {
    id: 'shopping',
    name: '쇼핑·편의점',
    shortName: '쇼핑·편의점',
    icon: '🛍️',
    color: '#059669',
    desc: '면세, 사이즈, 봉투·데우기, 결제'
  },
  {
    id: 'emergency',
    name: '긴급·약국·기본',
    shortName: '긴급·기본',
    icon: '🆘',
    color: '#E11D48',
    desc: '기본 인사, 약국 증상, 분실물, 도움 요청'
  }
];

window.TABI_PHRASES = [
  // ==================== 공항·교통 (airport) ====================
  {
    id: 'ap-01', cat: 'airport', type: 'phrase', must: true,
    ko: '관광하러 왔습니다.',
    koRead: '칸코데 키마시타',
    jp: '観光で来ました。',
    kana: 'かんこうできました。',
    tip: '입국심사에서 방문 목적을 물어볼 때 가장 많이 쓰는 표현입니다.'
  },
  {
    id: 'ap-02', cat: 'airport', type: 'phrase', must: true,
    ko: '3박 4일 머무를 예정입니다.',
    koRead: '산파쿠 욧카 타이자이 시마스',
    jp: '3泊4日滞在します。',
    kana: 'さんぱくよっかたいざいします。',
    tip: '2박3일: 니하쿠 밋카 / 4박5일: 욘하쿠 이츠카 / 5박6일: 고하쿠 무이카'
  },
  {
    id: 'ap-03', cat: 'airport', type: 'phrase', must: false,
    ko: '이 호텔에 묵습니다.',
    koRead: '코노 호테루니 토마리마스',
    jp: 'このホテルに泊まります。',
    kana: 'このほてるにとまります。',
    tip: '호텔 예약 바우처를 보여주며 말하면 바로 통합니다.'
  },
  {
    id: 'ap-04', cat: 'airport', type: 'phrase', must: false,
    ko: '제 수하물이 나오지 않았어요.',
    koRead: '니모츠가 데테 키마센',
    jp: '荷物が出てきません。',
    kana: 'にもつがでてきません。',
    tip: '수하물 분실 카운터에서 수하물 표(Baggage Tag)와 함께 보여주세요.'
  },
  {
    id: 'ap-05', cat: 'airport', type: 'phrase', must: true,
    ko: '시내로 가는 전철은 어디서 타나요?',
    koRead: '시나이 유키노 덴샤와 도코데 노리마스카',
    jp: '市内行きの電車はどこで乗りますか？',
    kana: 'しないゆきのでんしゃはどこでのりますか？',
    tip: '목적지 역 이름 + 行き(유키)로 바꿔 쓸 수 있어요. 예: 渋谷行き(시부야 유키)'
  },
  {
    id: 'ap-06', cat: 'airport', type: 'phrase', must: true,
    ko: '이 전철은 신주쿠에 가나요?',
    koRead: '코노 덴샤와 신주쿠니 이키마스카',
    jp: 'この電車は新宿に行きますか？',
    kana: 'このでんしゃはしんじゅくにいきますか？',
    tip: '신주쿠 자리에 가려는 역 이름을 넣으세요. (우메다, 난바, 하카타 등)'
  },
  {
    id: 'ap-07', cat: 'airport', type: 'phrase', must: true,
    ko: '스이카(교통카드)를 충전하고 싶어요.',
    koRead: '스이카오 차지 시타이데스',
    jp: 'Suicaをチャージしたいです。',
    kana: 'すいかをちゃーじしたいです。',
    tip: '일본에서는 교통카드 충전을 "チャージ(차지)"라고 합니다.'
  },
  {
    id: 'ap-08', cat: 'airport', type: 'phrase', must: false,
    ko: '이 역까지 표 한 장 주세요.',
    koRead: '코노 에키마데 킷푸 이치마이 구다사이',
    jp: 'この駅まで切符を1枚ください。',
    kana: 'このえきまできっぷをいちまいください。',
    tip: '구글맵 화면을 가리키며 말하면 역무원이 바로 발권해 줍니다.'
  },
  {
    id: 'ap-09', cat: 'airport', type: 'phrase', must: true,
    ko: '여기까지 가 주세요. (택시)',
    koRead: '코코마데 오네가이시마스',
    jp: 'ここまでお願いします。',
    kana: 'ここまでおねがいします。',
    tip: '일본어 주소나 구글맵 화면을 택시 기사님께 보여주며 말하세요.'
  },
  {
    id: 'ap-10', cat: 'airport', type: 'phrase', must: false,
    ko: '여기서 내려 주세요.',
    koRead: '코코데 오로시테 구다사이',
    jp: 'ここで降ろしてください。',
    kana: 'ここでおろしてください。',
    tip: '일본 택시 문은 자동문이므로 직접 열거나 닫지 말고 기다리세요.'
  },
  {
    id: 'ap-11', cat: 'airport', type: 'phrase', must: true,
    ko: '실례지만, 여기가 어디인가요?',
    koRead: '스미마센, 코코와 도코데스카',
    jp: 'すみません、ここはどこですか？',
    kana: 'すみません、ここはどこですか？',
    tip: '지도를 보여주며 길을 물을 때 유용합니다.'
  },
  {
    id: 'ap-12', cat: 'airport', type: 'phrase', must: true,
    ko: '출구가 어느 쪽인가요?',
    koRead: '데구치와 도치라데스카',
    jp: '出口はどちらですか？',
    kana: 'でぐちはどちらですか？',
    tip: '큰 환승역(신주쿠, 도쿄, 우메다 등)에서 출구 찾을 때 필수입니다.'
  },
  {
    id: 'ap-13', cat: 'airport', type: 'phrase', must: false,
    ko: '코인라커는 어디에 있나요?',
    koRead: '코인롯카와 도코니 아리마스카',
    jp: 'コインロッカーはどこにありますか？',
    kana: 'こいんろっかーはどこにありますか？',
    tip: '체크아웃 후 큰 캐리어를 맡길 때 역 내 코인라커를 찾아보세요.'
  },
  {
    id: 'ap-14', cat: 'airport', type: 'phrase', must: false,
    ko: '어디서 갈아타야 하나요?',
    koRead: '도코데 노리카에레바 이이데스카',
    jp: 'どこで乗り換えればいいですか？',
    kana: 'どこでのりかえればいいですか？',
    tip: '乗り換え(노리카에)는 환승을 뜻합니다.'
  },
  {
    id: 'ap-15', cat: 'airport', type: 'phrase', must: false,
    ko: '걸어서 몇 분 정도 걸리나요?',
    koRead: '아루이테 난푼 구라이 카카리마스카',
    jp: '歩いて何分くらいかかりますか？',
    kana: 'あるいてなんぷんくらいかかりますか？',
    tip: '택시를 탈지 걸어갈지 결정할 때 물어보세요.'
  },
  {
    id: 'ap-16', cat: 'airport', type: 'phrase', must: false,
    ko: '리무진 버스 정류장은 어디인가요?',
    koRead: '리무진 바스 노리바와 도코데스카',
    jp: 'リムジンバス乗り場はどこですか？',
    kana: 'りむじんばすのりばはどこですか？',
    tip: '乗り場(노리바)는 승강장·타는 곳이라는 뜻입니다.'
  },
  {
    id: 'ap-17', cat: 'airport', type: 'phrase', must: false,
    ko: '창가 자리로 부탁드립니다.',
    koRead: '마도가와노 세키데 오네가이시마스',
    jp: '窓側の席でお願いします。',
    kana: 'まどがわのせきでおねがいします。',
    tip: '복도 쪽 자리는 通路側(츠로가와)입니다.'
  },
  {
    id: 'ap-18', cat: 'airport', type: 'phrase', must: false,
    ko: '잠시 내릴게요! (만석 전철)',
    koRead: '스미마센, 오리마스',
    jp: 'すみません、降ります！',
    kana: 'すみません、おります！',
    tip: '출퇴근 시간 만원 전철에서 내릴 때 소리 내어 말하면 길을 비켜줍니다.'
  },
  {
    id: 'ap-19', cat: 'airport', type: 'phrase', must: false,
    ko: '신칸센 지정석으로 부탁해요.',
    koRead: '시테이세키데 오네가이시마스',
    jp: '指定席でお願いします。',
    kana: 'していせきでおねがいします。',
    tip: '자유석은 自由席(지유세키)입니다.'
  },
  {
    id: 'ap-20', cat: 'airport', type: 'phrase', must: false,
    ko: '공항까지 얼마나 걸리나요?',
    koRead: '쿠코마데 도노구라이 카카리마스카',
    jp: '空港までどのくらいかかりますか？',
    kana: 'くうこうまでどのくらいかかりますか？',
    tip: '귀국 날 택시나 버스 이동 시간을 확인할 때 씁니다.'
  },

  // 공항·교통 단어
  { id: 'ap-w1', cat: 'airport', type: 'word', must: true, ko: '출구 / 입구', koRead: '데구치 / 이리구치', jp: '出口 / 入口', kana: 'でぐち / いりぐち' },
  { id: 'ap-w2', cat: 'airport', type: 'word', must: true, ko: '환승', koRead: '노리카에', jp: '乗り換え', kana: 'のりかえ' },
  { id: 'ap-w3', cat: 'airport', type: 'word', must: true, ko: '개찰구', koRead: '카이사츠구치', jp: '改札口', kana: 'かいさつぐち' },
  { id: 'ap-w4', cat: 'airport', type: 'word', must: true, ko: '승강장 (타는 곳)', koRead: '노리바 / 호무', jp: '乗り場 / ホーム', kana: 'のりば / ほーむ' },
  { id: 'ap-w5', cat: 'airport', type: 'word', must: false, ko: '편도 / 왕복', koRead: '카타미치 / 오후쿠', jp: '片道 / 往復', kana: 'かたみち / おうふく' },
  { id: 'ap-w6', cat: 'airport', type: 'word', must: false, ko: '보통 / 급행 / 특급', koRead: '후츠 / 큐코 / 톳큐', jp: '普通 / 急行 / 特急', kana: 'ふつう / きゅうこう / とっきゅう' },
  { id: 'ap-w7', cat: 'airport', type: 'word', must: false, ko: '막차 / 첫차', koRead: '슈덴 / 시하츠', jp: '終電 / 始発', kana: 'しゅうでん / しはつ' },
  { id: 'ap-w8', cat: 'airport', type: 'word', must: false, ko: '여권 / 탑승권', koRead: '파스포토 / 토조켄', jp: 'パスポート / 搭乗券', kana: 'ぱすぽーと / とうじょうけん' },
  { id: 'ap-w9', cat: 'airport', type: 'word', must: false, ko: '수하물 / 짐', koRead: '니모츠', jp: '荷物', kana: 'にもつ' },
  { id: 'ap-w10', cat: 'airport', type: 'word', must: false, ko: '세관 / 입국심사', koRead: '제이칸 / 뉴코쿠 신사', jp: '税関 / 入国審査', kana: 'ぜいかん / にゅうこくしんさ' },
  { id: 'ap-w11', cat: 'airport', type: 'word', must: false, ko: '동쪽·서쪽·남쪽·북쪽 출구', koRead: '히가시구치·니시구치·미나미구치·키타구치', jp: '東口・西口・南口・北口', kana: 'ひがしぐち・にしぐち・みなみぐち・きたぐち' },
  { id: 'ap-w12', cat: 'airport', type: 'word', must: false, ko: '정산기 (요금 부족 시)', koRead: '세이산키', jp: '精算機', kana: 'せいさんき', tip: '개찰구에서 잔액이 부족할 때 노란색 精算機에서 충전·정산합니다.' },

  // ==================== 호텔·숙소 (hotel) ====================
  {
    id: 'ht-01', cat: 'hotel', type: 'phrase', must: true,
    ko: '체크인 부탁드립니다.',
    koRead: '쳇쿠인 오네가이시마스',
    jp: 'チェックインをお願いします。',
    kana: 'ちぇっくいんをおねがいします。',
    tip: '여권을 함께 건네면 바로 진행됩니다.'
  },
  {
    id: 'ht-02', cat: 'hotel', type: 'phrase', must: true,
    ko: '김OO 이름으로 예약했습니다.',
    koRead: '키무데 요야쿠 시마시타',
    jp: 'キムで予約しました。',
    kana: 'きむでよやくしました。',
    tip: '영문 여권 성(Last Name)으로 말하면 빠릅니다.'
  },
  {
    id: 'ht-03', cat: 'hotel', type: 'phrase', must: true,
    ko: '체크인 전에 짐을 맡길 수 있나요?',
    koRead: '쳇쿠인 마에니 니모츠오 아즈케라레마스카',
    jp: 'チェックイン前に荷物を預けられますか？',
    kana: 'ちぇっくいんまえににもつをあずけられますか？',
    tip: '체크아웃 후 맡길 때는 チェックアウト後(고)로 바꾸면 됩니다.'
  },
  {
    id: 'ht-04', cat: 'hotel', type: 'phrase', must: true,
    ko: '체크아웃 후에도 짐을 맡길 수 있나요?',
    koRead: '쳇쿠아우토 고모 니모츠오 아즈케라레마스카',
    jp: 'チェックアウト後も荷物を預けられますか？',
    kana: 'ちぇっくあうとごもにもつをあずけられますか？',
    tip: '보관증(번호표)을 받으면 꼭 사진을 찍어 두세요.'
  },
  {
    id: 'ht-05', cat: 'hotel', type: 'phrase', must: true,
    ko: '체크아웃 부탁드립니다.',
    koRead: '쳇쿠아우토 오네가이시마스',
    jp: 'チェックアウトをお願いします。',
    kana: 'ちぇっくあうとをおねがいします。',
    tip: '일본 비즈니스 호텔은 체크아웃 시간이 10시~11시로 빠른 편이니 확인하세요.'
  },
  {
    id: 'ht-06', cat: 'hotel', type: 'phrase', must: false,
    ko: '금연실로 부탁드립니다.',
    koRead: '킨엔시츠데 오네가이시마스',
    jp: '禁煙室でお願いします。',
    kana: 'きんえんしつでおねがいします。',
    tip: '흡연실은 喫煙室(키츠엔시츠)입니다.'
  },
  {
    id: 'ht-07', cat: 'hotel', type: 'phrase', must: false,
    ko: '와이파이 비밀번호가 뭔가요?',
    koRead: '와이파이노 파스와도와 난데스카',
    jp: 'Wi-Fiのパスワードは何ですか？',
    kana: 'わいふぁいのぱすわーどはなんですか？',
    tip: '보통 객실 TV 화면이나 카드키 봉투에 적혀 있습니다.'
  },
  {
    id: 'ht-08', cat: 'hotel', type: 'phrase', must: true,
    ko: '수건 좀 더 받을 수 있을까요?',
    koRead: '타오루오 모 스코시 이타다케마스카',
    jp: 'タオルをもう少しいただけますか？',
    kana: 'たおるをもうすこしいただけますか？',
    tip: '목욕 수건은 バスタオル(바스타오루), 세면 수건은 フェイスタオル(페이스타오루).'
  },
  {
    id: 'ht-09', cat: 'hotel', type: 'phrase', must: false,
    ko: '조식은 몇 시부터 몇 시까지인가요?',
    koRead: '초쇼쿠와 난지카라 난지마데데스카',
    jp: '朝食は何時から何時までですか？',
    kana: 'ちょうしょくはなんじからなんじまでですか？',
    tip: '조식 쿠폰(朝食券)이 필요한지 확인하세요.'
  },
  {
    id: 'ht-10', cat: 'hotel', type: 'phrase', must: false,
    ko: '방 청소는 안 해주셔도 됩니다.',
    koRead: '오헤야노 소지와 이리마센',
    jp: 'お部屋の掃除はいりません。',
    kana: 'おへやのそうじはいりません。',
    tip: '수건만 문 앞에 걸어 달라고 할 때는 タオルだけお願いします(타오루다케 오네가이시마스).'
  },
  {
    id: 'ht-11', cat: 'hotel', type: 'phrase', must: false,
    ko: '카드키를 방 안에 두고 나왔어요.',
    koRead: '카도키오 헤야노 나카니 와스레마시타',
    jp: 'カードキーを部屋の中に忘れました。',
    kana: 'かーどきーをへやのなかにわすれました。',
    tip: '프런트에서 여권이나 성함을 확인한 뒤 재발급해 줍니다.'
  },
  {
    id: 'ht-12', cat: 'hotel', type: 'phrase', must: false,
    ko: '에어컨(난방)이 작동하지 않아요.',
    koRead: '에아콘가 우고키마센',
    jp: 'エアコンが動きません。',
    kana: 'えあこんがうごきません。',
    tip: '뜨거운 물이 안 나올 때는 お湯が出ません(오유가 데마센).'
  },
  {
    id: 'ht-13', cat: 'hotel', type: 'phrase', must: false,
    ko: '택시를 불러 주실 수 있나요?',
    koRead: '타쿠시오 욘데 이타다케마스카',
    jp: 'タクシーを呼んでいただけますか？',
    kana: 'たくしーをよんでいただけますか？',
    tip: '비 오는 날이나 짐이 많을 때 프런트에 요청하면 편리합니다.'
  },
  {
    id: 'ht-14', cat: 'hotel', type: 'phrase', must: false,
    ko: '변환 플러그(돼지코)를 빌릴 수 있나요?',
    koRead: '헨칸 푸라구오 카리라레마스카',
    jp: '変換プラグを借りられますか？',
    kana: 'へんかんぷらぐをかりられますか？',
    tip: '충전기는 充電器(주덴키), 우산은 傘(카사)입니다.'
  },
  {
    id: 'ht-15', cat: 'hotel', type: 'phrase', must: false,
    ko: '제빙기(얼음)는 몇 층에 있나요?',
    koRead: '세이효키와 난카이니 아리마스카',
    jp: '製氷機は何階にありますか？',
    kana: 'せいひょうきはなんかいにありますか？',
    tip: '일본 호텔 복도에는 무료 제빙기와 전자레인지(電子レンジ)가 있는 경우가 많아요.'
  },
  {
    id: 'ht-16', cat: 'hotel', type: 'phrase', must: false,
    ko: '대욕장은 몇 시까지 이용할 수 있나요?',
    koRead: '다이요쿠조와 난지마데 츠카에마스카',
    jp: '大浴場は何時まで使えますか？',
    kana: 'だいよくじょうはなんじまでつかえますか？',
    tip: '온천/대욕장 이용 시 객실 수건을 챙겨 가야 하는 곳이 많습니다.'
  },

  // 호텔 단어
  { id: 'ht-w1', cat: 'hotel', type: 'word', must: true, ko: '프런트 / 로비', koRead: '후론토 / 로비', jp: 'フロント / ロビー', kana: 'ふろんと / ろびー' },
  { id: 'ht-w2', cat: 'hotel', type: 'word', must: true, ko: '금연 / 흡연', koRead: '킨엔 / 키츠엔', jp: '禁煙 / 喫煙', kana: 'きんえん / きつえん' },
  { id: 'ht-w3', cat: 'hotel', type: 'word', must: false, ko: '어메니티 (칫솔·면도기 등)', koRead: '아메니티', jp: 'アメニティ', kana: 'あめにてぃ', tip: '최근 일본 호텔은 로비에서 필요한 어메니티를 직접 챙겨가는 경우가 많아요.' },
  { id: 'ht-w4', cat: 'hotel', type: 'word', must: false, ko: '수건 / 실내복', koRead: '타오루 / 파자마', jp: 'タオル / パジャマ', kana: 'たおる / ぱじゃま' },
  { id: 'ht-w5', cat: 'hotel', type: 'word', must: false, ko: '드라이기 / 가습기', koRead: '도라이야 / 카시츠키', jp: 'ドライヤー / 加湿器', kana: 'どらいやー / かしつき' },
  { id: 'ht-w6', cat: 'hotel', type: 'word', must: false, ko: '전자레인지 / 제빙기', koRead: '덴시렌지 / 세이효키', jp: '電子レンジ / 製氷機', kana: 'でんしれんじ / せいひょうき' },
  { id: 'ht-w7', cat: 'hotel', type: 'word', must: false, ko: '코인세탁기', koRead: '코인 란도리', jp: 'コインランドリー', kana: 'こいんらんどりー' },
  { id: 'ht-w8', cat: 'hotel', type: 'word', must: false, ko: '숙박세 (현장 결제)', koRead: '슈쿠하쿠제이', jp: '宿泊税', kana: 'しゅくはくぜい', tip: '도쿄·오사카·교토·후쿠오카 등은 체크인 시 1박 100~500엔 별도 부과될 수 있어요.' },
  { id: 'ht-w9', cat: 'hotel', type: 'word', must: false, ko: '예약 확인서', koRead: '요야쿠 카쿠닌쇼', jp: '予約確認書', kana: 'よやくかくにんしょ' },
  { id: 'ht-w10', cat: 'hotel', type: 'word', must: false, ko: '조식 / 석식', koRead: '초쇼쿠 / 유쇼쿠', jp: '朝食 / 夕食', kana: 'ちょうしょく / ゆうしょく' },

  // ==================== 식당·카페 (restaurant) ====================
  {
    id: 'rs-01', cat: 'restaurant', type: 'phrase', must: true,
    ko: '두 명입니다. (자리 있나요?)',
    koRead: '후타리데스',
    jp: '2人です。',
    kana: 'ふたりです。',
    tip: '1명: 히토리 / 2명: 후타리 / 3명: 산닌 / 4명: 요닌 / 5명: 고닌 — 손가락과 함께 말하세요!'
  },
  {
    id: 'rs-02', cat: 'restaurant', type: 'phrase', must: true,
    ko: '저기요! (직원 부를 때)',
    koRead: '스미마센!',
    jp: 'すみません！',
    kana: 'すみません！',
    tip: '식당·이자카야에서 주문하거나 계산할 때 가장 먼저 외치는 만능 표현입니다.'
  },
  {
    id: 'rs-03', cat: 'restaurant', type: 'phrase', must: true,
    ko: '한국어 메뉴판이 있나요?',
    koRead: '칸코쿠고노 메뉴와 아리마스카',
    jp: '韓国語のメニューはありますか？',
    kana: 'かんこくごのめにゅーはありますか？',
    tip: '없다면 영어 메뉴(英語のメニュー, 에이고노 메뉴)나 사진 메뉴(写真付き, 샤신츠키)를 요청해 보세요.'
  },
  {
    id: 'rs-04', cat: 'restaurant', type: 'phrase', must: true,
    ko: '이거 하나 주세요.',
    koRead: '코레 히토츠 구다사이',
    jp: 'これ、1つください。',
    kana: 'これ、ひとつください。',
    tip: '메뉴판을 손가락으로 가리키며! 2개: 후타츠 / 3개: 밋츠 / 4개: 욧츠'
  },
  {
    id: 'rs-05', cat: 'restaurant', type: 'phrase', must: true,
    ko: '추천 메뉴가 뭔가요?',
    koRead: '오스스메와 난데스카',
    jp: 'おすすめは何ですか？',
    kana: 'おすすめはなんですか？',
    tip: '고민될 때 "인기 1위가 뭐예요?" → 一番人気は何ですか？(이치반 닌키와 난데스카)'
  },
  {
    id: 'rs-06', cat: 'restaurant', type: 'phrase', must: true,
    ko: '계산 부탁드립니다.',
    koRead: '오카이케 오네가이시마스',
    jp: 'お会計お願いします。',
    kana: 'おかいけいおねがいします。',
    tip: '일본 식당은 테이블에서 계산서를 챙겨 입구 카운터로 가거나, 자리에 앉아 카운터를 부릅니다.'
  },
  {
    id: 'rs-07', cat: 'restaurant', type: 'phrase', must: true,
    ko: '물 한 잔 주세요.',
    koRead: '오미즈 구다사이',
    jp: 'お水ください。',
    kana: 'おみずください。',
    tip: '카페·식당에서 얼음 빼고 달라고 할 때: 氷なしで(코오리 나시데).'
  },
  {
    id: 'rs-08', cat: 'restaurant', type: 'phrase', must: false,
    ko: '얼음 빼고 주세요.',
    koRead: '코오리 나시데 오네가이시마스',
    jp: '氷なしでお願いします。',
    kana: 'こおりなしでおねがいします。',
    tip: '얼음 적게: 氷少なめで(코오리 스쿠나메데).'
  },
  {
    id: 'rs-09', cat: 'restaurant', type: 'phrase', must: true,
    ko: '파(고수/와사비) 빼고 주세요.',
    koRead: '네기 누키데 오네가이시마스',
    jp: 'ネギ抜きでお願いします。',
    kana: 'ねぎぬきでおねがいします。',
    tip: '재료명 + 抜きで(누키데)! 고수: パクチー(파쿠치) / 와사비: わさび / 양파: 玉ねぎ(타마네기)'
  },
  {
    id: 'rs-10', cat: 'restaurant', type: 'phrase', must: true,
    ko: '새우(견과류) 알레르기가 있어요.',
    koRead: '에비노 아레루기가 아리마스',
    jp: 'エビのアレルギーがあります。',
    kana: 'えびのあれるぎーがあります。',
    tip: '달걀: 卵(타마고) / 우유: 牛乳(규뉴) / 밀: 小麦(코무기) / 땅콩: ピーナッツ(피낫츠) / 게: カニ(카니)'
  },
  {
    id: 'rs-11', cat: 'restaurant', type: 'phrase', must: false,
    ko: '얼마나 기다려야 하나요?',
    koRead: '도노구라이 마치마스카',
    jp: 'どのくらい待ちますか？',
    kana: 'どのくらいまちますか？',
    tip: '유명 맛집 웨이팅 줄 서기 전에 물어보세요.'
  },
  {
    id: 'rs-12', cat: 'restaurant', type: 'phrase', must: false,
    ko: '예약 없이도 들어갈 수 있나요?',
    koRead: '요야쿠 나시데모 하이레마스카',
    jp: '予約なしでも入れますか？',
    kana: 'よやくなしでもはいれますか？',
    tip: '인기 식당 문 앞에서 확인하기 좋은 표현입니다.'
  },
  {
    id: 'rs-13', cat: 'restaurant', type: 'phrase', must: true,
    ko: '포장(테이크아웃) 해 주세요.',
    koRead: '테이쿠아우토데 오네가이시마스',
    jp: 'テイクアウトでお願いします。',
    kana: 'ていくあうとでおねがいします。',
    tip: '매장에서 먹고 갈 때는 店内(텐나이) 또는 ここで食べます(코코데 타베마스). 포장 시 세율이 8%로 낮아져요!'
  },
  {
    id: 'rs-14', cat: 'restaurant', type: 'phrase', must: false,
    ko: '따로 계산해 주세요. (각자 계산)',
    koRead: '베츠베츠데 오네가이시마스',
    jp: '別々でお願いします。',
    kana: 'べつべつでおねがいします。',
    tip: '한꺼번에 계산할 때는 一緒に(잇쇼니)라고 합니다.'
  },
  {
    id: 'rs-15', cat: 'restaurant', type: 'phrase', must: false,
    ko: '신용카드 사용할 수 있나요?',
    koRead: '카도와 츠카에마스카',
    jp: 'カードは使えますか？',
    kana: 'かーどはつかえますか？',
    tip: '오래된 라멘집이나 로컬 식당은 현금만(現金のみ, 겐킨노미) 받는 곳이 있으니 꼭 확인하세요.'
  },
  {
    id: 'rs-16', cat: 'restaurant', type: 'phrase', must: false,
    ko: '앞접시 좀 주세요.',
    koRead: '토리자라 구다사이',
    jp: '取り皿ください。',
    kana: 'とりざらください。',
    tip: '젓가락: お箸(오하시) / 숟가락: スプーン(스푼) / 물수건: おしぼり(오시보리)'
  },
  {
    id: 'rs-17', cat: 'restaurant', type: 'phrase', must: false,
    ko: '화장실은 어디인가요?',
    koRead: '토이레와 도코데스카',
    jp: 'トイレはどこですか？',
    kana: 'といれはどこですか？',
    tip: '조금 더 정중하게는 お手洗い(오테아라이)라고 합니다.'
  },
  {
    id: 'rs-18', cat: 'restaurant', type: 'phrase', must: false,
    ko: '아이스 아메리카노 한 잔 주세요.',
    koRead: '아이스 아메리카노 히토츠 구다사이',
    jp: 'アイスアメリカーノを1つください。',
    kana: 'あいすあめりかーのをひとつください。',
    tip: '일본 카페에서는 아이스 커피를 보통 アイスコーヒー(아이스 코히), 따뜻한 건 ホット(홋토)라고 합니다.'
  },
  {
    id: 'rs-19', cat: 'restaurant', type: 'phrase', must: false,
    ko: '밥 적게 주세요. (양 조절)',
    koRead: '고한 스쿠나메데 오네가이시마스',
    jp: 'ご飯少なめでお願いします。',
    kana: 'ごはんすくなめでおねがいします。',
    tip: '곱빼기(대자)는 大盛り(오모리), 보통은 普通(후츠)입니다.'
  },
  {
    id: 'rs-20', cat: 'restaurant', type: 'phrase', must: false,
    ko: '잘 먹었습니다! 정말 맛있었습니다.',
    koRead: '고치소사마데시타! 오이시캇타데스',
    jp: 'ごちそうさまでした！美味しかったです。',
    kana: 'ごちそうさまでした！おいしかったです。',
    tip: '식당을 나올 때 한마디 건네면 직원들이 매우 좋아합니다.'
  },

  // 식당·카페 단어
  { id: 'rs-w1', cat: 'restaurant', type: 'word', must: true, ko: '포장 / 매장 식사', koRead: '모치카에리 / 텐나이', jp: '持ち帰り / 店内', kana: 'もちかえり / てんない' },
  { id: 'rs-w2', cat: 'restaurant', type: 'word', must: true, ko: '현금만 가능', koRead: '겐킨노미', jp: '現金のみ', kana: 'げんきんのみ', tip: '가게 입구에 이 글자가 있으면 카드 불가입니다.' },
  { id: 'rs-w3', cat: 'restaurant', type: 'word', must: true, ko: '만석 / 대기 명단(순번대기)', koRead: '만세키 / 준반마치', jp: '満席 / 順番待ち', kana: 'まんせき / じゅんばんまち' },
  { id: 'rs-w4', cat: 'restaurant', type: 'word', must: false, ko: '마지막 주문 (라스트오더)', koRead: '라스토 오다', jp: 'ラストオーダー (L.O.)', kana: 'らすとおーだー' },
  { id: 'rs-w5', cat: 'restaurant', type: 'word', must: false, ko: '곱빼기 / 보통 / 소자', koRead: '오모리 / 나미모리 / 쇼모리', jp: '大盛り / 並盛り / 小盛り', kana: 'おおもり / なみもり / こもり' },
  { id: 'rs-w6', cat: 'restaurant', type: 'word', must: false, ko: '정식 (세트 메뉴)', koRead: '테이쇼쿠', jp: '定食', kana: 'ていしょく' },
  { id: 'rs-w7', cat: 'restaurant', type: 'word', must: false, ko: '물수건 / 냅킨', koRead: '오시보리 / 나푸킨', jp: 'おしぼり / ナプキン', kana: 'おしぼり / なぷきん' },
  { id: 'rs-w8', cat: 'restaurant', type: 'word', must: false, ko: '식권 자판기', koRead: '숏켄키', jp: '食券機', kana: 'しょっけんき', tip: '라멘집·규동집에서 먼저 표를 뽑아 직원에게 건네는 기계입니다.' },
  { id: 'rs-w9', cat: 'restaurant', type: 'word', must: false, ko: '세금 포함 / 세금 별도', koRead: '제이코미 / 제이베츠', jp: '税込 / 税別', kana: 'ぜいこみ / ぜいべつ' },
  { id: 'rs-w10', cat: 'restaurant', type: 'word', must: false, ko: '품절 (매진)', koRead: '우리키레', jp: '売り切れ', kana: 'うりきれ' },

  // ==================== 이자카야·술집 (izakaya) ====================
  {
    id: 'iz-01', cat: 'izakaya', type: 'phrase', must: true,
    ko: '일단 생맥주 두 잔 주세요!',
    koRead: '토리아에즈 나마 후타츠 구다사이',
    jp: 'とりあえず生2つください！',
    kana: 'とりあえずなまふたつください！',
    tip: '일본 이자카야 국룰 첫 주문! "生(나마)"는 생맥주를 뜻합니다. 1잔은 ヒトツ(히토츠).'
  },
  {
    id: 'iz-02', cat: 'izakaya', type: 'phrase', must: true,
    ko: '하이볼 한 잔 주세요.',
    koRead: '하이보루 히토츠 구다사이',
    jp: 'ハイボール1つください。',
    kana: 'はいぼーるひとつください。',
    tip: '진하게: 濃いめ(코이메) / 메가 사이즈: メガハイボール(메가 하이보루)!'
  },
  {
    id: 'iz-03', cat: 'izakaya', type: 'phrase', must: true,
    ko: '레몬사와 한 잔 주세요.',
    koRead: '레몬사와 히토츠 구다사이',
    jp: 'レモンサワー1つください。',
    kana: 'れもんさわーひとつください。',
    tip: '달지 않은 생레몬사와는 生レモンサワー(나마 레몬사와)를 찾아보세요.'
  },
  {
    id: 'iz-04', cat: 'izakaya', type: 'phrase', must: true,
    ko: '같은 걸로 한 잔 더 주세요! (리필)',
    koRead: '오나지모노 오카와리 구다사이',
    jp: '同じものおかわりください。',
    kana: 'おなじものおかわりください。',
    tip: '빈 잔을 들어 보이며 "おかわり！(오카와리!)"만 말해도 바로 통합니다.'
  },
  {
    id: 'iz-05', cat: 'izakaya', type: 'phrase', must: true,
    ko: '소금구이로 할지 양념으로 할지? → 소금 / 양념으로요!',
    koRead: '시오데 / 타레데 오네가이시마스',
    jp: '塩で / タレでお願いします。',
    kana: 'しおで / たれでおねがいします。',
    tip: '야키토리(닭꼬치) 주문 시 직원이 "塩とタレどちらにしますか？"라고 꼭 물어봅니다! 반반은 半々で(한한데).'
  },
  {
    id: 'iz-06', cat: 'izakaya', type: 'phrase', must: true,
    ko: '모둠 꼬치 추천으로 주세요.',
    koRead: '야키토리 모리아와세 오마카세데 구다사이',
    jp: '焼き鳥の盛り合わせ、おまかせでください。',
    kana: 'やきとりのもりあわせ、おまかせでください。',
    tip: '부위 고르기 어려울 때 盛り合わせ(모리아와세 = 모둠)를 시키면 실패 없습니다.'
  },
  {
    id: 'iz-07', cat: 'izakaya', type: 'phrase', must: true,
    ko: '오늘 추천 안주가 뭔가요?',
    koRead: '쿄노 오스스메와 난데스카',
    jp: '今日のおすすめは何ですか？',
    kana: 'きょうのおすすめはなんですか？',
    tip: '벽에 손글씨로 붙어있는 메뉴가 보통 그날의 제철 추천 안주입니다.'
  },
  {
    id: 'iz-08', cat: 'izakaya', type: 'phrase', must: false,
    ko: '오토시(자릿세 기본안주)가 있나요?',
    koRead: '오토시와 아리마스카',
    jp: 'お通しはありますか？',
    kana: 'おとおしはありますか？',
    tip: '일본 이자카야는 1인당 300~500엔의 오토시(기본안주)가 자동 청구되는 곳이 일반적입니다.'
  },
  {
    id: 'iz-09', cat: 'izakaya', type: 'phrase', must: false,
    ko: '술을 못 마시는데 무알콜 음료 있나요?',
    koRead: '소후토 도린쿠와 아리마스카',
    jp: 'ソフトドリンクはありますか？',
    kana: 'そふとどりんくはありますか？',
    tip: '우롱차(ウーロン茶), 진저에일(ジンジャーエール), 논알콜 맥주(ノンアルコールビール)를 주문하세요.'
  },
  {
    id: 'iz-10', cat: 'izakaya', type: 'phrase', must: false,
    ko: '노미호다이(술 무제한) 되나요?',
    koRead: '노미호다이와 데키마스카',
    jp: '飲み放題はできますか？',
    kana: 'のみほうだいはできますか？',
    tip: '보통 90분~120분 제한이며, 1인당 안주 1~2개 필수 조건이 붙는 경우가 많습니다.'
  },
  {
    id: 'iz-11', cat: 'izakaya', type: 'phrase', must: false,
    ko: '사케(니혼슈) 차갑게 / 따뜻하게 주세요.',
    koRead: '레이슈데 / 아츠칸데 오네가이시마스',
    jp: '冷酒で / 熱燗でお願いします。',
    kana: 'れいしゅで / あつかんでおねがいします。',
    tip: '드라이한 맛: 辛口(카라쿠치) / 부드럽고 단맛: 甘口(아마쿠치).'
  },
  {
    id: 'iz-12', cat: 'izakaya', type: 'phrase', must: false,
    ko: '매실주(우메슈) 온더락 / 소다워터로 주세요.',
    koRead: '우메슈 롯쿠데 / 소다와리데 구다사이',
    jp: '梅酒、ロックで / ソーダ割りでください。',
    kana: 'うめしゅ、ろっくで / そーだわりでください。',
    tip: '소주(焼酎)나 우메슈 주문 시: 락(얼음)=ロック / 탄산수=ソーダ割り / 물=水割り(미즈와리) / 뜨거운물=お湯割り(오유와리).'
  },
  {
    id: 'iz-13', cat: 'izakaya', type: 'phrase', must: false,
    ko: '음식이 아직 안 나왔어요.',
    koRead: '마다 료리가 키테 이마센',
    jp: 'まだ料理が来ていません。',
    kana: 'まだりょうりがきていません。',
    tip: '바쁜 이자카야에서 주문이 누락됐는지 확인할 때 정중하게 말하세요.'
  },
  {
    id: 'iz-14', cat: 'izakaya', type: 'phrase', must: false,
    ko: '추가 주문할게요!',
    koRead: '츠이카 추몬 오네가이시마스',
    jp: '追加注文お願いします。',
    kana: 'ついかちゅうもんおねがいします。',
    tip: 'QR코드 주문이나 태블릿 주문 매장도 많습니다.'
  },
  {
    id: 'iz-15', cat: 'izakaya', type: 'phrase', must: false,
    ko: '금연석으로 부탁드려요.',
    koRead: '킨엔세키데 오네가이시마스',
    jp: '禁煙席でお願いします。',
    kana: 'きんえんせきでおねがいします。',
    tip: '로컬 이자카야는 실내 흡연 가능(喫煙可)한 곳도 있으니 미리 확인하세요.'
  },
  {
    id: 'iz-16', cat: 'izakaya', type: 'phrase', must: true,
    ko: '자리에서 계산할게요! (이자카야 계산)',
    koRead: '오카이케 오네가이시마스',
    jp: 'お会計お願いします。',
    kana: 'おかいけいおねがいします。',
    tip: '손가락으로 X자를 그리며 "오카이케 오네가이시마스" 하면 이자카야에서는 테이블 계산(テーブル会計)을 진행해 줍니다.'
  },
  {
    id: 'iz-17', cat: 'izakaya', type: 'phrase', must: false,
    ko: '건배! (짠!)',
    koRead: '칸파이!',
    jp: '乾杯！',
    kana: 'かんぱい！',
    tip: '모두 잔이 나올 때까지 기다렸다가 함께 乾杯! 하는 것이 일본 술자리 매너예요.'
  },
  {
    id: 'iz-18', cat: 'izakaya', type: 'phrase', must: false,
    ko: '영수증(명세서) 좀 보여주세요.',
    koRead: '레시토오 미세테 구다사이',
    jp: 'レシートを見せてください。',
    kana: 'れしーとをみせてください。',
    tip: '금액이 이상할 때 확인용으로 정중하게 요청할 수 있습니다.'
  },

  // 이자카야 단어
  { id: 'iz-w1', cat: 'izakaya', type: 'word', must: true, ko: '오토시 (기본안주/자릿세)', koRead: '오토시 / 오츠키다시', jp: 'お通し / お突き出し', kana: 'おとおし / おつきだし', tip: '관동에서는 お通し, 관서(오사카)에서는 突き出し라고 부릅니다.' },
  { id: 'iz-w2', cat: 'izakaya', type: 'word', must: true, ko: '생맥주 (중/소/메가)', koRead: '나마비루 (추/쇼/메가)', jp: '生ビール (中・小・メガ)', kana: 'なまびーる (ちゅう・しょう・めが)' },
  { id: 'iz-w3', cat: 'izakaya', type: 'word', must: true, ko: '술 무제한 / 음식 무제한', koRead: '노미호다이 / 타베호다이', jp: '飲み放題 / 食べ放題', kana: 'のみほうだい / たべほうだい' },
  { id: 'iz-w4', cat: 'izakaya', type: 'word', must: true, ko: '모둠 (모리아와세)', koRead: '모리아와세', jp: '盛り合わせ', kana: 'もりあわせ' },
  { id: 'iz-w5', cat: 'izakaya', type: 'word', must: false, ko: '카운터석 / 룸(개실)', koRead: '카운타세키 / 코시츠', jp: 'カウンター席 / 個室', kana: 'かうんたーせき / こしつ' },
  { id: 'iz-w6', cat: 'izakaya', type: 'word', must: false, ko: '다다미(좌식) / 호리고타츠', koRead: '자시키 / 호리고타츠', jp: '座敷 / 掘りごたつ', kana: 'ざしき / ほりごたつ', tip: '掘りごたつ는 바닥이 파여 있어 다리를 편하게 내릴 수 있는 좌식입니다.' },
  { id: 'iz-w7', cat: 'izakaya', type: 'word', must: false, ko: '원드링크제 (1인 1음료 필수)', koRead: '완 도린쿠세이', jp: 'ワンドリンク制', kana: 'わんどりんくせい' },
  { id: 'iz-w8', cat: 'izakaya', type: 'word', must: false, ko: '마무리 식사 (해장 메뉴)', koRead: '시메', jp: '〆 (締め)', kana: 'しめ', speakText: 'しめ', tip: '메뉴판 맨 아래 〆 코너에는 오차즈케, 야키오니기리, 미니라멘 등이 있어요.' },
  { id: 'iz-w9', cat: 'izakaya', type: 'word', must: false, ko: '소금 / 양념(타레)', koRead: '시오 / 타레', jp: '塩 / タレ', kana: 'しお / たれ' },
  { id: 'iz-w10', cat: 'izakaya', type: 'word', must: false, ko: '드라이한 맛 / 단맛 (사케)', koRead: '카라쿠치 / 아마쿠치', jp: '辛口 / 甘口', kana: 'からくち / あまくち' },

  // ==================== 쇼핑·편의점·드럭스토어 (shopping) ====================
  {
    id: 'sh-01', cat: 'shopping', type: 'phrase', must: true,
    ko: '면세(Tax-Free) 되나요?',
    koRead: '멘제이 데키마스카',
    jp: '免税できますか？',
    kana: 'めんぜいできますか？',
    tip: '세전 5,000엔 이상 구매 시 면세 대상이며 여권 실물이 필요합니다. (2026년 11월부터 매장 결제 후 출국 공항에서 환급받는 리펀드 방식 적용)'
  },
  {
    id: 'sh-02', cat: 'shopping', type: 'phrase', must: true,
    ko: '봉투 주세요.',
    koRead: '후쿠로 구다사이',
    jp: '袋ください。',
    kana: 'ふくろください。',
    tip: '편의점·마트에서 직원이 거의 100% "レジ袋ご利用ですか？(봉투 쓰시나요?)"라고 물어봅니다.'
  },
  {
    id: 'sh-02b', cat: 'shopping', type: 'phrase', must: true,
    ko: '봉투는 필요 없어요.',
    koRead: '후쿠로와 이리마센',
    jp: '袋はいりません。',
    kana: 'ふくろはいりません。',
    tip: '가볍게 손을 흔들며 "다이조부데스(괜찮아요)"라고 답해도 됩니다.'
  },
  {
    id: 'sh-03', cat: 'shopping', type: 'phrase', must: true,
    ko: '전자레인지에 데워 주세요. (편의점)',
    koRead: '아타타메테 구다사이',
    jp: '温めてください。',
    kana: 'あたためてください。',
    tip: '도시락·삼각김밥 계산 시 직원이 "温めますか？(데워드릴까요?)"라고 물으면 "하이, 오네가이시마스!"'
  },
  {
    id: 'sh-04', cat: 'shopping', type: 'phrase', must: true,
    ko: '카드로 결제할게요.',
    koRead: '카도데 오네가이시마스',
    jp: 'カードでお願いします。',
    kana: 'かーどでおねがいします。',
    tip: '교통카드(스이카/이코카) 결제: スイカで(스이카데) / 현금: 現金で(겐킨데).'
  },
  {
    id: 'sh-05', cat: 'shopping', type: 'phrase', must: true,
    ko: '이거 얼마인가요?',
    koRead: '코레 이쿠라데스카',
    jp: 'これ、いくらですか？',
    kana: 'これ、いくらですか？',
    tip: '세금 포함 가격(税込)인지 별도 가격(税抜)인지 확인하세요.'
  },
  {
    id: 'sh-06', cat: 'shopping', type: 'phrase', must: true,
    ko: '입어(신어) 봐도 될까요?',
    koRead: '시차쿠 시테모 이이데스카',
    jp: '試着してもいいですか？',
    kana: 'しちゃくしてもいいですか？',
    tip: '신발을 신어볼 때는 履いてみてもいいですか？(하이테 미테모 이이데스카)도 좋아요.'
  },
  {
    id: 'sh-07', cat: 'shopping', type: 'phrase', must: true,
    ko: '다른 사이즈(색상) 있나요?',
    koRead: '호카노 사이즈(이로) 아리마스카',
    jp: '他のサイズ(色)はありますか？',
    kana: 'ほかのさいず(いろ)はありますか？',
    tip: '좀 더 큰 것: もう少し大きいの(모 스코시 오키이노) / 작은 것: 小さいの(치이사이노).'
  },
  {
    id: 'sh-08', cat: 'shopping', type: 'phrase', must: false,
    ko: '새 상품(재고) 있나요?',
    koRead: '아타라시이노 아리마스카',
    jp: '新しいのはありますか？',
    kana: 'あたらしいのはありますか？',
    tip: '진열 상품 말고 재고(在庫, 자이코)가 있는지 물어볼 때 씁니다.'
  },
  {
    id: 'sh-09', cat: 'shopping', type: 'phrase', must: false,
    ko: '그냥 구경만 할게요.',
    koRead: '미테이루 다케데스',
    jp: '見ているだけです。',
    kana: 'みているだけです。',
    tip: '옷가게 직원이 말을 걸어올 때 부담 없이 거절하는 표현입니다.'
  },
  {
    id: 'sh-10', cat: 'shopping', type: 'phrase', must: false,
    ko: '이 상품 어디에 있나요? (드럭스토어)',
    koRead: '코레 도코니 아리마스카',
    jp: 'これ、どこにありますか？',
    kana: 'これ、どこにありますか？',
    tip: '돈키호테·마츠모토키요시에서 찾는 제품 사진을 보여주며 말하면 가장 빠릅니다!'
  },
  {
    id: 'sh-11', cat: 'shopping', type: 'phrase', must: false,
    ko: '젓가락 / 숟가락 챙겨 주세요. (편의점)',
    koRead: '오하시 / 스푼 구다사이',
    jp: 'お箸 / スプーンください。',
    kana: 'おはし / すぷーんください。',
    tip: '빨대는 ストロー(스토로), 물티슈는 お手拭き(오테후키)입니다.'
  },
  {
    id: 'sh-12', cat: 'shopping', type: 'phrase', must: false,
    ko: '선물용으로 포장해 주실 수 있나요?',
    koRead: '푸레젠토요니 츠츤데 구다사이',
    jp: 'プレゼント用に包んでください。',
    kana: 'ぷれぜんとようにつつんでください。',
    tip: '백화점이나 기념품 숍에서 랩핑(ラッピング)을 요청할 때 씁니다.'
  },
  {
    id: 'sh-13', cat: 'shopping', type: 'phrase', must: false,
    ko: '할인 쿠폰을 쓰고 싶어요.',
    koRead: '쿠폰오 츠카이타이데스',
    jp: 'クーポンを使いたいです。',
    kana: 'くーぽんをつかいたいです。',
    tip: '돈키호테·빅카메라·드럭스토어 면세+추가할인 쿠폰 바코드를 결제 전에 먼저 보여주세요!'
  },
  {
    id: 'sh-14', cat: 'shopping', type: 'phrase', must: false,
    ko: '일시불로 해 주세요.',
    koRead: '잇카이바라이데 오네가이시마스',
    jp: '一回払いでお願いします。',
    kana: 'いっかいばらいでおねがいします。',
    tip: '카드 결제 시 할부 여부를 물어보면 "잇카이(1회)"라고 답하세요. 해외카드는 일시불만 됩니다.'
  },
  {
    id: 'sh-15', cat: 'shopping', type: 'phrase', must: false,
    ko: '영수증 주세요.',
    koRead: '레시토 구다사이',
    jp: 'レシートください。',
    kana: 'れしーとください。',
    tip: '면세 구매 영수증은 출국 환급 확인 때까지 버리지 말고 보관하세요.'
  },
  {
    id: 'sh-15b', cat: 'shopping', type: 'phrase', must: false,
    ko: '영수증은 필요 없어요.',
    koRead: '레시토와 이리마센',
    jp: 'レシートはいりません。',
    kana: 'れしーとはいりません。',
    tip: '편의점 등에서 소액 결제 후 영수증이 필요 없을 때 씁니다.'
  },
  {
    id: 'sh-16', cat: 'shopping', type: 'phrase', must: false,
    ko: '이거 교환(환불) 가능한가요?',
    koRead: '코칸(헨핀) 데키마스카',
    jp: '交換(返品)できますか？',
    kana: 'こうかん(へんぴん)できますか？',
    tip: '면세 구매 상품은 일본 내에서 사용하지 말고 미개봉 상태로 출국 시 반출 확인을 받아야 합니다.'
  },

  // 쇼핑·편의점 단어
  { id: 'sh-w1', cat: 'shopping', type: 'word', must: true, ko: '면세 (Tax-Free)', koRead: '멘제이', jp: '免税', kana: 'めんぜい' },
  { id: 'sh-w2', cat: 'shopping', type: 'word', must: true, ko: '비닐봉투', koRead: '레지부쿠로', jp: 'レジ袋', kana: 'れじぶくろ' },
  { id: 'sh-w3', cat: 'shopping', type: 'word', must: true, ko: '계산대', koRead: '레지', jp: 'レジ', kana: 'れじ' },
  { id: 'sh-w4', cat: 'shopping', type: 'word', must: false, ko: '탈의실 (피팅룸)', koRead: '시차쿠시츠', jp: '試着室', kana: 'しちゃくしつ' },
  { id: 'sh-w5', cat: 'shopping', type: 'word', must: false, ko: '반값 / 30% 할인', koRead: '한가쿠 / 산짓파센토 오후', jp: '半額 / 30% OFF', kana: 'はんがく / さんじっぱーせんとおふ', tip: '저녁 시간 마트 초밥·도시락 코너에서 半額 스티커를 노려보세요!' },
  { id: 'sh-w6', cat: 'shopping', type: 'word', must: false, ko: '기념품 / 선물', koRead: '오미야게', jp: 'お土産', kana: 'おみやげ' },
  { id: 'sh-w7', cat: 'shopping', type: 'word', must: false, ko: '면세 환급 (리펀드)', koRead: '리판도 / 칸푸', jp: 'リファンド / 還付', kana: 'りふぁんど / かんぷ', tip: '2026년 11월부터 일반품·소모품 구분 및 밀봉 포장이 폐지되고 공항 출국 시 환급 방식으로 통합되었습니다.' },
  { id: 'sh-w8', cat: 'shopping', type: 'word', must: false, ko: '유통기한', koRead: '쇼미키겐', jp: '賞味期限', kana: 'しょうみきげん' },
  { id: 'sh-w9', cat: 'shopping', type: 'word', must: false, ko: '기간 한정 / 지역 한정', koRead: '키칸 겐테이 / 치이키 겐테이', jp: '期間限定 / 地域限定', kana: 'きかんげんてい / ちいきげんてい' },
  { id: 'sh-w10', cat: 'shopping', type: 'word', must: false, ko: '잔돈 / 거스름돈', koRead: '오츠리', jp: 'お釣り', kana: 'おつり' },

  // ==================== 긴급·약국·기본인사 (emergency) ====================
  {
    id: 'em-01', cat: 'emergency', type: 'phrase', must: true,
    ko: '감사합니다.',
    koRead: '아리가토 고자이마스',
    jp: 'ありがとうございます。',
    kana: 'ありがとうございます。',
    tip: '어디서나 가장 기본이 되는 감사 인사입니다.'
  },
  {
    id: 'em-02', cat: 'emergency', type: 'phrase', must: true,
    ko: '죄송합니다 / 실례합니다.',
    koRead: '스미마센',
    jp: 'すみません。',
    kana: 'すみません。',
    tip: '사과, 길 비켜달라 할 때, 직원 부를 때 모두 쓰는 만능 표현!'
  },
  {
    id: 'em-03', cat: 'emergency', type: 'phrase', must: true,
    ko: '괜찮습니다. (사양/거절/OK)',
    koRead: '다이조부데스',
    jp: '大丈夫です。',
    kana: 'だいじょうぶです。',
    tip: '편의점에서 "봉투 필요하세요?" 할 때 손을 가볍게 흔들며 "다이조부데스" 하면 정중한 거절이 됩니다.'
  },
  {
    id: 'em-04', cat: 'emergency', type: 'phrase', must: true,
    ko: '일본어를 잘 못해요.',
    koRead: '니혼고가 아마리 데키마센',
    jp: '日本語があまりできません。',
    kana: 'にほんごがあまりできません。',
    tip: '천천히 말해 달라고 할 때: もう少しゆっくりお願いします(모 스코시 윳쿠리 오네가이시마스).'
  },
  {
    id: 'em-05', cat: 'emergency', type: 'phrase', must: true,
    ko: '한국어를 할 수 있는 분 계신가요?',
    koRead: '칸코쿠고가 데키루 히토와 이마스카',
    jp: '韓国語ができる人はいますか？',
    kana: 'かんこくごができるひとはいますか？',
    tip: '공항, 백화점, 큰 드럭스토어, 병원 안내 데스크에서 유용합니다.'
  },
  {
    id: 'em-06', cat: 'emergency', type: 'phrase', must: false,
    ko: '사진 좀 찍어 주실 수 있나요?',
    koRead: '샤신오 톳테 이타다케마스카',
    jp: '写真を撮っていただけますか？',
    kana: 'しゃしんをとっていただけますか？',
    tip: '카메라 셔터 버튼을 가리키며 부탁하면 친절하게 찍어줍니다.'
  },
  {
    id: 'em-07', cat: 'emergency', type: 'phrase', must: true,
    ko: '도와주세요!',
    koRead: '타스케테 구다사이!',
    jp: '助けてください！',
    kana: 'たすけてください！',
    tip: '위급 상황 시 큰 소리로 외치세요. 경찰: 110 / 구급차·소방: 119'
  },
  {
    id: 'em-08', cat: 'emergency', type: 'phrase', must: true,
    ko: '여권(지갑/휴대폰)을 잃어버렸어요.',
    koRead: '파스포토(사이후/스마호)오 나쿠시마시타',
    jp: 'パスポート(財布・スマホ)をなくしました。',
    kana: 'ぱすぽーと(さいふ・すまほ)をなくしました。',
    tip: '가까운 파출소(交番, 코반)나 역 분실물 센터로 가세요.'
  },
  {
    id: 'em-09', cat: 'emergency', type: 'phrase', must: true,
    ko: '감기약(두통약/소화제) 주세요.',
    koRead: '카제구스리(즈츠야쿠/이구스리) 구다사이',
    jp: '風邪薬(頭痛薬・胃薬)ください。',
    kana: 'かぜぐすり(ずつうやく・いぐすり)ください。',
    tip: '약국에서 증상별 약 찾기: 열이 나요(熱があります, 네츠가 아리마스) / 배가 아파요(お腹が痛いです, 오나카가 이타이데스).'
  },
  {
    id: 'em-10', cat: 'emergency', type: 'phrase', must: false,
    ko: '머리가 아파요 / 목이 아파요.',
    koRead: '아타마가 이타이데스 / 노도가 이타이데스',
    jp: '頭が痛いです。 / 喉が痛いです。',
    kana: 'あたまがいたいです。 / のどがいたいです。',
    tip: '아픈 부위 + が痛いです(가 이타이데스)로 모두 표현 가능합니다.'
  },
  {
    id: 'em-11', cat: 'emergency', type: 'phrase', must: false,
    ko: '설사약 / 반창고 / 파스 주세요.',
    koRead: '게리도메 / 반소코 / 싯푸 구다사이',
    jp: '下痢止め / 絆創膏 / 湿布ください。',
    kana: 'げりどめ / ばんそうこう / しっぷください。',
    tip: '많이 걸어 발이 아플 때 동전파스나 休足時間(휴족시간)도 드럭스토어에 있습니다.'
  },
  {
    id: 'em-12', cat: 'emergency', type: 'phrase', must: false,
    ko: '가까운 병원(약국)은 어디인가요?',
    koRead: '치카쿠노 뵤인(얏쿄쿠)와 도코데스카',
    jp: '近くの病院(薬局)はどこですか？',
    kana: 'ちかくのびょういん(やっきょく)はどこですか？',
    tip: '구급차가 필요할 때는 救急車を呼んでください(큐큐샤오 욘데 구다사이).'
  },
  {
    id: 'em-13', cat: 'emergency', type: 'phrase', must: false,
    ko: '안녕하세요 (아침 / 낮 / 저녁)',
    koRead: '오하요 / 콘니치와 / 콘반와',
    jp: 'おはよう / こんにちは / こんばんは',
    kana: 'おはよう / こんにちは / こんばんは',
    tip: '아침 정중 인사: おはようございます(오하요 고자이마스).'
  },
  {
    id: 'em-14', cat: 'emergency', type: 'phrase', must: false,
    ko: '다시 한 번 말씀해 주세요.',
    koRead: '모 이치도 오네가이시마스',
    jp: 'もう一度お願いします。',
    kana: 'もういちどおねがいします。',
    tip: '못 알아들었을 때 당황하지 말고 편하게 요청하세요.'
  },
  {
    id: 'em-15', cat: 'emergency', type: 'phrase', must: false,
    ko: '네 / 아니요',
    koRead: '하이 / 이이에',
    jp: 'はい / いいえ',
    kana: 'はい / いいえ',
    tip: '네(동의)는 はい, 부탁할 때는 お願いします(오네가이시마스)를 덧붙이면 자연스럽습니다.'
  },
  {
    id: 'em-16', cat: 'emergency', type: 'phrase', must: false,
    ko: '한국 대사관에 연락하고 싶어요.',
    koRead: '칸코쿠 타이시칸니 렌라쿠 시타이데스',
    jp: '韓国大使館に連絡したいです。',
    kana: 'かんこくたいしかんにれんらくしたいです。',
    tip: '여권 분실 시 긴급여권 발급을 위해 대사관/영사관에 연락해야 합니다.'
  },

  // 긴급·기본 단어
  { id: 'em-w1', cat: 'emergency', type: 'word', must: true, ko: '경찰 (110) / 파출소', koRead: '케이사츠 / 코반', jp: '警察 (110) / 交番', kana: 'けいさつ / こうばん' },
  { id: 'em-w2', cat: 'emergency', type: 'word', must: true, ko: '구급차 (119)', koRead: '큐큐샤', jp: '救急車 (119)', kana: 'きゅうきゅうしゃ', tip: '화재 신고(소방차)도 동일하게 119번입니다.' },
  { id: 'em-w3', cat: 'emergency', type: 'word', must: true, ko: '약국 / 병원', koRead: '얏쿄쿠 / 뵤인', jp: '薬局 / 病院', kana: 'やっきょく / びょういん' },
  { id: 'em-w4', cat: 'emergency', type: 'word', must: false, ko: '감기약 / 해열·진통제', koRead: '카제구스리 / 게네츠 친츠자이', jp: '風邪薬 / 解熱鎮痛剤', kana: 'かぜぐすり / げねつちんつうざい' },
  { id: 'em-w5', cat: 'emergency', type: 'word', must: false, ko: '소화제 / 멀미약', koRead: '이구스리 / 요이도메', jp: '胃薬 / 酔い止め', kana: 'いぐすり / よいどめ' },
  { id: 'em-w6', cat: 'emergency', type: 'word', must: false, ko: '반창고 / 파스', koRead: '반소코 / 싯푸', jp: '絆創膏 / 湿布', kana: 'ばんそうこう / しっぷ' },
  { id: 'em-w7', cat: 'emergency', type: 'word', must: false, ko: '지진 / 피난소', koRead: '지신 / 히난조', jp: '地震 / 避難所', kana: 'じしん / ひなんじょ' },
  { id: 'em-w8', cat: 'emergency', type: 'word', must: false, ko: '분실물', koRead: '오토시모노 / 와스레모노', jp: '落とし物 / 忘れ物', kana: 'おとしもの / わすれもの' },
  { id: 'em-w9', cat: 'emergency', type: 'word', must: false, ko: '화장실 (남 / 여)', koRead: '토이레 (단세이 / 조세이)', jp: 'トイレ (男性・女性)', kana: 'といれ (だんせい・じょせい)' },
  { id: 'em-w10', cat: 'emergency', type: 'word', must: false, ko: '영업중 / 준비중 / 정기휴일', koRead: '에이교추 / 준비추 / 테이큐비', jp: '営業中 / 準備中 / 定休日', kana: 'えいぎょうちゅう / じゅんびちゅう / ていきゅうび' }
];
