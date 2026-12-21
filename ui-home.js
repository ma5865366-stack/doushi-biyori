// Home is a launcher, not another copy of the learning database.
// Only an allowlisted destination ID is remembered. Never store a URL or a score here.
const BiyoriHome = (() => {
  'use strict';
  const key = 'biyori.ui.home-entry.1';
  const routes = Object.freeze({
    n5: ['N5 词汇', 'n5.html'],
    n4: ['N4 词汇', 'bunpo.html#four'],
    n3: ['N3 词汇', 'advanced.html?level=n3'],
    n2: ['N2 词汇', 'advanced.html?level=n2'],
    grammar: ['基础语法', 'bunpo.html#map'],
    grammar3: ['N3 语法', 'grammar-n32.html#n3'],
    grammar2: ['N2 语法', 'grammar-n32.html#n2'],
    groups: ['分组语法', 'grammar-group.html'],
    task: ['今日任务', 'bunpo.html#today'],
    listen: ['进阶拼写', 'listen.html#challenge'],
    season: ['正月专题', 'newyear.html?v=16'],
    read: ['自由朗读', 'read.html'],
    loop: ['循环朗读', 'listen-loop.html']
  });
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
  const anchor = (id, text, css = '') => {
    const [label, href] = routes[id];
    return '<a href="' + href + '" data-desk="' + id + '" class="' + css + '" aria-label="' +
      (text === 'N5 / N4' ? 'N5 / N4 基础语法' : label) + '">' + text + '</a>';
  };
  const get = () => {
    try {
      const id = localStorage.getItem(key);
      return Object.hasOwn(routes, id) ? id : '';
    } catch { return ''; }
  };
  function remember(id) {
    try {
      if (id === 'verbs'){localStorage.removeItem(key);window.BiyoriResume?.mark('verb-card')}
      else if (Object.hasOwn(routes, id)) localStorage.setItem(key, id);
    } catch { /* Optional navigation hint; study progress has its own error reporting. */ }
  }
  // A route choice is only a bookmark. No promises about a remote module's position.
  function target({quiz, session, pack, modes}) {
    const actual=window.BiyoriResume?.target({quiz,session,modes},get());
    if(actual)return actual;
    const pending = quiz?.items?.[quiz.idx];
    if (pending) return {
      line: (quiz.retry ? '错题重练' : modes[pending.mode]) + ' · 第 ' + (quiz.idx + 1) + ' / ' + quiz.items.length + ' 题',
      action: 'quiz'
    };
    const last = get();
    const planned = window.BiyoriDay?.next(last);
    if (planned) return planned;
    // A bookmarked tool is not necessarily an unfinished lesson.
    if (last && ['n5','n4','n3','n2','grammar','grammar3','grammar2','groups'].includes(last)) {
      return {line:'上次打开 · '+routes[last][0],route:last};
    }
    if (session.done) {
      const tested=quiz?.idx===quiz?.items?.length&&quiz?.items?.length===session.list.length&&quiz.items.every(q=>session.list.includes(q.id));
      return tested ? {line:'本组练习完成 · 接着学下一组',action:'nextPack'} :
        {line:'认读结束 · 试着拼出这 '+session.list.length+' 个动词',action:'spellHere'};
    }
    const started = session.idx !== 0 || Object.keys(session.answers).length > 0;
    return {line:started?'动词认读 · 第 '+(session.idx+1)+' / '+session.list.length+' 词':'先读 '+session.list.length+' 个动词，再拼写',action:'deskStudy'};
  }
  function greetingHTML(context) {
    const d = new Date(), h = d.getHours();
    const greeting = h < 5 ? 'こんばんは。' : h < 11 ? 'おはよう。' : h < 18 ? 'こんにちは。' : 'こんばんは。';
    const date = (d.getMonth()+1) + ' 月 ' + d.getDate() + ' 日　星期' + '日一二三四五六'[d.getDay()];
    const next = target(context);
    const label = '继续今天的学习'+arrow;
    let count='';
    try{
      const review=window.BiyoriDay?.timeline();
      if(review&&!review.warning)count=' · 待订正 '+review.pendingCount+' 题 / 到期 '+review.due.length+' 项';
      else if(review?.warning)count=' · 部分记录待核对';
    }catch{}
    const primary = next.route||next.href
      ? '<a class="deskGo"'+(next.route?' data-desk="'+next.route+'"':'')+' href="'+(next.href||routes[next.route][1])+'">'+label+'</a>'
      : '<button class="deskGo" type="button" data-a="'+(next.action==='quiz'?'nav':next.action)+'" data-v="'+(next.action==='quiz'?'1':'')+'">'+label+'</button>';
    return `<div class="deskDate">${date}</div>
      <h1 lang="ja" id="deskTitle">${greeting}</h1>
      <p>${next.line}</p>${primary}<a class="deskDue" href="learning-center.html#review">待订正与复习${count} ›</a>`;
  }
  function render(context) {
    return `<section class="desk" aria-labelledby="deskTitle">
      <div class="deskCover">
        <div class="deskGreeting">${greetingHTML(context)}</div>
        ${document.getElementById('deskLandscape').innerHTML}
      </div>
      <section class="deskLine deskVocabEntry" aria-label="按级别学词汇">
          <h2>开始背词</h2><p>选词书，进认读词卡。</p><div class="deskLevels">
            ${['n5','n4','n3','n2'].map(id => anchor(id, id.toUpperCase())).join('')}
          </div>
        </section>
      <details class="deskSubjects"><summary><strong>找专项</strong><span>分级词汇 · 语法 · 朗读与拼写</span></summary>
      <div class="deskRoutes">
        
        <section class="deskLine" aria-label="语法学习">
          <h2>语法</h2><div class="deskLevels deskGrammar">
            ${anchor('grammar', 'N5 / N4')}${anchor('grammar3', 'N3')}${anchor('grammar2', 'N2')}${anchor('groups', '分组')}
          </div>
        </section>
      </div>
      <div class="deskExtras">${anchor('listen','进阶拼写')}${anchor('read','自由朗读')}${anchor('loop','循环朗读')}${anchor('season','正月专题')}${anchor('task','今日任务')}</div>
      </details>
    </section>`;
  }
  // Don't replace the route rows: keyboard focus may still be on a subject link after Back.
  function refresh(context) {
    const greeting = document.querySelector('.deskGreeting');
    if (!greeting) return;
    const restore = greeting.contains(document.activeElement);
    greeting.innerHTML = greetingHTML(context);
    if (restore) greeting.querySelector('.deskGo').focus({preventScroll:true});
  }
  function focusStudy() {
    const node = document.getElementById('deskVerbs');
    if (!node) return;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  // Capture normal page exits, but not a preview, new tab, or untrusted URL.
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target.closest?.('a[data-desk]');
    if (a && routes[a.dataset.desk]?.[1] === a.getAttribute('href')) remember(a.dataset.desk);
  });
  return {render, remember, focusStudy, refresh, key};
})();
