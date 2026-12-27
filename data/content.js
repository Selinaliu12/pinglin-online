// 還沒到坪林：所有給玩家看的內容。改字只改這一份。
// 事實來源寫在各段註解或 src；規則見 docs/規劃書.md 第 9 節。人物與店名都是虛構的。
export const ZINE = 'https://selinaliu12.github.io/pinglin-zine-test/'; // 坪林誌_測試版的 git remote：pinglin-zine-test
export const MUSEUM = 'https://www.tea.ntpc.gov.tw/';

export const HOME = {
  title: '還沒到坪林',
  line: '先來老街走走，和茶行的秀枝泡一杯包種茶，再包一包茶帶走。',
  go: '走進老街', again: '接著玩',
  note: '人物與店名是虛構的，街道參考真實的坪林。',
  // 載入時的路線，照綠12 走北宜公路的順序
  road: [[0, '從新店出發'], [.25, '在北宜公路上轉彎'], [.6, '看到坪林的山了'], [.88, '走進老街']],
  slow: '網路有點慢，還在路上。',
  flat: '這支手機開不了 3D，改用手繪版，一樣可以玩完。',
};

export const HINT = { walk: '點地面走過去，拖畫面看四周。', invite: '秀枝在右手邊的茶行等你。', invitego: '去找秀枝',
  flat: '左右滑看老街，點名字就能過去。' };

// 去哪裡
export const PLACES = [
  ['xiuzhi', '秀枝茶行', '泡茶、包茶'], ['snacks', '茶行櫃台', '挑一樣點心'], ['cook', '巷口小吃', '看茶油麵線'],
  ['temple', '廟埕', '廟前面的空地'], ['kid', '拿風車的小孩', ''], ['granny', '坐著休息的阿嬤', ''],
  ['cat', '橘貓', ''], ['dog', '睡覺的狗', ''], ['cart', '冷泡茶攤車', ''],
];
export const NEAR = { xiuzhi: '和秀枝聊天', snacks: '看櫃台的點心', cook: '和老闆聊天', kid: '和小孩聊天', granny: '和阿嬤聊天', cat: '看看貓', dog: '看看狗', temple: '看看廟埕', cart: '看看攤車', go: '我想去坪林' };

const NAME_ORIGIN = '以前的茶店用兩張方形的紙，把茶葉包成四方形，外面蓋上店名。大家記住了那個紙包，後來就用「包種」來叫這種茶。';
const BY90 = '茶改場試過，用 90℃ 以上的水泡，評分比 80℃ 好。'; // https://www.tbrs.gov.tw/ws.php?id=4831

