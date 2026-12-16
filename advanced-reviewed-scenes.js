// Display reviewed scenes on study cards only. Keep earlier art as a reference.
(()=>{
  'use strict';
  const base=window.AdvancedMedia;
  if(!base || typeof base.art!=='function')return;
  const scenes={
  "394": [
    "教養",
    "v2-advanced-394-c12d08a28cc0.webp",
    "聊到这幅画，他连画家的时代背景也能讲清楚。"
  ],
  "395": [
    "パーセント",
    "v2-advanced-395-e87b195f5421.webp",
    ""
  ],
  "396": [
    "全身",
    "v2-advanced-396-809c215bc1f8.webp",
    ""
  ],
  "397": [
    "削る",
    "v2-advanced-397-de2553b32624.webp",
    ""
  ],
  "398": [
    "金額",
    "v2-advanced-398-d856068fced8.webp",
    ""
  ],
  "399": [
    "役所",
    "v2-advanced-399-546f7069f745.webp",
    ""
  ],
  "400": [
    "恐怖",
    "v2-advanced-400-c43ecadc12c1.webp",
    ""
  ],
  "401": [
    "ポスター",
    "v2-advanced-401-2e6ec612d793.webp",
    ""
  ],
  "402": [
    "逃がす",
    "v2-advanced-402-3bb2f0dc85d4.webp",
    ""
  ],
  "403": [
    "助かる",
    "v2-advanced-403-f057802a2774.webp",
    ""
  ],
  "404": [
    "黒板",
    "v2-advanced-404-208535740791.webp",
    ""
  ],
  "405": [
    "既に",
    "v2-advanced-405-5abb6af4b431.webp",
    "同事来取资料时，三册资料都已经备好了。"
  ],
  "406": [
    "体系",
    "v2-advanced-406-09b86190b473.webp",
    "负责人、组长和组员分工明确，构成了公司的组织体系。"
  ],
  "407": [
    "物置",
    "v2-advanced-407-f9c9ec4e3b3e.webp",
    ""
  ],
  "408": [
    "粒",
    "v2-advanced-408-fa12d2449b2c.webp",
    ""
  ],
  "409": [
    "陰",
    "v2-advanced-409-9c88fc9ec4ea.webp",
    ""
  ],
  "414": [
    "登場",
    "v2-advanced-414-ca5eb2a15696.webp",
    ""
  ],
  "415": [
    "歓迎",
    "v2-advanced-415-8c363bee71a2.webp",
    ""
  ],
  "416": [
    "姪",
    "v2-advanced-416-f84427e46ed4.webp",
    ""
  ],
  "417": [
    "終",
    "v2-advanced-417-d65579772f7b.webp",
    ""
  ],
  "418": [
    "断定",
    "v2-advanced-418-43d08c2bc777.webp",
    "看到气泡后，技师断定漏气点就在这里。"
  ],
  "419": [
    "係",
    "v2-advanced-419-35d128c024e3.webp",
    ""
  ],
  "420": [
    "違反",
    "v2-advanced-420-5c313d277c71.webp",
    ""
  ],
  "421": [
    "民間",
    "v2-advanced-421-566828df722e.webp",
    "这处互助站由附近居民自发组织，不是政府开的。"
  ],
  "422": [
    "可",
    "v2-advanced-422-2ddbf09b13f0.webp",
    "入口的绿勾表示允许带宠物进入。"
  ],
  "423": [
    "粗い",
    "v2-advanced-423-45039f41e9f2.webp",
    ""
  ],
  "424": [
    "しあさって",
    "v2-advanced-424-92d8d1fd5d88.webp",
    "如果今天是 1 号，4 号就是大后天，也就是三天后。"
  ],
  "425": [
    "汗",
    "v2-advanced-425-6e73069b97a5.webp",
    ""
  ],
  "426": [
    "撮影",
    "v2-advanced-426-b32e5935f624.webp",
    ""
  ],
  "427": [
    "耕す",
    "v2-advanced-427-6b81457f3099.webp",
    ""
  ],
  "429": [
    "釘",
    "v2-advanced-429-72516c56e727.webp",
    ""
  ],
  "430": [
    "商人",
    "v2-advanced-430-9f33181e509a.webp",
    "这位商人以卖布为业，正在给顾客量布。"
  ],
  "431": [
    "冷める",
    "v2-advanced-431-7927e7e9ab4c.webp",
    "热汤放在桌上一阵子，自己凉下来了。"
  ],
  "432": [
    "年月",
    "v2-advanced-432-6d4e3b8ee2df.webp",
    "她翻看同一棵树下和爸爸的合影，才发现已经过去了许多年。"
  ],
  "433": [
    "いとこ",
    "v2-advanced-433-33af4a1ddb13.webp",
    "两个孩子的妈妈是亲姐妹，所以他们是表亲。"
  ],
  "434": [
    "様々",
    "v2-advanced-434-21e87306678d.webp",
    ""
  ],
  "435": [
    "昨",
    "v2-advanced-435-5c47fe8e2319.webp",
    "以 2026 年为今年，2025 年就是去年。这里用「昨年」举例。"
  ],
  "436": [
    "疑う",
    "v2-advanced-436-82b086c2b825.webp",
    "标签写着纯金，但顾客怀疑这枚戒指是不是真的纯金。"
  ],
  "437": [
    "迷信",
    "v2-advanced-437-c202613ffc20.webp",
    "他相信黑猫走过就会倒霉。这没有依据，是一种迷信。"
  ],
  "438": [
    "水曜",
    "v2-advanced-438-692621c654eb.webp",
    ""
  ],
  "439": [
    "暮らし",
    "v2-advanced-439-080e0adc7d80.webp",
    "一个人做饭、晾衣，自己照料日常生活。"
  ],
  "440": [
    "醜い",
    "v2-advanced-440-9fa41a06165f.webp",
    "这只花瓶的形状歪斜，颜色也不协调，看上去不太好看。"
  ],
  "441": [
    "いつでも",
    "v2-advanced-441-c7172c998b85.webp",
    "这家店昼夜都开着，想买东西随时能来。"
  ],
  "442": [
    "地方",
    "v2-advanced-442-d78e428227ae.webp",
    "地图上圈出的是这一带的沿海地区。"
  ],
  "443": [
    "感覚",
    "v2-advanced-443-b11fccfd9649.webp",
    "手指一碰杯壁，就感觉到凉意。"
  ],
  "444": [
    "大気",
    "v2-advanced-444-8bafe91585e1.webp",
    "地球边缘那层薄薄的蓝色，就是包围地球的大气。"
  ],
  "445": [
    "損害",
    "v2-advanced-445-db6de561c170.webp",
    "几箱库存被水泡坏，店里因此蒙受了损失。"
  ],
  "446": [
    "またぐ",
    "v2-advanced-446-404f873d51f7.webp",
    ""
  ],
  "447": [
    "ジェット機",
    "v2-advanced-447-279c66a8caeb.webp",
    ""
  ],
  "448": [
    "感想",
    "v2-advanced-448-aa35f1f89df9.webp",
    "读完同一本小说后，两个人交换了各自的读后感。"
  ],
  "449": [
    "空っぽ",
    "v2-advanced-449-1c449eb067d6.webp",
    ""
  ],
  "454": [
    "面倒",
    "v2-advanced-454-931a173ab687.webp",
    "这么多电线缠在一起，一根根解开太麻烦了。"
  ],
  "455": [
    "スイッチ",
    "v2-advanced-455-4ce299fb9b1f.webp",
    ""
  ],
  "456": [
    "留守番",
    "v2-advanced-456-cd11d4233a6e.webp",
    ""
  ],
  "457": [
    "方言",
    "v2-advanced-457-02efccec13ae.webp",
    ""
  ],
  "458": [
    "流行る",
    "v2-advanced-458-6540fbb6ee52.webp",
    "最近这款围巾流行起来，街上好多人都在戴。"
  ],
  "459": [
    "出身",
    "v2-advanced-459-2c0f452eaff7.webp",
    "他指着小时候在大阪拍的照片说：我来自大阪。"
  ],
  "460": [
    "何で",
    "v2-advanced-460-cf4ca867fb7a.webp",
    "这盆花昨天还好好的，为什么今天就蔫了？"
  ],
  "461": [
    "加速",
    "v2-advanced-461-ff8f212d6d1c.webp",
    "列车驶离站台，速度一点点提了上来。"
  ],
  "469": [
    "種",
    "v2-advanced-469-9173bfe4616e.webp",
    ""
  ],
  "470": [
    "そこで",
    "v2-advanced-470-5c47d89bc839.webp",
    "突然下起雨来，于是摊主们把东西搬到了屋檐下。"
  ],
  "471": [
    "発射",
    "v2-advanced-471-9c344af0dc11.webp",
    ""
  ],
  "472": [
    "広場",
    "v2-advanced-472-3340bfa8ec8a.webp",
    ""
  ],
  "477": [
    "作法",
    "v2-advanced-477-091ece6fa291.webp",
    "茶席开始前，两人先行礼，这是茶道的一项礼节。"
  ],
  "478": [
    "深まる",
    "v2-advanced-478-d8ce02aaea1f.webp",
    "从初秋到深秋，同一条路上的树叶渐红，秋意越来越浓。"
  ],
  "479": [
    "教わる",
    "v2-advanced-479-1fc9a207445f.webp",
    "他跟着老师的示范，学会了怎么折纸鹤。"
  ],
  "480": [
    "売買",
    "v2-advanced-480-cfe8ed374952.webp",
    ""
  ],
  "481": [
    "場面",
    "v2-advanced-481-4269562fc86d.webp",
    ""
  ],
  "482": [
    "人差し指",
    "v2-advanced-482-c02f91a7f909.webp",
    ""
  ],
  "483": [
    "駐車",
    "v2-advanced-483-5f027686f6d1.webp",
    ""
  ],
  "484": [
    "冷やす",
    "v2-advanced-484-de92277d50de.webp",
    "她把几瓶常温果汁放进冰块里，让它们凉下来。"
  ],
  "485": [
    "暖める",
    "v2-advanced-485-1dd1b54a8be3.webp",
    ""
  ],
  "486": [
    "焚く",
    "v2-advanced-486-805a3e170397.webp",
    ""
  ],
  "487": [
    "溶岩",
    "v2-advanced-487-a2f0f41b3b13.webp",
    ""
  ],
  "488": [
    "強気",
    "v2-advanced-488-1dd4110bfe1f.webp",
    "轮到关键一球，她自信地说：“交给我！”"
  ],
  "489": [
    "勤め",
    "v2-advanced-489-88e58a16c3a5.webp",
    "她在这家报社工作，是这里的记者。"
  ],
  "490": [
    "正",
    "v2-advanced-490-2b3d44f6ced7.webp",
    "在数轴上，0 的右边是正数，比如图中圈出的 +3。"
  ],
  "491": [
    "去る",
    "v2-advanced-491-b390dd22da61.webp",
    ""
  ],
  "492": [
    "服装",
    "v2-advanced-492-a2033c61c32d.webp",
    ""
  ],
  "493": [
    "浴衣",
    "v2-advanced-493-ae0eaffe3931.webp",
    ""
  ],
  "494": [
    "標本",
    "v2-advanced-494-eca1952b6ae5.webp",
    ""
  ],
  "495": [
    "湧く",
    "v2-advanced-495-a0d6285c26e4.webp",
    "泉水从溪底不断涌出来。"
  ],
  "496": [
    "出張",
    "v2-advanced-496-de7bfa73c0e8.webp",
    "他要去外地见客户，带着电脑和行李坐新干线出差。"
  ],
  "501": [
    "レクリェーション",
    "v2-advanced-501-723f0f4338b6.webp",
    ""
  ],
  "502": [
    "一般",
    "v2-advanced-502-8d89c2e8835c.webp",
    "下雨时，多数行人会撑伞。这是一种很常见的做法。"
  ]
};
  const match=w=>{
    if(!Number.isInteger(w?.id))return null;
    const row=scenes[w.id];
    return row && row[0]===w.w ? row : null;
  };
  const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  function art(w){
    const row=match(w);
    if(!row)return base.art(w);
    const [,file,caption]=row;
    return '<figure class="advArt advSceneFigure" data-reviewed="'+w.id+'" style="display:block;aspect-ratio:auto;margin:0;background:none;border-radius:0">'+
      '<img alt="" decoding="async" width="600" height="600" src="vocab-action/'+file+'" style="display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:14px">'+
      (caption?'<figcaption lang="zh-CN" style="margin-top:6px;color:var(--sub,#47556a);font-size:.95rem;line-height:1.55;overflow-wrap:anywhere">'+esc(caption)+'</figcaption>':'')+'</figure>';
  }
  function sceneDetails(w){
    const extra=base.sceneDetails?.(w)||'';
    if(!match(w))return extra;
    const prior=base.art(w);
    return (prior&&!prior.includes('data-kind="noto"')?'<details data-prior="'+w.id+'" class="example advSceneDetails"><summary>看原示意图</summary>'+prior+'</details>':'')+extra;
  }
  document.addEventListener('error',e=>{
    const figure=e.target.closest?.('figure[data-reviewed]');
    if(!figure)return;
    const w=window.ADVANCED_WORDS?.[+figure.dataset.reviewed];
    if(!match(w))return;
    figure.closest('.sheet')?.querySelector('details[data-prior="'+w.id+'"]')?.remove();
    figure.outerHTML=base.art(w)||'';
  },true);
  window.AdvancedMedia=Object.freeze({...base,art,sceneDetails});
})();
