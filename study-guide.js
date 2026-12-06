(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const modules = all('article.module');
  const sections = all('.module > section');
  const lessons = sections.filter(section => !section.hasAttribute('data-recap-index'));
  const printableAnswers = all('details.qa, details.solution');
  const panel = $('#picker');
  const mobile = matchMedia('(max-width:900px)');
  const storageKey = 'csci301-final-study-v1';
  const cleanTitle = text => text.replace(/^\d+\.\s*/, '');
  const categoryLabel = id => id === 'projects' ? 'Projects' : 'Module ' + id.slice(1);
  const steps = {
    m1: {name:'Java execution', file:'Score.java', rows:[
      ['int points = 3;', 'Java creates a whole-number variable and stores 3 in it.'],
      ['points = points + 2;', 'Read the stored 3, add 2, then replace the old value with 5.'],
      ['System.out.println(points);', 'The method reads the current value of points and prints 5.']
    ]},
    m2: {name:'Test a requirement', file:'GuessRowTest.java', rows:[
      ['new GuessRow(0)', 'Set up a row with no letters. Its starting count is 0.'],
      ['row.backspace()', 'Ask the empty row to erase a letter.'],
      ['assertEquals(0, row.size())', 'Check the promised result. A faulty count of −1 fails the test.']
    ]},
    m3: {name:'Trace a web move', file:'Sudoku · request flow', rows:[
      ['POST /sudoku/move', 'The browser submits row 1, column 3, and digit 4.'],
      ['game.play(0, 2, 4)', 'The first row and third column have Java indices 0 and 2. The digit stays 4, and the game checks whether it fits.'],
      ['save → update session → redirect', 'Once the save succeeds, the server makes the new board current. It sends the browser back to the board page to show the 4.']
    ]},
    m4: {name:'Follow a decorator', file:'Reader · delegation', rows:[
      ['countingReader.read()', 'A client asks its counting reader for a character.'],
      ['wrapped.read()', 'The counting reader asks the reader inside it for the next character.'],
      ['count = count + 1', 'When a character arrives, the wrapper counts it and returns it to the client.']
    ]},
    projects: {name:'One move in Project 6', file:'SudokuController.java', rows:[
      ['POST /sudoku/move', 'The browser submits a row, column, and digit. The controller uses the session’s Game ID to load that saved puzzle.'],
      ['game.enterNumber(0, 2, 7)', 'For a 7 entered at visible row 1, column 3, the controller subtracts one from each position. The game checks whether 7 belongs in that square.'],
      ['repository.update(gameId, game)', 'An accepted move is saved under this Game ID. After the redirect, the page reads the saved board again.']
    ]}
  };
  let state = {};
  try { state = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
  const completed = new Set(Array.isArray(state.done) ? state.done : []);
  const saved = new Set(Array.isArray(state.saved) ? state.saved : []);
  const resumes = Object.assign({}, state.resumes);
  let current = '', panelMode = 'search';
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({done:[...completed], saved:[...saved], resumes, last:current})); } catch {}
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(label, fn, cls='') {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function link(label, id, cls='') {
    const a = el('a', cls, label);
    a.href = '#' + id;
    return a;
  }
  function showDemo(container, spec) {
    let i = 0;
    const meta = el('div','diagram-meta'), term = el('div','terminal'), head = el('div','terminal-head');
    head.append(el('i'),el('i'),el('i'),el('span','',spec.file));
    const output = el('code','terminal-output'), caption = el('p'), controls = el('div','stepper'), dots = el('span','dots');
    caption.setAttribute('aria-live','polite');
    spec.rows.forEach(() => dots.append(el('i')));
    const next = button('', () => {i=(i+1)%spec.rows.length; paint();});
    function paint() {
      meta.textContent = spec.name + ' / ' + (i+1) + ' of ' + spec.rows.length;
      [output.textContent, caption.textContent] = spec.rows[i];
      [...dots.children].forEach((d,n) => d.classList.toggle('active',n===i));
      next.textContent = i===spec.rows.length-1 ? 'Replay ↺' : 'Next step →';
    }
    term.append(head,output);controls.append(dots,next);container.append(meta,term,caption,controls);paint();
  }
  all('.demo').forEach(node => showDemo(node,steps[node.dataset.demo]));
  function lab(afterId, title) {
    const box = el('div','lab');
    box.append(el('span','lab-label','Interactive example'),el('h4','',title));
    document.getElementById(afterId).after(box);
    return box;
  }
  function makeLoop() {
    const box=lab('loop-walkthrough','Follow the loop one instruction at a time');
    const listing=el('pre'); listing.append(el('code','','for (int i = 0; i < 2; i++) {\n    System.out.println(i);\n}'));
    const frames=[
      ['Initialize · i = 0','Create the counter. Its initial value is 0.'],
      ['Check · 0 < 2 is true','Enter the loop body.'],
      ['Print · output is 0','The body sees the current value before the update.'],
      ['Update · i = 1','Add one, then go back to the condition.'],
      ['Check · 1 < 2 is true','Enter the body a second time.'],
      ['Print · output is 0, 1','Print 1 on a new line.'],
      ['Update · i = 2','Return to the condition once more.'],
      ['Check · 2 < 2 is false','Exit. The body never prints 2.']
    ];
    let i=0;const status=el('div'); status.setAttribute('aria-live','polite');
    const output=el('span','lab-output'),note=el('p'),ctrl=el('div','panel-controls');
    const back=button('← Back',()=>{i--;paint();}),next=button('',()=>{i=(i+1)%frames.length;paint();});
    function paint(){output.textContent=frames[i][0];note.textContent=frames[i][1];back.disabled=i===0;next.textContent=i===frames.length-1?'Restart ↺':'Step →';}
    status.append(output,note);ctrl.append(back,next);box.append(listing,status,ctrl);paint();
  }
  function makeDecision(){
    const box=lab('decision-walkthrough','Change one condition in A || B || C');
    const bits=[false,false,false],ctrl=el('div','panel-controls'),status=el('p','lab-output');
    status.setAttribute('aria-live','polite');
    function paint(){
      const first=bits.indexOf(true);
      [...ctrl.children].forEach((b,i)=>{b.textContent='ABC'[i]+' = '+bits[i];b.setAttribute('aria-pressed',bits[i]);});
      const evaluated=['A','B','C'].slice(0,first===-1 ? bits.length : first+1).join(', ');
      status.textContent=first===-1
        ? 'Decision = false. Java checks A, B, and C. All three are false.'
        : 'Decision = true. Java checks '+evaluated+' and stops when it reaches the first true value.';
    }
    bits.forEach((_,i)=>ctrl.append(button('',()=>{bits[i]=!bits[i];paint();})));
    box.append(el('p','','Start with all three false. Switch one input to true, observe the result, then restore it before trying the next input.'),ctrl,status);paint();
  }
  makeLoop();makeDecision();
  for (const form of all('.recap-form')) {
    const card = form.closest('.recap-question');
    const explanation = $('.solution', card);
    const feedback = $('output', form);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const selected = all('input:checked', form).map(input => input.value).join('');
      if (!selected) {
        feedback.textContent = 'Choose an answer first.';
        $('input', form).focus();
        return;
      }
      feedback.textContent = selected === card.dataset.key ? 'Correct.' : 'Check the reasoning and try again.';
      explanation.open = true;
    });
    form.addEventListener('change', () => {
      feedback.textContent = '';
      explanation.open = false;
    });
  }
  const questionIndex = new Map();
  for (const section of sections) {
    const mod=section.closest('article');
    const crumb=el('div','crumbline');
    crumb.append(link('← '+categoryLabel(mod.id)+' overview',mod.id));
    section.prepend(crumb);
    const idx=lessons.indexOf(section),bar=el('div','lesson-actions');
    if(idx>=0){
      const done=button('',()=>{if(completed.has(section.id))completed.delete(section.id);else completed.add(section.id);persist();refresh();},'done');
      bar.append(done);
      const within=lessons.filter(item=>item.parentElement===mod),pos=within.indexOf(section);
      if(pos>0)bar.append(link('← Previous',within[pos-1].id));
      const after=within[pos+1] || modules[modules.indexOf(mod)+1];
      if(after)bar.append(link(within[pos+1]?'Next lesson →':categoryLabel(after.id)+' →',after.id,'forward'));
      else bar.append(link(categoryLabel(mod.id)+' overview →',mod.id,'forward'));
    }else bar.append(link('Start first lesson →',lessons.find(item=>item.parentElement===mod).id,'forward'));
    section.append(bar);
    all('details.qa',section).forEach((q,i)=>{
      q.id ||= section.id+'-check-'+(i+1);
      questionIndex.set(q.id,q);
      q.append(button('',()=>{if(saved.has(q.id))saved.delete(q.id);else saved.add(q.id);persist();refresh();},'save'));
    });
  }
  function refresh(){
    const count=lessons.filter(s=>completed.has(s.id)).length;
    $('#progress-caption').textContent=count+' of '+lessons.length+' lessons';
    $('#course-progress').max=lessons.length;$('#course-progress').value=count;
    $('#saved-count').textContent=[...saved].filter(id=>questionIndex.has(id)).length;
    for(const section of lessons){
      const isDone=completed.has(section.id),d=$('.done',section),row=$('.lesson-row[href="#'+section.id+'"]');
      d.textContent=isDone?'✓ Studied':'Mark as studied';d.setAttribute('aria-pressed',isDone);
      row.classList.toggle('complete',isDone);$('.arr',row).textContent=isDone?'✓':'↗';
      if(isDone)row.setAttribute('aria-label',row.innerText+' · studied');else row.removeAttribute('aria-label');
    }
    for(const [id,q] of questionIndex){const b=$('.save',q);b.textContent=saved.has(id)?'★ Saved for review':'☆ Save for review';b.setAttribute('aria-pressed',saved.has(id));}
    for(const m of modules){
      const start=$('.start',m), resume=lessons.find(s=>s.id===resumes[m.id]&&s.parentElement===m);
      if(resume){start.href='#'+resume.id;start.textContent='Resume lesson →';}
    }
  }
  function menu(open){
    document.body.classList.toggle('menu-open',open);
    $('#shade').hidden=!open;$('.menu').setAttribute('aria-expanded',open);
    $('#rail').inert=mobile.matches&&!open;
    $('.workspace').inert=mobile.matches&&open;
    if(open)$('.mobile-close').focus();else if(mobile.matches&&$('#rail').contains(document.activeElement))$('.menu').focus();
  }
  $('.menu').onclick=()=>menu(true);$('.mobile-close').onclick=()=>menu(false);$('#shade').onclick=()=>menu(false);
  mobile.addEventListener('change',()=>menu(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open'))menu(false);});
  const entries=[];
  for(const s of sections){
    const title=cleanTitle($('h3',s).textContent);
    const body=[...s.children].filter(n=>n.matches('p, pre, .tablebox, h4')).map(n=>n.textContent).join(' ');
    entries.push({id:s.id,title,body,module:s.parentElement.id});
    for(const q of all('details.qa',s))entries.push({id:q.id,title:$('summary',q).textContent,body:$('.answer',q).textContent,module:s.parentElement.id,question:true});
  }
  const sheet = $('#cheat-sheet');
  const sheetQuery = $('#sheet-query');
  const sheetModule = $('#sheet-module');
  const projectTerms = new Set(all('#projects .glossary-link').map(anchor => anchor.hash.slice(1)));
  const sheetGroups = all('.sheet-module', sheet).map(module => {
    const groups = all('.sheet-group', module).map(group => {
      const topic = $('h3', group).textContent;
      const rows = all('.sheet-entry', group).map(row => {
        const title = $('dt', row).textContent.slice(0, -1);
        const body = $('dd', row).textContent;
        const searchable = (title + ' ' + body + ' ' + topic).toLowerCase();
        entries.push({id:row.id, title, body:body + ' ' + topic, module:module.dataset.module, term:true});
        return {row, searchable};
      });
      return {group, rows};
    });
    return {module, groups};
  });
  function searchWords(value) {
    // Accept dotted Java method names as well as the unqualified spelling.
    return value.toLowerCase().trim().replace(/([a-z0-9_])\.(?=[a-z_])/g, '$1 ').split(/\s+/).filter(Boolean);
  }
  function filterSheet() {
    const words = searchWords(sheetQuery.value);
    let count = 0;
    for (const {module, groups} of sheetGroups) {
      const selected = !sheetModule.value || sheetModule.value === module.dataset.module;
      let moduleCount = 0;
      for (const {group, rows} of groups) {
        let groupCount = 0;
        for (const {row, searchable} of rows) {
          const usedInProjects = sheetModule.value === 'projects' && projectTerms.has(row.id);
          row.hidden = !(selected || usedInProjects) || !words.every(word => searchable.includes(word));
          if (!row.hidden) groupCount++;
        }
        group.hidden = groupCount === 0;
        moduleCount += groupCount;
      }
      module.hidden = moduleCount === 0;
      count += moduleCount;
    }
    $('#sheet-count').textContent = count ? count + (count === 1 ? ' entry' : ' entries') : 'No matching terms. Try another spelling or choose All categories.';
  }
  sheetQuery.addEventListener('input', filterSheet);
  sheetModule.addEventListener('change', filterSheet);
  $('.sheet-filter').addEventListener('submit', event => event.preventDefault());
  $('.sheet-filter').addEventListener('reset', () => requestAnimationFrame(filterSheet));
  function listResults(){
    const tokens=searchWords($('#query').value);
    let matches=entries.filter(v=>panelMode==='saved'?saved.has(v.id):tokens.length||(!v.question&&!v.term));
    if(tokens.length){
      matches=matches.filter(v=>tokens.every(t=>(v.title+' '+v.body+' '+v.id).toLowerCase().includes(t)));
      matches.sort((a,b)=>tokens.filter(t=>b.title.toLowerCase().includes(t)).length-tokens.filter(t=>a.title.toLowerCase().includes(t)).length);
    }
    const results=$('#results');results.replaceChildren();
    for(const v of matches){
      const a=link('',v.id);a.append(el('small','',categoryLabel(v.module)+' · '+(v.term?'Cheat sheet':v.question?'Practice question':'Lesson')),document.createTextNode(v.title));
      a.addEventListener('click',()=>panel.close());results.append(a);
    }
    if(!matches.length)results.append(el('p','',panelMode==='saved'?'Open a practice answer and choose “Save for review” to keep it here.':'No matches. Try a shorter term such as “heap” or “coverage”.'));
  }
  function openPanel(mode){
    if(document.body.classList.contains('menu-open'))menu(false);
    panelMode=mode;$('#panel-title').textContent=mode==='saved'?'Your review list':'Find a topic';
    $('#query').value='';$('#query').hidden=mode==='saved';listResults();
    panel.showModal();(mode==='search'?$('#query'):$('#close-dialog')).focus();
  }
  all('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
  $('#query').oninput=listResults;$('#close-dialog').onclick=()=>panel.close();
  panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});
  const finals = $('#practice-finals');
  const examIndex = $('.exam-index', finals);
  const exams = all('.practice-exam', finals);
  for (const exam of exams) {
    const form = $('form', exam);
    const questions = all('.exam-question', form);
    const results = $('.exam-results', form);
    const jump = $('.exam-jump', form);
    const storage = 'csci301-finals-v1-' + exam.id;
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(storage)) || {}; } catch {}
    let graded = draft.graded === true;
    const chosen = q => all('input:checked', q).map(input => input.value).join('');
    for (const q of questions) {
      const savedAnswer = draft.answers?.[q.id];
      for (const input of all('input', q)) input.checked = typeof savedAnswer === 'string' && savedAnswer.includes(input.value);
    }
    function saveExam() {
      const answers = Object.fromEntries(questions.map(q => [q.id, chosen(q)]));
      try { localStorage.setItem(storage, JSON.stringify({graded, answers})); } catch {}
    }
    function paintExam() {
      const answered = questions.filter(q => chosen(q)).length;
      const correct = questions.filter(q => chosen(q) === q.dataset.key);
      $('.exam-count', form).textContent = answered+' of '+questions.length+' answered';
      $('progress', form).value = answered;
      $('.exam-grade', form).hidden = graded;
      $('.exam-see-results', form).hidden = !graded;
      results.hidden = !graded;
      jump.textContent = graded ? 'First missed question ↓' : 'First unanswered ↓';
      jump.disabled = (graded ? correct.length : answered) === questions.length;
      $('.exam-card-status[data-for="'+exam.id+'"]').textContent = graded ? 'Scored · '+correct.length+'/'+questions.length : answered ? 'In progress · '+answered+'/'+questions.length : '';
      if (graded) {
        $('.exam-score', results).textContent = correct.length+' / '+questions.length+' correct ('+Math.round(100*correct.length/questions.length)+'%)';
        const breakdown = $('.exam-breakdown', results);
        breakdown.replaceChildren();
        for (const mod of ['m1','m2','m3','m4']) {
          breakdown.append(el('li','',categoryLabel(mod)+' · '+correct.filter(q=>q.dataset.module===mod).length+'/'+questions.filter(q=>q.dataset.module===mod).length));
        }
      }
      for (const q of questions) {
        const answer = chosen(q), key = q.dataset.key;
        $('.exam-explanation',q).hidden = !graded;
        if (graded) {
          const verdict = answer === key ? 'Correct' : answer ? 'Incorrect' : 'Unanswered';
          $('.exam-verdict',q).textContent = verdict+' · Answer '+key.split('').join(', ');
        }
        for (const input of all('input',q)) {
          input.disabled = graded;
          input.closest('label').classList.toggle('exam-correct', graded && key.includes(input.value));
          input.closest('label').classList.toggle('exam-wrong', graded && input.checked && !key.includes(input.value));
        }
      }
    }
    form.addEventListener('change',()=>{saveExam();paintExam();});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      graded=true;saveExam();paintExam();results.focus();results.scrollIntoView({block:'start'});
    });
    jump.addEventListener('click',()=>{
      const q=questions.find(row=>graded ? chosen(row)!==row.dataset.key : !chosen(row));
      if(q){q.tabIndex=-1;q.focus();q.scrollIntoView({block:'start'});}
    });
    $('.exam-see-results',form).onclick=()=>{results.focus();results.scrollIntoView({block:'start'});};
    $('.exam-retake',form).onclick=()=>{
      form.reset();graded=false;saveExam();paintExam();
      $('.exam-title',exam).focus();
    };
    paintExam();
  }
  function route(initial=false) {
    const sourceLink = document.getElementById(history.state?.glossarySource);
    let key=location.hash.slice(1)||sourceLink?.closest('section')?.id||((initial&&typeof state.last==='string')?state.last:'m1');
    // Older bookmarks to the test review now open that module's recap index.
    const previousReview = /^(m[12])(?:-test-review|q\d+)$/.exec(key);
    if (previousReview) key = previousReview[1] + '-recap';
    const node=document.getElementById(key);
    const showSheet = Boolean(node && sheet.contains(node));
    sheet.hidden = !showSheet;
    document.body.classList.toggle('sheet-open', showSheet);
    const showFinals = Boolean(node && finals.contains(node));
    finals.hidden = !showFinals;
    document.body.classList.toggle('exam-open', showFinals);
    $('#finals-link').removeAttribute('aria-current');
    if (showFinals) {
      const active = node.closest('.practice-exam');
      exams.forEach(exam => exam.hidden = exam !== active);
      examIndex.hidden = Boolean(active);
      modules.forEach(module => module.hidden = true);
      all('.module-link, #sheet-link').forEach(a => a.removeAttribute('aria-current'));
      $('#finals-link').setAttribute('aria-current','page');
      const title = active ? $('.exam-title',active) : $('h1',examIndex);
      $('#crumb').textContent = title.textContent;
      document.title = title.textContent+' · CSCI 301';
      current = active ? active.id : finals.id;
      menu(false);refresh();persist();title.focus({preventScroll:true});window.scrollTo(0,0);
      return;
    }
    if (showSheet) {
      $('#sheet-link').setAttribute('aria-current', 'page');
      modules.forEach(module => module.hidden = true);
      all('.module-link').forEach(a => a.removeAttribute('aria-current'));
      $('#crumb').textContent = 'Cheat sheet';
      document.title = 'Cheat sheet · CSCI 301';
      current = node.id;
      menu(false);
      refresh();
      persist();
      const term = node.closest('.sheet-entry');
      if (node.id === 'project-glossary') {
        sheetQuery.value = '';
        sheetModule.value = 'projects';
        filterSheet();
      } else if (term && term.hidden) {
        sheetQuery.value = '';
        sheetModule.value = '';
        filterSheet();
      }
      const heading = term || $('#sheet-heading');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      if (term) term.scrollIntoView({block:'center'});
      else window.scrollTo(0, 0);
      return;
    }
    $('#sheet-link').removeAttribute('aria-current');
    const mod=node?.closest('article.module')||modules[0];
    const section=node?.closest('section'), target=section||$('.overview',mod);
    const q=node?.matches('details.qa')?node:null;
    modules.forEach(m=>m.hidden=m!==mod);
    sections.forEach(s=>s.hidden=s!==section);
    all('.overview').forEach(o=>o.hidden=o!==target);
    all('.active-view').forEach(n=>n.classList.remove('active-view'));target.classList.add('active-view');
    all('.module-link').forEach(a=>{if(a.hash==='#'+mod.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    $('#crumb').textContent=mod.dataset.name;
    if(section&&lessons.includes(section))resumes[mod.id]=section.id;
    current=q?q.id:section?section.id:mod.id;
    document.title=(section?cleanTitle($('h3',section).textContent):mod.dataset.name)+' · CSCI 301';
    menu(false);refresh();persist();
    if(q) q.open=true;
    if (sourceLink && target.contains(sourceLink)) {
      sourceLink.focus({preventScroll:true});
      sourceLink.scrollIntoView({block:'center'});
      return;
    }
    if(!initial||q){
      const focus=q?$('summary',q):$('h3',section||target);
      const heading=q?focus:section?$('h3',section):$('h1',target);
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }
    if(q)q.scrollIntoView({block:'start'});else window.scrollTo(0,0);
  }
  addEventListener('hashchange',()=>route());
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if (a.classList.contains('glossary-link')) {
      history.replaceState({...history.state, glossarySource:a.id}, '');
    }
    if(a.hash==='#reading'){e.preventDefault();$('#reading').focus();return;}
    if(a.hash===location.hash){e.preventDefault();route();}
  });
  let printClosed=[];
  addEventListener('beforeprint',()=>{printClosed=printableAnswers.filter(q=>!q.open);printClosed.forEach(q=>q.open=true);});
  addEventListener('afterprint',()=>{printClosed.forEach(q=>q.open=false);printClosed=[];});
  document.body.classList.add('enhanced');
  route(true);
})();