// 對話。start 可以是函式（看進度決定從哪裡開始）。選項：t 文字、to 下一句、act 動作
export const TALK = {
  xiuzhi: { who: '秀枝', start: (s) => s.sealed ? 'done' : s.tea && s.snack ? 'ready' : s.tea ? 'needsnack' : s.paper ? 'back' : 'hi', n: {
    hi: { say: '你來啦，先坐。水正在燒，等一下我們來泡茶。', c: [
      { t: '我第一次來坪林。', to: 'first' }, { t: '牆上那些罐子都是茶嗎？', to: 'jars' }] },
    first: { say: '那就從茶開始認識。坪林的山上種了很多茶，最有名的叫「包種茶」，我店裡賣的就是這一種。', c: [
      { t: '為什麼叫「包種」？', to: 'why' }, { t: '包種是茶樹的名字嗎？', to: 'tree' }] },
    jars: { say: '都是茶。最有名的是包種茶，聞起來像花，可是做茶的時候沒有人放過花。花香從哪裡來，坪林的茶業博物館會告訴你。', c: [
      { t: '為什麼叫「包種」？', to: 'why' }, { t: '包種是茶樹的名字嗎？', to: 'tree' }] },
    // 坪林誌第 1 站
    why: { say: NAME_ORIGIN, c: [{ t: '我也想包包看。', to: 'paper' }, { t: '你店裡也這樣包嗎？', to: 'still' }] },
    tree: { say: '很多人會這樣猜，其實是包裝的名字。' + NAME_ORIGIN, c: [{ t: '我也想包包看。', to: 'paper' }, { t: '你店裡也這樣包嗎？', to: 'still' }] },
    still: { say: '我店裡平常用罐子裝，紙還留著一些，你可以自己包一包。', c: [{ t: '好，我來包。', to: 'paper' }] },
    paper: { on: 'paper', say: '這兩張紙給你，現在還是空的。先泡茶，喝過再裝茶葉，然後去櫃台挑一樣點心，回來我幫你蓋章。', c: [
      { t: '現在就來泡茶。', act: 'tea' }, { t: '我先出去逛逛。', to: 'later' }] },
    later: { say: '好，水我先燒著。隔壁的巷口小吃正在煮麵線，可以去看看。', c: [{ t: '等一下見。', act: 'end' }] },
    back: { say: '水燒好了，要來泡茶了嗎？', c: [{ t: '來泡茶。', act: 'tea' }, { t: '老街還有什麼好看的？', to: 'see' }, { t: '我再逛一下。', act: 'end' }] },
    // 坪林誌第 4 站、第 3 站；答案留到現場
    see: { say: '有一面石牆，石頭是從溪裡一顆一顆搬上來的。牆裡面藏著兩個字，你來的時候找找看。', c: [
      { t: '溪上有橋嗎？', to: 'bridge' }, { t: '我記住了。', to: (s) => s.sealed ? 'done' : s.tea && s.snack ? 'ready' : s.tea ? 'needsnack' : 'back' }] },
    bridge: { say: '有一座舊橋，最下面的橋腳形狀很特別。站在橋中間往下看，就知道它像什麼。', c: [
      { t: '我記住了。', to: (s) => s.sealed ? 'done' : s.tea && s.snack ? 'ready' : s.tea ? 'needsnack' : 'back' }] },
    needsnack: { say: '茶葉裝好了。櫃台上有茶粿、茶糖和麻糬，去挑一樣配茶吧。', c: [{ t: '去櫃台挑點心。', act: 'go:snacks' }, { t: '我想再泡一次茶。', act: 'tea' }, { t: '老街還有什麼好看的？', to: 'see' }] },
    ready: { say: '茶葉和點心都有了，紙拿來，我們把它包起來。', c: [{ t: '包起來。', act: 'wrap' }, { t: '我想再泡一次茶。', act: 'tea' }, { t: '老街還有什麼好看的？', to: 'see' }] },
    done: { say: '你那包茶包得很好。哪天到坪林，記得買一包真的回去泡。', c: [{ t: '怎麼去坪林？', act: 'trip' }, { t: '再泡一次茶。', act: 'tea' }, { t: '老街還有什麼好看的？', to: 'see' }] },
  } },
  cook: { who: '巷口小吃老闆', start: (s) => s.met.cook ? 'again' : 'hi', n: {
    hi: { say: '你來得剛好，麵線快煮好了。煮熟撈起來，拌上茶油就能吃。', c: [{ t: '茶油是什麼油？', to: 'oil' }, { t: '店裡還有什麼？', to: 'menu' }] },
    // 自由時報 2014 https://news.ltn.com.tw/news/local/paper/821420
    oil: { say: '是用茶樹的種子榨的油。坪林農會的人說，以前沒有沙拉油，坪林人就用茶油拌麵、拌飯、燉東西。', c: [{ t: '那我看看麵線。', act: 'food' }, { t: '店裡還有什麼？', to: 'menu' }] },
    menu: { say: '茶油麵線、豆腐、茶葉蛋。東西都在桌上，過來一樣一樣看。', c: [{ t: '我看看。', act: 'food' }, { t: '我先去別的地方。', act: 'end' }] },
    again: { say: '又來啦，桌上的東西你慢慢看。', c: [{ t: '看桌上的菜。', act: 'food' }, { t: '茶油是什麼油？', to: 'oil' }, { t: '下次再來。', act: 'end' }] },
  } },
  kid: { who: '拿風車的小孩', start: () => 'hi', n: {
    hi: { say: '我在等風，有風的時候風車才會轉。你在找什麼？', c: [{ t: '有什麼好玩的？', to: 'wall' }, { t: '這裡平常就這麼安靜嗎？', to: 'quiet' }] },
    wall: { say: '老街有一面石牆，石頭排成兩個字。我找到了，可是我不能先告訴你。', c: [{ t: '那我自己去找。', act: 'end' }, { t: '這裡平常就這麼安靜嗎？', to: 'quiet' }] },
    quiet: { say: '平常都這樣。過節的時候廟前面會演戲，我就搬椅子來坐。', c: [{ t: '我也想看。', act: 'end' }, { t: '有什麼好玩的？', to: 'wall' }] },
  } },
  granny: { who: '坐著休息的阿嬤', start: () => 'hi', n: {
    hi: { say: '走累了就坐一下，這條街很短，不用急。', c: [{ t: '溪裡看得到魚嗎？', to: 'fish' }, { t: '附近還可以去哪裡？', to: 'bridge' }] },
    // 坪林誌第 2 站：金瓜寮溪 2002 年投票
    fish: { say: '看得到，站在岸上看就好。附近的金瓜寮溪以前魚快被抓光了，2002 年溪邊的村子投票，大約九成的人同意不再抓魚。', c: [{ t: '後來呢？', to: 'after' }, { t: '附近還可以去哪裡？', to: 'bridge' }] },
    after: { say: '村裡的人晚上輪流巡溪，一年多以後魚就回來了。', c: [{ t: '我去的時候要看看。', act: 'end' }] },
    bridge: { say: '去走走那座舊橋。站在橋中間往下看，橋腳的形狀很像一樣東西，你看了就知道。', c: [{ t: '溪裡看得到魚嗎？', to: 'fish' }, { t: '謝謝阿嬤。', act: 'end' }] },
  } },
  cat: { who: '橘貓', aside: true, start: () => 'hi', n: {
    hi: { say: '貓看了你一眼，又把眼睛瞇起來。', c: [{ t: '蹲下來陪牠。', to: 'sit' }, { t: '不吵牠。', act: 'end' }] },
    sit: { say: '牠沒有走開，尾巴在地上掃了兩下。', c: [{ t: '慢慢站起來。', act: 'end' }] },
  } },
  dog: { who: '睡覺的狗', aside: true, start: () => 'hi', n: {
    hi: { say: '狗趴在路中間睡覺，聽到你的腳步聲，耳朵動了一下。', c: [{ t: '小聲跟牠打招呼。', to: 'yo' }, { t: '繞過去。', act: 'end' }] },
    yo: { say: '牠張開一隻眼睛看你，又睡著了。', c: [{ t: '讓牠睡。', act: 'end' }] },
  } },
  // 坪林誌第 5 站；不談神明
  temple: { who: '廟埕', aside: true, start: () => 'hi', n: {
    hi: { say: '這裡是廟前面的空地。旁邊有一座小戲台，平常是空的，過節的時候才會有戲。', c: [{ t: '有戲的時候，人很多嗎？', to: 'crowd' }, { t: '現在有戲可以看嗎？', to: 'now' }] },
    crowd: { say: '台下常常沒幾個人，戲還是照樣演。這場戲是演給誰看的，坪林誌的第 5 站會講。', c: [{ t: '看看坪林誌。', act: 'zine' }, { t: '到了再聽。', act: 'end' }] },
    now: { say: '今天沒有。過節的時候來才看得到，可是就算台下沒幾個人，戲還是照樣演。演給誰看的，坪林誌的第 5 站會講。', c: [{ t: '看看坪林誌。', act: 'zine' }, { t: '到了再聽。', act: 'end' }] },
  } },
  cart: { who: '冷泡茶攤車', aside: true, start: () => 'hi', n: {
    hi: { say: '攤車上擺著冷泡茶。把茶葉放進冷水裡慢慢泡，就是冷泡茶。', c: [{ t: '我想喝熱的。', act: 'go:xiuzhi' }, { t: '繼續逛。', act: 'end' }] },
  } },
};

