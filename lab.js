globalThis.makeLab = function(root,E) {
 const cv=root.querySelector('canvas'), ctx=cv.getContext('2d'); if(!ctx)return ()=>{};
 const mode=root.querySelector('select'), slider=root.querySelector('input'), cb=root.querySelector('[data-control]'), out=root.querySelector('output'), pause=root.querySelector('[data-pause]');
 const opts=[
 ['Броундық қозғалыс','Температура, K',260,420,298,'Температура өскенде, радиус пен тұтқырлық тұрақты болса, диффузия коэффициенті өседі: D = kᴮT/(6πηr). Бөлшек өлшемі мен қадамдар шартты.'],
 ['Тиндаль эффектісі','Бөлшектер саны (модель)',5,140,65,'Сәуле жолының көрінуі шашырауға тәуелді. Бұл сурет тек сапалық салыстыру; концентрациядан немесе жарықтан нақты оптикалық есеп шығармайды.'],
 ['Мицелла','Құрылым бөлігі',1,4,4,'Ядро бетіне потенциал анықтайтын иондар адсорбцияланады. Қарсыиондардың бір бөлігі тығыз қабатта, басқалары диффузиялық қабатта болады.'],
 ['Адсорбция','Cₑ, ммоль/л',0,10,4,'Ленгмюр шектеулі бір қабатты сипаттайды; Фрейндлих берілген диапазондағы эмпирикалық модель. Параметрлер оқу үшін таңдалған.'],
 ['Седиментация','Радиус, мкм',5,55,25,'Стокс бойынша жылдамдық радиустың квадратына пропорционал. Беттегі анимация уақытты тездетіп көрсетеді.'],
 ['Диффузия','Бастапқы бөлшектер саны',20,160,90,'Бөлшектердің ретсіз қозғалысы уақыт өте концентрацияны біркелкі етеді. Модельде барьер бастапқыда ғана қолданылады.'],
 ['Осмос','Сол жақ C, ммоль/л',100,600,250,'Мембранадан еріткіш өтеді. Концентрациясы жоғары сол жақта су деңгейі жоғарылайды. Деңгей өзгерісі шартты көрсетілген.'],
 ['Кинетика','Температура, K',260,380,298,'Бірінші ретті модель: C/C₀ = exp(−kt). Бұл графикте Eₐ = 25 кДж/моль, k(298 K) = 0,15 с⁻¹.']
 ];
 mode.replaceChildren(...opts.map((x,i)=>Object.assign(document.createElement('option'),{value:i,textContent:x[0]})));
 let particles=[],i=0,angle=.42,tilt=.25,drag=null,elapsed=0,frame=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), rand=()=>Math.random()*2-1;
 const reset=()=>{elapsed=0;particles=Array.from({length:160},()=>[rand(),rand(),rand()]);if(i===5)particles.forEach(p=>p[0]=-Math.abs(p[0]));};
 const label=()=>{const a=opts[i],v=+slider.value;cb.textContent=a[1];let detail=i===2?['Ядро','Потенциал анықтайтын иондар','Тығыз қарсыиондар қабаты','Диффузиялық қабат'][v-1]:i===3?'qₗ ≈ '+E.langmuir(v,.65,6).toFixed(2)+' ммоль/г':i===4?E.formulas[5][3](v,1000,1)[0].toFixed(3)+' мм/с':String(v);out.value=detail;root.querySelector('[data-labnote]').textContent=a[5];};
 function select(){i=Number(mode.value);let a=opts[i];slider.min=a[2];slider.max=a[3];slider.value=a[4];reset();label();}
 mode.onchange=select;slider.oninput=label;root.querySelector('[data-reset]').onclick=reset;
 pause.textContent=paused?'Бастау':'Кідірту';pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Бастау':'Кідірту';};
 cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);};cv.onpointermove=e=>{if(!drag)return;angle+=(e.clientX-drag[0])*.01;tilt=clamp(tilt+(e.clientY-drag[1])*.01,-1,1);drag=[e.clientX,e.clientY];};cv.onpointerup=cv.onpointercancel=()=>drag=null;
 cv.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();angle+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.12;tilt=clamp(tilt+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.12,-1,1);}};
 function draw(ts){
  const dt=Math.min(.05,(ts-(last||ts))/1000);last=ts;if(!paused&&!document.hidden)elapsed+=dt;
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h){frame=requestAnimationFrame(draw);return;}
  const d=Math.min(devicePixelRatio||1,2);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
  ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#081522';ctx.fillRect(0,0,w,h);
  const v=+slider.value,H=h*.33;
  function line(x,y,X,Y,col,width=1){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();}
  function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();}
  function labelAt(s,x,y){ctx.fillStyle='#c7dce5';ctx.font='14px system-ui';ctx.fillText(s,x,y);}
  if(i===3||i===7){
    const x=35,y=h-34,W=w-53,Y=h-70;line(x,y,x+W,y,'#668092');line(x,y,x,y-Y,'#668092');labelAt(i===3?'Cₑ':'t, с',w-45,h-10);labelAt(i===3?'q':'C/C₀',5,24);
    const fn=i===3?(t=>E.langmuir(t,.65,6)):(t=>Math.exp(-.15*Math.exp(25000/8.314*(1/298-1/v))*t));
    function chart(f,col,max,scale){let px=x,py=y-f(0)*Y/scale;for(let j=1;j<=100;j++){const tx=x+j*W/100,ty=y-f(max*j/100)*Y/scale;line(px,py,tx,ty,col,2);px=tx;py=ty;}}
    chart(fn,'#78e5bd',10,i===3?7:1);if(i===3){chart(t=>E.freundlich(t,1.25,2),'#b7afff',10,7);dot(x+v*W/10,y-fn(v)*Y/7,5,'#fff');labelAt('Ленгмюр / Фрейндлих',x+8,25);}
  } else {
    if(i!==2){ctx.strokeStyle='#4a7a91';ctx.strokeRect(w*.13,h*.14,w*.74,h*.72);ctx.fillStyle='#143043';ctx.fillRect(w*.13,h*.32,w*.74,h*.54);}
    if(i===1){ctx.fillStyle='#d4f8cf';ctx.fillRect(8,h*.49,w*.17,4);ctx.fillStyle='rgba(170,255,220,'+(.05+v/540)+')';ctx.fillRect(w*.13,h*.455,w*.73,h*.085);labelAt('Сәуле',12,h*.42);}
    if(i===6){const a=clamp(elapsed*.06,0,.7)*v/600;ctx.fillStyle='#196779';ctx.fillRect(w*.16,h*(.39-a*.22),w*.335,h*(.45+a*.22));ctx.fillStyle='#244877';ctx.fillRect(w*.505,h*(.39+a*.22),w*.335,h*(.45-a*.22));line(w*.5,h*.14,w*.5,h*.86,'#d2e0e9',3);}
    if(i===2)dot(w/2,h/2,H*.35,'#356376');
    const count=i===1||i===5?v: i===2?100:50;
    let pDraw=[];
    for(let j=0;j<count;j++){
      let p=particles[j],a=p[0],b=p[1],c=p[2],col='#80e6be',size=2.3;
      if(i===0||i===5){if(!paused&&!document.hidden){const step=Math.sqrt(dt)*(i===0?Math.sqrt(E.ratio(v,1,1)/298)*.58:.43);for(let k=0;k<3;k++)p[k]=clamp(p[k]+rand()*step,-1,1);} [a,b,c]=p;}
      if(i===1){size=1.5;col=Math.abs(b)<.14?'#c4ffe8':'#416781';}
      if(i===2){const layer=Math.floor(j/25)+1;if(layer>v)continue;const phi=j*2.39996,zz=1-2*(j%25+.5)/25,rr=Math.sqrt(1-zz*zz),rad=[.37,.5,.65,.88][layer-1];a=rad*rr*Math.cos(phi);b=rad*zz;c=rad*rr*Math.sin(phi);size=layer===1?4:3;col=['#69c9e6','#ffbf85','#83edc1','#b7afff'][layer-1];}
      if(i===4)b=((p[1]+1+elapsed*v*v*.0022)%2)-1;
      if(i===6){a+=Math.sin(elapsed+j)*.04;col=a<0?'#ffd290':'#a0e5ff';size=a<0?3.5:2;}
      const ax=i===2||i===0?a*Math.cos(angle)-c*Math.sin(angle):a, az=i===2||i===0?a*Math.sin(angle)+c*Math.cos(angle):c;
      const by=i===2||i===0?b*Math.cos(tilt)-az*Math.sin(tilt):b, depth=i===2||i===0?b*Math.sin(tilt)+az*Math.cos(tilt):az;
      const P=1/(1+depth*.20);pDraw.push([w/2+ax*(i===2?H:w*.27)*P,h/2+by*H*P,size*P,col,depth]);
    }pDraw.sort((a,b)=>b[4]-a[4]).forEach(p=>dot(...p.slice(0,4)));
  }
  frame=requestAnimationFrame(draw);
 }
 select(); frame=requestAnimationFrame(draw);
 return ()=>cancelAnimationFrame(frame);
};
