// 九個好玩的活動：選單、過場、成績頁的文字。改字只改這一份。事實來源寫在 src
const SUP = ['台灣探索家，坪林 SUP 立槳', 'https://www.taiwandiscovery.com.tw/pinglin-sup/'], PICK = ['綠光農園採茶紀錄', 'https://vocus.cc/article/6506abbafd897800018f7a31'];
const ZINE = ['坪林誌', 'https://selinaliu12.github.io/pinglin-zine-test/'];
export const PLAYORDER = ['dog', 'cat', 'sup', 'skip', 'pick', 'night', 'duet', 'slurp', 'show'];
export const PLAY = {
  dog: { zh: '摸狗', one: '找到牠最喜歡被摸的地方', img: 'people/dog', at: 'dog', travel: '先蹲下來，讓狗聞聞你的手。', realHead: '真的去坪林的話', real: '這隻狗是虛構的。在老街遇到狗，先問主人能不能摸，再慢慢伸手。' },
  cat: { zh: '摸貓', one: '看牠的臉色，知道什麼時候該停', img: 'people/cat', at: 'cat', travel: '貓同意你靠近，目前是這樣。', realHead: '真的去坪林的話', real: '這隻貓也是虛構的。遇到貓先等牠靠過來，不想被摸就不要追。' },
  sup: { zh: '北勢溪立槳', one: '站在板子上划，盡量不要掉下去', img: 'play/supdog', away: 1, travel: '往溪邊走，教練已經在等了。', real: '這種站著划的板子叫「立槳」，也叫 SUP。坪林的北勢溪水流平緩，有業者帶團，會先在岸上教，也會借你救生衣。想帶狗的話，中小型犬可以上板，要自己準備狗的救生衣。', src: SUP, trip: 1 },
  skip: { zh: '打水漂', one: '三顆石頭，三條很有意見的魚', img: 'play/creek', away: 1, travel: '在溪邊挑一顆石頭。', realHead: '這段是遊戲', real: '溪裡真的有魚，也有很多水鳥，所以石頭在這裡丟就好。到了坪林，站在岸上找找會反光的魚。' },
  pick: { zh: '採茶', one: '四十五秒，跟阿嬤比誰採得多', img: 'play/shoot', away: 1, travel: '戴上斗笠，往茶園爬上去。', real: '坪林附近的茶園有採茶體驗，會戴斗笠、綁茶簍，自己採一個芽加兩片葉子的「一心二葉」。要先預約。', src: PICK, trip: 1 },
  night: { zh: '不能睡的那一晚', one: '搖茶葉，順便撐住你的眼皮', img: 'play/tray', at: 'xiuzhi', travel: '天黑了，秀枝說今晚不能睡。', real: '包種茶的花香是人顧出來的，做茶那一晚不能睡。花香怎麼來，坪林誌裡有完整的故事。', src: ZINE },
  duet: { zh: '隔山對歌', one: '對面山上有人對你唱歌，你要接', img: 'play/hill', away: 1, travel: '茶園對面好像有人在唱歌。', real: '以前採茶的人會隔著茶園對唱，歌詞當場編，可以開玩笑，也可以告白。這叫「相褒歌」，2023 年新北市把它登錄為文化資產。遊戲裡的歌詞是我們編的。', src: ZINE },
  slurp: { zh: '吸麵線', one: '老闆說這碗只有一條', img: 'item/noodle', at: 'cook', travel: '老闆把麵線端上來了。', real: '老街上吃得到真的茶油麵線，是用茶樹種子榨的油去拌。真的麵線不會這麼長。', src: ['自由時報 2014', 'https://news.ltn.com.tw/news/local/paper/821420'], trip: 1 },
  show: { zh: '看一場布袋戲', one: '茶大俠大戰偷茶蟲，你可以喊話', img: 'play/stage', at: 'stage', travel: '廟前的鑼鼓響了，快去找位子。', real: '我們十一月底去坪林的時候，廟前剛好有一座臨時的布袋戲台。遇到廟前演戲可以停下來看，站在旁邊就好，正中間的位子是留給神明的。這齣戲是我們編的。', src: ZINE, trip: 1 },
};
export const FUN = {
  title: '玩什麼', chip: '玩什麼', got: '蓋章，你現在是', next: '玩別的', real: '在真的坪林', save: '存下這張照片', trip: '我想去坪林玩真的', foot: '還沒到坪林，就已經這樣了',
  lead: (n) => n ? `蓋到 ${n} 個章了，還有 ${PLAYORDER.length - n} 個。點一個就直接過去。` : '點一個就直接過去。玩完會蓋一個「到此一遊」。',
  all: '九個章都蓋滿了。線上的坪林被你玩遍了，剩下的只能到現場玩。',
  realStamp: '「到此一遊」是遊戲自己的章。真的坪林也蓋得到紀念章，2021 年有人在坪林遊客中心和茶業博物館蓋過，現在還有沒有，要到現場問問看。',
  stampSrc: ['佑佳的浪跡隨筆，2021', 'https://logastravel.com/new-taipei-souvenir-stamps/'],
};