// 特產：文字以 坪林系統_龜蛇雙路/public/data/goods.js 為底（2026/12/27 查）
const LTN = ['自由時報 2014', 'https://news.ltn.com.tw/news/local/paper/821420'], CITY = ['新北市觀光旅遊網', 'https://newtaipei.travel/zh-tw/regional/sightseeing/11'],
  KAFU = ['《坪林老街怎麼玩》2026/12', 'https://kafu.tw/pinglin-old-street/'];
export const GOODS = {
  noodle: { item: 'item_noodle', zh: '茶油麵線', one: '用茶樹種子榨的油拌麵', text: '麵線煮好，拌上茶油就能吃。聞起來有淡淡的油香，吃起來很滑。這碗上面放了紅蘿蔔絲。', src: [LTN, KAFU] },
  tofu: { item: 'item_tofu', zh: '坪林豆腐', one: '滷過的，淋上醬汁', text: '老街上吃得到滷豆腐，也有豆腐羹。豆腐羹是加了豆腐、木耳和蛋花的濃湯。', src: [['坪林區公所店家名錄', 'https://www.pinglin.ntpc.gov.tw/home.jsp?id=f57762b740db24e7'], KAFU] },
  egg: { item: 'item_teaegg', img: 'teaegg', zh: '茶葉蛋', one: '老街上一家店說，要煮三天', text: '用包種茶和中藥一起煮，連蛋黃都有味道。店家說每一顆都要用小火煮 72 個小時。', src: [['ETtoday 2015', 'https://travel.ettoday.net/article/600226.htm'], KAFU] },
  kueh: { item: 'item_kueh', zh: '茶粿', one: '包種茶加糯米做的皮', text: '外皮 Q Q 的，裡面包蘿蔔絲、紅豆或鹹芋頭。台灣很多地方用草做草仔粿，坪林有茶，就把草換成茶。', src: [CITY] },
  candy: { item: 'item_candy', zh: '茶糖', one: '把茶粉加進糖裡', text: '硬硬的糖，先吃到甜，再慢慢吃到茶味。糖不怕壓，適合帶回家分給別人。', src: [['新北市觀光旅遊網', 'https://newtaipei.travel/zh-tw/shop/detail/208042']] },
  mochi: { item: 'item_mochi', zh: '茶香麻糬', one: '外皮有茶香，裡面包甜餡', text: '皮軟軟的，裡面包紅豆或芋泥，吃起來偏甜。配一杯不加糖的包種茶剛剛好。', src: [KAFU] },
};
export const FOOD = ['noodle', 'tofu', 'egg'], SNACKS = ['kueh', 'candy', 'mochi'];

