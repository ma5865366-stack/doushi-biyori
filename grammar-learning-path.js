/* Presentation only. Point IDs, question banks, grades, and original review groups stay unchanged. */
window.BiyoriGrammarPath=(()=>{
 'use strict';
 const basic={
  5:[
   ['先把名词句说完整','先会介绍人和事物，再用指示词提问。','desu wa dewaarimasen janai ask this owner replace these here way also nom question or price'],
   ['动作、时间和地点','用ます形造一句话，接着分清动作发生地、目的地和动作对象。','masu masen mashita mx ga time dest dir from until origin end obj action with tool material person path leave'],
   ['存在、数量和范围','先分清有生命和无生命，再练「に／が」和数量词放在哪里。','aru iru place there live where who counter num group sum about around freq each whole only'],
   ['描述、感受与比较','先学形容词肯否和过去，再比较两样东西、表达喜好。','ipos ipol ineg ipast ix good im nam deshita dewaPast suki skill bad know can gstate amari zen but than compare prefer which most'],
   ['邀请、愿望和给东西','用已经会的礼貌形式邀请，再比较从谁的角度看物品授受。','inviteq invite offer want unwant wish give receive get provide purpose'],
   ['て形：连接动作和请求','先认识动词分组再变て形，用它接请求、许可和禁止。','dict godan ichidan suru kuru te seq after please permit ban cha now result habit kute decon change become make choose'],
   ['ない形：禁止、义务和期限','从普通否定开始，区分不许做、不必做和必须做。','neg dont naide nakute optional must must2 must3 must4 deadline'],
   ['た形：经历、先后与完成','先变た形，再区分先后、经历以及まだ表示的未完成。','past vx later experience tari advice avoid before ability already again still yet'],
   ['普通体、名词修饰和引用','先练普通体，再把小句接到名词、名词化表达和引语上。','da datta janakatta relative topic like hate when quote nagara'],
   ['把短句连成一段话','用原因、转折和列举组织表达，再补疑问词与句末语气。','kara dakara node kedo keredo demo shikashi soshite sorekara contrast and ya etc how why someone nobody excess ne yo yone naa']
  ],
  4:[
   ['承接上级：说明和连接','先把已会的普通体用到「んです」，再加列举、理由和说明。','explain lead u7916 u8078 u8421 u8244 u8541 u9125 u8823 u8676'],
   ['可能形和看得见、听得见','从动词分组变形入手，再区分主观能力和自然感知。','kGV kIV kSV kKR see sound easy hard pain method need needs'],
   ['て形扩展和自他动词','先区分谁做的和事物状态，再学准备、完成、遗憾和变化。','auto trans remain u10465 intent u11057 u11166 u9647 u9746 u9850 u9957 u10062 u10189 u10323 u10728 u10958 u10591 u10824 u11278 u11431 u11598 u11719 u11864'],
   ['名词化、引用与间接疑问','先把动作当作一个事情，再接想法、转述和间接问题。','koto no nowo focus think say heard name fact said held tte whether indirect'],
   ['打算、决定和目的','先学意志形，再分清自己决定、外部安排和养成习惯。','oGV oIV oSV oKR u3210 u3323 u2978 u3096 u3474 u3604 u4059 u3753 u3898 u8970 u9286 u9473 u4205 u4348 u4491'],
   ['条件、后果和让步','先比较たら／と／ば／なら，再学反事实、建议和即使。','u5733 u5888 u6651 u6036 u6185 u6335 u6496 u7144 u6789 u6898 u7029 u7317 u7431 u7548 u7647 u7761'],
   ['动作阶段和时间窗口','先能说正在做还是刚做完，再看间、间に和うちに的不同。','aboutto doing just recent duration within while keep begin finish continue sudden middle interval sometimes'],
   ['推测、样态和转述','先学不确定程度，再分清看上去和听说，最后做同类对照。','desho daro maybe kit hazu never looks notlook unlikely hear you mitai rash typ seem sense likeN likeV simN simV lookN lookV'],
   ['程度、范围和谈论视角','已有比较和小句基础后，再做限定、程度、书面关系表达。','advi advna quality shika bakari alone less rough extent many none even suggest any toka nado except above below under per next aboutN toward as vary perspective raw notice'],
   ['授受、请求和表达感受','先分清动作受益者，再升级礼貌程度，并区分自己和他人的感受。','u4664 u4906 u4779 u5030 u5295 u5161 u5456 u5576 req req2 req3 emotion wants feels prone'],
   ['语态、命令和正式敬语','先练被动和使役各自的人物关系，再学使役被动、命令及敬语。','uGV uIV uSV uKR direct indirectP cGV cIV cSV cKR causeA causeT let u2642 forced rGV rIV rSV rKR u2759 u2853 oreq greq ores gres ohum ghum courtesy exist'],
   ['口语与副词收尾','主要句型熟悉后，再练口语缩略和对话中的语气。','kana kashira kai jan call teru ja such what naka almost grad rapid finally atlast please2 abrupt earlier either example']
  ]
 };
 // Each level develops time and action descriptions before combining clauses,
 // then uses the same ideas in argument, register, and whole-paragraph relations.
 const upper={
  N3:[
   [1,'时间与动作阶段','用 N4 的「前に／後で／とき」作对照；先弄清持续和发生时点。'],
   [9,'动作变化与复合动词','先练开始、继续、结束，再学倾向、难度和结果状态。'],
   [2,'原因、结果与解释','接上「から／ので」，再比较恩惠、归责和客观因果。'],
   [3,'条件与假设','从已学过的と／ば／たら进入必要条件、反事实和让步。'],
   [4,'转折、对照与评价','比较同一情况的两面，再看出乎意料和承认后的转折。'],
   [5,'推断、范围与转述','从已有的「でしょう／はず」到更强的推断、限定和引述。'],
   [6,'意图、规范与不得已','先练计划与行为，再比较建议、义务和没有其他选择。'],
   [7,'视角、依据和事物关系','用上已学的因果和转述，扩展主题、身份、依据和对象。'],
   [8,'程度、限度与强调','从熟悉的比较、限定扩展到强调和评价。'],
   [10,'语气、授受与会话综合','把授受、转述和程度表达放回整句对话中。']
  ],
  N2:[
   [1,'时间、变化与同步','从 N3 的时间范围与先后，过渡到正式场合和同步变化。'],
   [10,'动作方式与词尾扩展','先辨动作是否完成、错过或保持，再进入长句。'],
   [2,'原因、结果与立场','先辨结果和限制条件，再练事由、契机及正式理由。'],
   [3,'条件、资格与适用范围','在 N3 的假设基础上练限定、排除以及必要条件。'],
   [4,'让步、反驳与反差','先接受对方前提，再表达例外、反证和强反差。'],
   [5,'可能、否定与推断','比较有可能、不一定、难以以及推断的证据强度。'],
   [6,'义务、不得已与免除','用动词否定与已学推断，对照必须、忍不住和不用做。'],
   [11,'前提、手段与表达立场','把条件和手段放进同一句，区分步骤、强调和让步。'],
   [8,'书面语的依据与范围','把观点写成有依据、有范围的正式说明。'],
   [9,'界线、比较与观察角度','以时间、范围和依据为先修，再引入判断视角与排除。'],
   [7,'程度、递进与评价','在已经会做对照的基础上，练递进、价值判断和最高程度。'],
   [12,'态度、情绪与口语表达','复用前面的推断、程度与反差，辨认说话者的态度。'],
   [13,'段落衔接与综合阅读','最后练因果、转折、改述、补充，连成一个完整段落。']
  ]
 };
 function sections(points,level){
  const rows=points.filter(p=>p.ch?.[0]===String(level));
  const by=new Map(rows.map(p=>[p.id,p])), used=new Set();
  const out=(basic[level]||[]).map(([title,hint,ids],i)=>({
   number:i+1,title,hint,rows:ids.split(' ').flatMap(id=>{
    if(used.has(id)||!by.has(id))return [];
    used.add(id);return [by.get(id)];
   })
  }));
  const other=rows.filter(p=>!used.has(p.id));
  if(other.length)out.push({number:out.length+1,title:'补充语法',hint:'这些新增条目仍可正常学习和搜索。',rows:other});
  return out;
 }
 function path(points,level){return sections(points,level).flatMap(s=>s.rows)}
 function upperSections(level,rows){
  const ordered=upper[level]||[], group=new Map(ordered.map((x,i)=>[x[0],{chapter:x[0],number:i+1,title:x[1],hint:x[2],rows:[]}]));
  for(const r of rows){
   if(!group.has(r.chapter))group.set(r.chapter,{chapter:r.chapter,number:group.size+1,title:r.chapterTitle,hint:'',rows:[]});
   group.get(r.chapter).rows.push(r);
  }
  return [...group.values()].filter(s=>s.rows.length);
 }
 return Object.freeze({sections,path,upperSections});
})();
