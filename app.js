(() => {
'use strict';
const E=LabEngine, Q=COURSE, main=document.querySelector('main'), nav=document.querySelector('#nav');
const key='sessionlab:v1'; const defaults=()=>({seen:{},stars:{},flash:{},attempts:[],exams:[],session:null,plan:null,theme:'dark'});
let P;try{P={...defaults(),...JSON.parse(localStorage.getItem(key)||'{}')}}catch{P=defaults()}
let dispose=()=>{}, quiz=null, card=0, cat='', search='', sync=null;
function save(){try{localStorage.setItem(key,JSON.stringify(P))}catch{}}
function pulse(){if(sync)fetch('api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seen:Object.keys(P.seen).length,attempts:P.attempts.length,correct:P.attempts.filter(x=>x.ok).length,exams:P.exams.length})}).catch(()=>{})}
const links=[['home','Басты бет'],['theory','90 сұрақ'],['cards','Карточкалар'],['quiz','Тест'],['exam','Жазбаша емтихан'],['formulas','Калькулятор'],['lab','Виртуалды зертхана'],['tutor','Оқу көмекшісі'],['progress','Прогресс'],['account','Кіру']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qs=s=>main.querySelector(s), all=s=>[...main.querySelectorAll(s)];
const btn=(label,id,cls='')=>`<button type="button" id="${id}" class="${cls}">${label}</button>`;
const a=(title,target,cls='')=>`<a class="${cls}" href="#${target}">${esc(title)}</a>`;
const title=(n,d='')=>`<p class="eyebrow">SessionLab / оқу зертханасы</p><h1>${n}</h1><p class="muted">${d}</p>`;
const box=s=>`<section class="box">${s}</section>`;
const qlist=arr=>arr.length?`<div class="list">${arr.map(q=>`<a href="#theory/${q.id}"><span class="num">${q.id}.</span>${esc(q.title)}</a>`).join('')}</div>`:'<p>Сәйкес сұрақ табылмады.</p>';
const answers=q=>q.answer.map(x=>'<p>'+esc(x)+'</p>').join('');
const clock=()=>Date.now();
function wrap(t){dispose();dispose=()=>{};main.innerHTML=t;}
function stats(){const total=P.attempts.length,ok=P.attempts.filter(x=>x.ok).length;return [Object.keys(P.seen).length,total,ok];}
function startView(){
 const [s,n,g]=stats();
 wrap(`<section class="hero"><p class="eyebrow">СЕССИЯҒА ДАЙЫНДЫҚ · ҚАЗАҚША</p><h1>Физикалық және<br>коллоидтық химия</h1><p>90 емтихан сұрағы, есептеу құралдары және тәжірибелер. Алдымен өзің жауап бер, содан кейін үлгімен салыстыр.</p><div class="row">${a('Дайындықты бастау','theory','btn primary')}${a('Жазбаша емтихан','exam','btn')}</div></section><div class="grid">${box(`<div class="value">${s} / 90</div>Оқылған сұрақ<progress value="${s}" max="90" aria-label="Оқылған сұрақ"></progress>`)}${box(`<div class="value">${n?Math.round(g/n*100)+'%':'—'}</div>Тест дәлдігі <small>(${n} жауап)</small>`)}${box(`<div class="value">8</div>Виртуалды тәжірибе <div>${a('Зертханаға кіру','lab')}</div>`)}</div><div class="row"></div>${box(`<h2>20/80: неден бастаймыз?</h2><ol><li>Термодинамика: энергия балансы мен процесс бағытын ажырат.</li><li>Кинетика: жылдамдық пен тепе-теңдік бір ұғым емес.</li><li>Коллоидтар: бөлшек, орта және бет шекарасын анықта.</li></ol>${a('Жеке оқу жоспары','progress','btn')}`)}`);
}
function theory(id){
 const q=Q.find(q=>q.id===Number(id));if(q){
  wrap(title('Емтихан сұрағы №'+q.id,esc(q.topic))+box(`<h2>${esc(q.title)}</h2><p class="result">${esc(q.short)}</p><h3>Үлгі жауап</h3>${answers(q)}<div class="row">${btn(P.seen[q.id]?'Оқылды ✓':'Оқылды деп белгілеу','seen','primary')}${btn(P.stars[q.id]?'Бетбелгіні өшіру':'Бетбелгі қою','star')}${a('Тізімге оралу','theory','btn')}${q.id<90?a('Келесі сұрақ','theory/'+(q.id+1),'btn'):''}</div><small>Дерек: Физколлоид химия 20/80, №${q.id}. Үлгі жауап ресми бағалау емес.</small>`));
  qs('#seen').onclick=()=>{P.seen[q.id]=true;save();pulse();theory(q.id)};
  qs('#star').onclick=()=>{if(P.stars[q.id])delete P.stars[q.id];else P.stars[q.id]=true;save();theory(q.id)};return;
 }
 wrap(title('90 емтихан сұрағы','Тақырып, сөз немесе сұрақ нөмірі бойынша ізде.')+box(`<div class="row"><label class="field">Іздеу<input type="search" id="search" value="${esc(search)}" placeholder="Мысалы, адсорбция"></label><label class="field">Тақырып<select id="topic"><option value="">Барлығы</option><option value="@">Бетбелгілер</option>${[...new Set(Q.map(q=>q.topic))].map(x=>'<option>'+esc(x)+'</option>').join('')}</select></label></div><p id="count" aria-live="polite"></p><div id="list"></div>`));
 qs('#topic').value=cat; const filter=()=>{search=qs('#search').value;cat=qs('#topic').value;const base=Q.filter(q=>!cat||(cat==='@'?P.stars[q.id]:q.topic===cat));const results=search.trim()?(/^\d+$/.test(search.trim())?base.filter(q=>q.id===+search.trim()):E.find(search,base)):base;qs('#count').textContent=results.length+' сұрақ';qs('#list').innerHTML=qlist(results);};qs('#search').oninput=qs('#topic').onchange=filter;filter();
}
function cards(reveal=false){
 const q=Q[card];wrap(title('Карточкалар','Сұраққа дауыстап немесе жазып жауап бер. Содан кейін ғана үлгісін аш.')+box(`<div class="row spread"><span class="eyebrow">№${q.id} / 90</span><span class="muted">${esc(q.topic)}</span></div><h2>${esc(q.title)}</h2>${reveal?`<div class="result">${answers(q)}</div><div class="row">${btn('Қайталау керек','again')}${btn('Еске түсірдім','know','primary')}</div>`:btn('Жауапты ашу','reveal','primary')}<div class="row">${btn('Алдыңғы','prev')}${btn('Келесі','next')}${a('Тақырыпты ашу','theory/'+q.id,'btn')}</div>`));
 qs('#prev').onclick=()=>{card=(card+Q.length-1)%Q.length;cards()};qs('#next').onclick=()=>{card=(card+1)%Q.length;cards()};
 if(reveal){
 for(const [sel,ok] of [['#again',false],['#know',true]])qs(sel).onclick=()=>{let x=P.flash[q.id];P.flash[q.id]={count:(x?.count||0)+1,ok,due:clock()+(ok?24*3600e3:10*60e3)};save();card=(card+1)%Q.length;cards()};
 }else qs('#reveal').onclick=()=>cards(true);
}
function test(){
 if(!quiz){
 wrap(title('Тест','Жауаптан кейін түсіндірме шығады. Қателер келесі қайталауға сақталады.')+box(`<div class="row"><label class="field">Режим<select id="mode"><option value="all">Барлық тапсырма</option><option value="miss">Қате кеткен тапсырмалар</option></select></label><label class="field">Тақырып<select id="qt"><option value="">Барлығы</option>${[...new Set(E.quiz.map(x=>x[0]))].map(t=>'<option>'+t+'</option>').join('')}</select></label></div>${btn('Бастау','start','primary')}<p id="hint" role="status"></p>`));
 qs('#start').onclick=()=>{let recent=new Map(P.attempts.map(x=>[x.i,x.ok]));let ids=E.quiz.map((x,i)=>i).filter(i=>(!qs('#qt').value||E.quiz[i][0]===qs('#qt').value)&&(qs('#mode').value==='all'||recent.get(i)===false));if(!ids.length){qs('#hint').textContent='Бұл режимде қайталайтын тапсырма жоқ.';return;}quiz={ids,n:0,g:0,selected:null};test()};return;
 }
 if(quiz.n>=quiz.ids.length){wrap(title('Тест қорытындысы')+box(`<div class="value">${quiz.g} / ${quiz.ids.length}</div><p>Прогресс осы браузерде сақталды.</p>${btn('Тағы бір тест','reset','primary')}`));qs('#reset').onclick=()=>{quiz=null;test()};return;}
 const i=quiz.ids[quiz.n], [topic,q,options,right,why]=E.quiz[i];let selected=quiz.selected;
 wrap(title('Тренажер',esc(topic))+box(`<p class="eyebrow">${quiz.n+1} / ${quiz.ids.length}</p><progress max="${quiz.ids.length}" value="${quiz.n+(selected!==null?1:0)}" aria-label="Тест прогресі"></progress><h2>${esc(q)}</h2><div class="list">${options.map((opt,j)=>`<button type="button" data-opt="${j}" class="choice" ${selected!==null?`disabled data-state="${j===right?'ok':j===selected?'bad':''}"`:''}>${esc(opt)}</button>`).join('')}</div>${selected!==null?`<div class="row"><p class="result" role="status"><b>${selected===right?'Дұрыс.':'Бұл жауап дұрыс емес.'}</b> ${esc(why)}</p></div>${btn('Келесі тапсырма','nextq','primary')}`:''}<div class="row">${btn('Баптауға оралу','end')}</div>`));
 if(selected===null)all('[data-opt]').forEach(b=>b.onclick=()=>{if(quiz.selected!==null)return;quiz.selected=+b.dataset.opt;let ok=quiz.selected===right;quiz.g+=Number(ok);P.attempts.push({i,ok,at:clock()});save();pulse();test();qs('#nextq')?.focus()});
 else qs('#nextq').onclick=()=>{quiz.n++;quiz.selected=null;test()};
 qs('#end').onclick=()=>{quiz=null;test()};
}
function exam(){
 let S=P.session;
 if(!S){wrap(title('Жазбаша емтихан','Үш кездейсоқ сұрақ, 25 минут. Үлгі жауаптар тек тапсырғаннан кейін ашылады.')+box(`<h2>Жауапты қалай құруға болады?</h2><p>Анықтама → теңдеу → таңбалар мен бірліктер → қолдану шарты және қорытынды.</p>${btn('Билет алу','begin','primary')}`));
 qs('#begin').onclick=()=>{const chosen=new Set;while(chosen.size<3)chosen.add(Q[Math.floor(Math.random()*Q.length)].id);P.session={questions:[...chosen],answers:{},deadline:clock()+25*60e3,done:false,checks:{}};save();exam()};return;}
 const time=()=>Math.max(0,Math.ceil((S.deadline-clock())/1000));
 if(!S.done&&time()===0){S.done=true;P.exams.push({at:clock()});save();pulse();}
 const guide=['Анықтама дәл','Формула не негізгі тәуелділік көрсетілген','Таңба, бірлік не қолдану шарты түсіндірілген','Қорытынды немесе мысал бар'];
 wrap(title(S.done?'Жауаптарды талдау':'Жазбаша билет',S.done?'Төмендегі белгілер тек өзіңді тексеруге арналған.':'Аралық жауаптар осы браузерде автоматты түрде сақталады.')+(!S.done?'<p class="eyebrow">Қалған уақыт: <output id="timer"></output></p>':'<p class="eyebrow">Өзіндік баға: <output id="score"></output></p>')+S.questions.map(id=>{let q=Q.find(q=>q.id===id);return box(`<h2>№${id}. ${esc(q.title)}</h2>${S.done?`<h3>Сенің жауабың</h3><p>${esc(S.answers[id]||'Жауап жазылмаған.')}</p><h3>Үлгі жауап</h3>${answers(q)}${S.answers[id]?.trim()?`<fieldset><legend>Өзіндік тексеру</legend>${guide.map((g,i)=>`<label class="field" style="display:block"><input type="checkbox" data-check="${id}-${i}" ${S.checks[id+'-'+i]?'checked':''}> ${g}</label>`).join('')}</fieldset>`:''}`:`<label class="field">Жауап<textarea data-ans="${id}" maxlength="12000">${esc(S.answers[id]||'')}</textarea></label>`}`)}).join('')+`<div class="row">${S.done?btn('Жаңа билет','fresh','primary'):btn('Билетті тапсыру','submit','primary')}</div>`);
 if(!S.done){const tick=()=>{let t=time();qs('#timer').value=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(!t)exam();};const token=setInterval(tick,500);dispose=()=>clearInterval(token);tick();all('[data-ans]').forEach(x=>x.oninput=()=>{S.answers[x.dataset.ans]=x.value;save()});qs('#submit').onclick=()=>{if(!confirm('Билетті аяқтап, үлгі жауаптарды ашамыз ба?'))return;S.done=true;P.exams.push({at:clock()});save();pulse();exam();};}
 else{const score=()=>qs('#score').value=Math.round(Object.values(S.checks).filter(Boolean).length/12*100)+'/100';score();all('[data-check]').forEach(c=>c.onchange=()=>{S.checks[c.dataset.check]=c.checked;save();score()});qs('#fresh').onclick=()=>{P.session=null;save();exam()};}
}
function formulas(){
 wrap(title('Формулалар мен есептеу','Бірліктерді тексер. Ондық бөлшекті нүктемен де, үтірмен де енгізуге болады.')+box(`<label class="field">Формула<select id="f">${E.formulas.map((f,i)=>`<option value="${i}">${f[0]}</option>`).join('')}</select></label><div id="fields"></div>`));
 function render(){let f=E.formulas[+qs('#f').value];qs('#fields').innerHTML=`<p class="formula">${f[1]}</p><form id="calc"><div class="grid">${f[2].map(([l,v])=>`<label class="field">${l}<input inputmode="decimal" required value="${v}"></label>`).join('')}</div><p class="muted">${f[4]}</p><button class="primary">Есептеу</button> <output id="res" aria-live="polite"></output></form>`;qs('#calc').onsubmit=e=>{e.preventDefault();let r=f[3](...all('#calc input').map(x=>E.readNum(x.value)));qs('#res').value=r&&Number.isFinite(r[0])?new Intl.NumberFormat('kk-KZ',{maximumSignificantDigits:7}).format(r[0])+' '+r[1]:'Мәндерді және өлшем бірліктерін тексер.'};}
 qs('#f').onchange=render;render();
}
function lab(){
 wrap(title('Виртуалды зертхана','Модельді таңда, параметрді өзгертіп, нәтиженің неге өзгергенін түсіндір.')+`<div class="labgrid">${box('<canvas class="labstage" tabindex="0" aria-label="Симуляция. Кеңістік көрінісін көрсеткі пернелермен бұруға болады."></canvas><small>Броундық қозғалыс пен мицелланы сүйреп немесе көрсеткі пернелермен айналдыр.</small>')}${box('<label class="field">Тәжірибе<select aria-label="Тәжірибе"></select></label><label class="field"><span data-control></span><input type="range"><output></output></label><div class="row"><button data-pause></button><button data-reset>Қайта бастау</button></div><p data-labnote class="result"></p>')}</div>`);
 dispose=makeLab(main,E);
}
function tutor(){
 wrap(title('Оқу көмекшісі','Курс материалынан сәйкес жауап табады. Бұл режим генеративті ЖИ қолданбайды.')+box(`<form id="ask"><label class="field">Не білгің келеді?<input name="q" required placeholder="Мысалы, Гесс заңы немесе осмос"></label><div class="row"><button class="primary">Материалдан іздеу</button></div></form><div id="matches" aria-live="polite"></div>`));
 qs('#ask').onsubmit=e=>{e.preventDefault();let hits=E.find(new FormData(e.target).get('q'),Q).slice(0,3);qs('#matches').innerHTML=hits.length?hits.map(q=>`<details ${q===hits[0]?'open':''}><summary>${esc(q.title)}</summary><p>${esc(q.short)}</p>${answers(q)}${a('Дерек: оқу құралы, №'+q.id,'theory/'+q.id)}</details>`).join(''):'<p>Дәл жауап табылмады. Тақырыптың атауын немесе негізгі терминді жазып көр.</p>'};
}
function progress(){
 const [s,n,g]=stats();const due=Q.filter(q=>P.flash[q.id]?.due<=clock());let plan=P.plan;
 wrap(title('Прогресс пен жоспар','Жеке режимде деректер осы браузерде қалады.')+`<div class="grid">${box(`<div class="value">${s}/90</div>Оқылған сұрақ`)}${box(`<div class="value">${g}/${n}</div>Тест: дұрыс жауап / талпыныс`)}${box(`<div class="value">${P.exams.length}</div>Аяқталған жазбаша билет`)}</div><div class="row"></div>${box(`<h2>Қайталау</h2><p>Бүгін қайталайтын карточка: ${due.length}</p>${due.length?btn('Қайталауды бастау','due','primary'):''} ${a('Қате сұрақтарды тестте ашу','quiz','btn')}`)}${box(`<h2>Жеке оқу жоспары</h2><form id="plan"><div class="row"><label class="field">Қалған күн<input name="days" type="number" min="1" max="60" required value="${plan?.days||7}"></label><label class="field">Күн сайын, минут<input name="mins" type="number" min="10" max="360" required value="${plan?.mins||40}"></label><button class="primary">Жоспарлау</button></div></form>${plan?`<p class="result">Күніне шамамен ${Math.ceil((90-s)/plan.days)} жаңа сұрақ. ${Math.round(plan.mins*.55)} мин теория мен жазу, ${Math.round(plan.mins*.25)} мин тест, қалғаны қателерді қайталау.</p>`:''}`)}`);
 if(due.length)qs('#due').onclick=()=>{card=Q.indexOf(due[0]);location.hash='cards'};qs('#plan').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);P.plan={days:+f.get('days'),mins:+f.get('mins')};save();progress()};
}
async function account(){
 wrap(title('Жеке кабинет','Оқушының аты және жиынтық оқу нәтижелері серверге кіруге келісім бергенде ғана жіберіледі.')+box('<p id="accountbody" role="status">Серверді тексеру…</p>'));
 const status=qs('#accountbody');
 let resp;try{const h=await fetch('api/me');if(h.ok)resp=await h.json()}catch{}
 if(!status.isConnected)return;
 if(!resp){status.textContent='Бұл дербес режим: сервер ажыратылған, деректер тек осы браузерде. Ортақ журнал үшін README бойынша Node серверін іске қос.';return;}
 sync=resp.user?.role==='student'?resp.user:null;
 if(!resp.user){
 status.outerHTML=`<form id="login"><div class="row"><label class="field">Логин<input name="name" maxlength="40" required autocomplete="username"></label><label class="field">Құпиясөз<input name="password" minlength="10" maxlength="128" required type="password" autocomplete="current-password"></label></div><button class="primary">Кіру</button></form><p id="authmsg" role="status"></p><details><summary>Шақырумен тіркелу</summary><form id="join"><div class="row"><label class="field">Логин<input name="name" maxlength="40" required></label><label class="field">Құпиясөз<input name="password" minlength="10" maxlength="128" required type="password" autocomplete="new-password"></label><label class="field">Шақыру коды<input name="invite" required></label></div><label><input name="consent" type="checkbox" required> Оқылған сұрақ, тест және билет сандары мұғалімге көрінетінімен келісемін.</label><div class="row"><button>Тіркелу</button></div></form></details>`;
 for(const [sel,route] of [['#login','login'],['#join','join']])qs(sel).onsubmit=async e=>{e.preventDefault();try{const h=await fetch('api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});if(h.ok)account();else qs('#authmsg').textContent='Кіру орындалмады. Логинді, құпиясөзді немесе шақыру кодын тексер.'}catch{qs('#authmsg').textContent='Сервермен байланыс үзілді.'}};return;
 }
 status.outerHTML=`<p><b>${esc(resp.user.name)}</b> · ${resp.user.role==='teacher'?'Мұғалім':'Оқушы'}</p>${btn('Шығу','logout')}<div id="dashboard"></div>`;
 qs('#logout').onclick=async()=>{const res=await fetch('api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(res.ok){sync=null;account()}};
 if(resp.user.role!=='teacher'){pulse();return;}
 try{let h=await fetch('api/roster');if(!h.ok)return;let rows=(await h.json()).students;if(!qs('#dashboard'))return;qs('#dashboard').innerHTML='<h2>Оқу белсенділігі</h2><p>Тек шақырумен тіркелген оқушылар көрінеді. Бұл ресми журнал емес.</p><div class="row"><label class="field">Сүзгі<select id="filterio"><option value="">Барлығы</option><option value="new">Әлі кірмеген</option><option value="recent">Соңғы 24 сағатта кірген</option></select></label><a href="api/roster.csv" class="btn">CSV жүктеу</a></div><div id="people"></div>';const draw=()=>{const mode=qs('#filterio').value;qs('#people').innerHTML=rows.filter(x=>mode==='new'?!x.last:mode==='recent'?x.last&&clock()-x.last<=86400e3:true).map(x=>`<div class="result"><b>${esc(x.name)}</b> · ${x.last?new Date(x.last).toLocaleString('kk-KZ'):'Әлі кірмеген'} · сұрақ: ${x.seen||0} · тест: ${x.correct||0}/${x.attempts||0} · билет: ${x.exams||0}</div>`).join('')||'<p>Тізім бос.</p>'};qs('#filterio').onchange=draw;draw()}catch{}
}
function route(){
 const [page,id]=(location.hash.slice(1)||'home').split('/');
 nav.innerHTML=links.map(([p,l])=>`<a href="#${p}" ${p===page?'aria-current="page"':''}>${l}</a>`).join('');
 ({home:startView,theory,cards:()=>cards(),quiz:test,exam,formulas,lab,tutor,progress,account}[page]||startView)(id);window.scrollTo(0,0);
}
document.body.classList.toggle('light',P.theme==='light');document.querySelector('#theme').onclick=()=>{P.theme=P.theme==='light'?'dark':'light';document.body.classList.toggle('light',P.theme==='light');save()};
window.addEventListener('hashchange',route);route();
})();