// 泡茶。3 克配 150cc、5–6 分鐘：https://kmweb.moa.gov.tw/theme_data.php?theme=news&sub_theme=attention&id=50985
export const TEA = {
  temp: { say: '水燒好了。你想用多熱的水泡？', opts: [[80, '80℃'], [90, '90℃'], [100, '沸水']] },
  tempSay: { 80: '好，等它降到 80℃ 再用。', 90: '好，降到 90℃ 就可以沖。', 100: '好，水滾了直接沖。' },
  leaf: { say: '茶葉先放進蓋碗。一般是 3 克茶葉配 150cc 的水。', btn: '放茶葉' },
  pour: { say: '現在沖水，把茶葉蓋過去。', btn: '沖水' },
  wait: { say: '一般泡 5 到 6 分鐘。看顏色，你覺得可以了就倒茶。', btn: '倒茶', note: '這裡大約 9 秒，等於真的泡 5 到 6 分鐘。' },
  time: { early: (m) => `才 ${m} 分鐘就倒，茶湯顏色還很淡。`, good: (m) => `泡了 ${m} 分鐘，茶湯是蜜黃帶綠，顏色剛好。`, late: (m) => `泡了 ${m} 分鐘，比一般的 5 到 6 分鐘久，所以顏色比較深。` },
  heat: { 80: `80℃ 也能喝。不過${BY90}要不要用熱一點的水再泡一次？`, 90: `你選的水溫也好，${BY90}`, 100: `用沸水也好，${BY90}` },
  same: { early: '下一次多等一下，比比看顏色差多少。', late: '下一次早一點倒，比比看顏色差多少。', good: '' },
  keep: '裝茶葉', back: '回到茶行', again: '再泡一次',
  got: '茶葉放進紙包了。',
};

export const PACK = {
  title: '你的紙包', empty: '紙還是空的。先去和秀枝泡茶，茶葉就有了。', none: '你還沒有紙。去茶行找秀枝，她會給你。',
  needsnack: '茶葉有了，再去茶行櫃台挑一樣點心。', needtea: '點心有了，還差茶葉。去和秀枝泡一杯茶。', ready: '茶葉和點心都有了，回去請秀枝幫你包起來。',
  steps: [['把紙折起來', '兩張紙疊在一起，把茶葉包成四方形。'], ['綁線', '用棉線繞兩圈，打一個結。'], ['蓋章', '最後蓋上紅色的章。']],
  lack: '還缺：茶的香氣和味道，要到坪林才有', save: '存成圖片', trip: '我想去坪林',
};

// 我想去。站名、班次以官方頁面為準；9028 於 2026-12-28 停駛，不列
export const BUS = [
  ['923', '在新店站上車。', 'https://ebus.gov.taipei/Route/RouteSchedule?routeid=0400092300'],
  ['綠12', '在新店站上車，走北宜公路。', 'https://ebus.gov.taipei/Route/RouteSchedule?routeid=0413001200'],
  ['968', '在松德或台北 101 上車，2026 年 12 月 12 日新開。公告沒有列假日時刻，假日去要先查。', 'https://www.traffic.ntpc.gov.tw/home.jsp?act=be4f48068b2b0031&dataserno=7d59c29b2a93791d069a5214535c7d57&id=54fa46e9e522dde4'],
];
export const MANNERS = ['老街的房子有人住，經過時請不要探頭進去。', '廟裡有人在拜拜，拍照前先問一聲，說話小聲一點。', '看魚請站在岸上，不要抓魚，垃圾也要帶走。'];
export const TRIP = {
  title: '我想去坪林', half: '半天', full: '一天', guess: '走法和時間是我們推估的，可以照自己的速度改。',
  stops(kind, s) {
    const snack = s.snack && GOODS[s.snack].zh, foods = FOOD.filter((f) => s.seen[f]).map((f) => GOODS[f].zh), full = kind === 'full';
    const list = [
      ['茶業博物館', full ? '約 1.5 小時' : '約 1 小時', s.tea ? '你已經泡過包種茶了，到這裡聞真的茶，也聽聽花香是怎麼來的。' : '館裡聞得到真的茶，也會講花香是怎麼來的。'],
      ['舊橋', '約 20 分鐘', '走到橋中間往下看，找出橋腳像什麼。過了橋就接到老街。'],
      ['坪林老街', full ? '約 1.5 小時' : '約 1 小時', (foods.length ? `你在線上看過${foods.join('、')}，挑一樣找店家坐下來吃。` : '找一家店，吃一碗茶油麵線。') + (snack ? `再買你挑的${snack}，邊走邊吃。` : '')],
      ['石牆和廟前戲台', '約 30 分鐘', '石牆裡藏著兩個字，找到了再走到戲台前面，聽聽戲是演給誰看的。'],
    ];
    if (full) { list.splice(1, 0, ['溪邊', '約 40 分鐘', '站在岸上看魚，水裡一閃一閃的，可能是苦花。']); list.push(['觀音台', '約 1 小時', '從老街走過去，最後一段要爬樓梯。']); }
    list.push(['買一包包種茶', '約 20 分鐘', s.sealed ? '老街上很多茶行有賣，先問能不能試喝。帶一包回家，比比看和線上這杯有什麼不一樣。' : '老街上很多茶行有賣，先問能不能試喝。']);
    return list;
  },
  bus: '怎麼搭車', busNote: '班次和票價會變，出發前點進去看官方頁面。', museum: '查博物館開放時間和票價', manners: '到了請記得',
  zineSay: '到了坪林，打開坪林誌，會帶你一站一站走。', zine: '打開坪林誌', copy: '複製行程',
};

export const ABOUT = {
  fiction: '人物、店名都是虛構的。街道和房子參考真實的坪林老街畫成，不是逐間還原。',
  list: [
    ['地圖資料', '© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'],
    ['3D 顯示', 'three.js（MIT 授權）', 'https://github.com/mrdoob/three.js/blob/dev/LICENSE'],
    ['手寫字體', 'Iansui 芫荽（SIL OFL 1.1）', 'https://github.com/ButTaiwan/iansui'],
    ['泡茶水溫', '農業部茶及飲料作物改良場', 'https://www.tbrs.gov.tw/ws.php?id=4831'],
    ['茶葉用量和時間', '農業部農業知識入口網', 'https://kmweb.moa.gov.tw/theme_data.php?theme=news&sub_theme=attention&id=50985'],
    ['包種名字的由來、石牆、舊橋、溪和戲台', '坪林誌', ZINE],
    ['茶油麵線', ...LTN], ['茶粿', ...CITY], ['茶糖', '新北市觀光旅遊網', 'https://newtaipei.travel/zh-tw/shop/detail/208042'],
    ['茶葉蛋', 'ETtoday 2015', 'https://travel.ettoday.net/article/600226.htm'], ['豆腐、麻糬', ...KAFU],
  ],
};
