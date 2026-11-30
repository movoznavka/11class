/* stickers.js — стікери для письма пенсілом (до панелі ручки на уроці).
   Підключення: <script src="stickers.js"></script> ПІСЛЯ скрипта з ручкою (в кінці <body>).
   • Кнопка «стікер» з'являється в панелі ручки → вибір кольору → папірець з'являється на екрані.
   • Пенсіл/перо — пише на стікері; палець — тягне стікер; мишею — тягти за верхню смужку, писати по полю.
   • Кутик внизу праворуч — змінити розмір; ✕ — прибрати; кружечок — змінити колір.
   • Стікери прив'язані до розділу уроку (як чорнило) і зберігаються в браузері вчителя. */
(function(){
  if(window.Stickers) return;
  var COLORS=[['#F4F8FF','Білий'],['#FFD6E4','Рожевий'],['#D2F0DC','М\'ятний'],['#CFE3FA','Блакитний'],['#E3DAF7','Лавандовий']];
  var DPR=Math.max(1,window.devicePixelRatio||1);
  var css=
  '#stkLayer{position:absolute;left:0;top:0;width:0;height:0;z-index:9990;}'+
  '.stk{position:absolute;box-sizing:border-box;border-radius:3px 3px 14px 3px;touch-action:none;user-select:none;-webkit-user-select:none;'+
    'box-shadow:0 0 0 1px rgba(40,50,80,.14),0 10px 18px -8px rgba(20,30,60,.45);display:flex;flex-direction:column;}'+
  '.stk::after{content:"";position:absolute;right:0;bottom:0;width:26px;height:26px;border-radius:0 0 14px 0;pointer-events:none;'+
    'background:linear-gradient(135deg,rgba(0,0,0,0) 48%,rgba(0,0,0,.10) 50%,rgba(255,255,255,.55) 60%);}'+
  '.stk-h{height:24px;flex:none;display:flex;align-items:center;gap:6px;padding:0 6px;cursor:grab;background:rgba(40,50,90,.07);border-radius:3px 3px 0 0;touch-action:none;}'+
  '.stk-grip{flex:1;height:100%;background:radial-gradient(circle,rgba(0,0,0,.28) 1.2px,transparent 1.6px) 0 50%/8px 8px repeat-x;opacity:.8;}'+
  '.stk-b{width:18px;height:18px;border-radius:50%;border:0;padding:0;cursor:pointer;font:700 12px/18px system-ui,sans-serif;color:#5a4a30;background:rgba(255,255,255,.55);}'+
  '.stk-b.dot{border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(0,0,0,.2);}'+
  '.stk canvas{flex:1;min-height:0;width:100%;touch-action:none;display:block;cursor:crosshair;}'+
  '.stk-rs{position:absolute;right:0;bottom:0;width:28px;height:28px;cursor:nwse-resize;touch-action:none;z-index:2;}'+
  '#stkMenu{position:fixed;z-index:10001;display:none;gap:8px;align-items:center;padding:8px 10px;border-radius:16px;background:rgba(255,255,255,.96);box-shadow:0 14px 30px -12px rgba(19,33,59,.5);border:1px solid rgba(0,0,0,.08);}'+
  '#stkMenu.show{display:flex;}'+
  '#stkMenu button.c{width:30px;height:30px;border-radius:5px;border:1px solid rgba(0,0,0,.18);cursor:pointer;box-shadow:0 2px 4px rgba(0,0,0,.15);}'+
  '#stkMenu button.x{border:0;background:none;font:600 12px system-ui,sans-serif;color:#7a5a3a;cursor:pointer;padding:4px 6px;}'+
  '#stkBtn svg{width:20px;height:20px;display:block;}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  var layer=document.createElement('div'); layer.id='stkLayer'; document.body.appendChild(layer);
  var items=[];            // {el,cv,ctx,data}
  var uid=0;

  function storeKey(){ return 'pgStk:'+location.pathname; }
  function curKey(){
    try{ if(typeof sectionKey==='function') return sectionKey(); }catch(e){}
    try{ if(typeof activeTopic!=='undefined') return activeTopic+'_'+activeSub+(typeof activeSubsub!=='undefined'?'_'+activeSubsub:''); }catch(e){}
    try{ if(typeof topic!=='undefined'&&typeof sub!=='undefined') return topic+'_'+sub; }catch(e){}
    return '_';
  }
  var mem={};              // key -> [snap]
  try{ mem=JSON.parse(localStorage.getItem(storeKey())||'{}')||{}; }catch(e){ mem={}; }
  var loadedKey=null;

  function snap(it){
    var el=it.el, d={x:parseFloat(el.style.left)||0,y:parseFloat(el.style.top)||0,w:el.offsetWidth,h:el.offsetHeight,c:it.color,img:null};
    try{ d.img=it.cv.toDataURL('image/png'); }catch(e){}
    return d;
  }
  function persist(){
    var k=loadedKey==null?curKey():loadedKey;
    mem[k]=items.map(snap);
    if(!mem[k].length) delete mem[k];
    try{ localStorage.setItem(storeKey(),JSON.stringify(mem)); }catch(e){}
  }
  var pt=0; function persistSoon(){ clearTimeout(pt); pt=setTimeout(persist,250); }

  function toolState(){
    var sw=document.querySelector('#pnBar .pn-sw.selected');
    var color=sw?sw.dataset.color:'#111111', w=1.6;
    if(document.querySelector('#pnThick.selected')) w=7; else if(document.querySelector('#pnThin.selected')) w=3;
    var er=!!document.querySelector('#pnEraser.selected');
    return {color:color,w:w,er:er};
  }

  function fitCanvas(it,keep){
    var cv=it.cv, w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return;
    var nw=Math.round(w*DPR), nh=Math.round(h*DPR);
    if(cv.width===nw&&cv.height===nh) return;
    var old=null;
    if(keep&&cv.width&&cv.height){ old=document.createElement('canvas'); old.width=cv.width; old.height=cv.height; old.getContext('2d').drawImage(cv,0,0); }
    cv.width=nw; cv.height=nh;
    it.ctx.setTransform(DPR,0,0,DPR,0,0); it.ctx.lineCap='round'; it.ctx.lineJoin='round';
    if(old) it.ctx.drawImage(old,0,0,old.width/DPR,old.height/DPR);
  }

  function create(d){
    var it={color:d.c||COLORS[0][0]};
    var el=document.createElement('div'); el.className='stk'; el.style.background=it.color;
    el.style.left=d.x+'px'; el.style.top=d.y+'px'; el.style.width=d.w+'px'; el.style.height=d.h+'px';
    el.style.zIndex=9990+(++uid);
    var hd=document.createElement('div'); hd.className='stk-h';
    var grip=document.createElement('div'); grip.className='stk-grip';
    var dot=document.createElement('button'); dot.className='stk-b dot'; dot.title='Змінити колір'; dot.style.background=it.color;
    var x=document.createElement('button'); x.className='stk-b'; x.textContent='✕'; x.title='Прибрати стікер';
    hd.appendChild(grip); hd.appendChild(dot); hd.appendChild(x);
    var cv=document.createElement('canvas');
    var rs=document.createElement('div'); rs.className='stk-rs';
    el.appendChild(hd); el.appendChild(cv); el.appendChild(rs); layer.appendChild(el);
    it.el=el; it.cv=cv; it.ctx=cv.getContext('2d');
    items.push(it);
    fitCanvas(it,false);
    if(d.img){ var im=new Image(); im.onload=function(){ it.ctx.drawImage(im,0,0,cv.width/DPR,cv.height/DPR); }; im.src=d.img; }

    function front(){ el.style.zIndex=9990+(++uid); }
    el.addEventListener('pointerdown',front,true);

    // --- перетягування (за смужку; пальцем — за будь-яке місце) ---
    function startDrag(e){
      e.preventDefault(); e.stopPropagation(); front();
      var sx=e.clientX, sy=e.clientY, ox=parseFloat(el.style.left)||0, oy=parseFloat(el.style.top)||0, id=e.pointerId, tgt=e.currentTarget;
      try{ tgt.setPointerCapture(id); }catch(_){}
      hd.style.cursor='grabbing';
      function mv(ev){ if(ev.pointerId!==id) return; el.style.left=Math.max(0,ox+ev.clientX-sx)+'px'; el.style.top=Math.max(0,oy+ev.clientY-sy)+'px'; }
      function up(ev){ if(ev.pointerId!==id) return; tgt.removeEventListener('pointermove',mv); tgt.removeEventListener('pointerup',up); tgt.removeEventListener('pointercancel',up); hd.style.cursor=''; persistSoon(); }
      tgt.addEventListener('pointermove',mv); tgt.addEventListener('pointerup',up); tgt.addEventListener('pointercancel',up);
    }
    hd.addEventListener('pointerdown',function(e){ if(e.target.closest('.stk-b')) return; startDrag(e); });

    // --- кнопки ---
    x.addEventListener('pointerdown',function(e){ e.stopPropagation(); });
    x.addEventListener('click',function(e){ e.stopPropagation(); el.remove(); items.splice(items.indexOf(it),1); persist(); });
    dot.addEventListener('pointerdown',function(e){ e.stopPropagation(); });
    dot.addEventListener('click',function(e){
      e.stopPropagation();
      var i=0; for(var k=0;k<COLORS.length;k++) if(COLORS[k][0]===it.color) i=k;
      it.color=COLORS[(i+1)%COLORS.length][0]; el.style.background=it.color; dot.style.background=it.color; persist();
    });

    // --- зміна розміру ---
    rs.addEventListener('pointerdown',function(e){
      e.preventDefault(); e.stopPropagation(); front();
      var sx=e.clientX, sy=e.clientY, w0=el.offsetWidth, h0=el.offsetHeight, id=e.pointerId;
      try{ rs.setPointerCapture(id); }catch(_){}
      function mv(ev){ if(ev.pointerId!==id) return;
        el.style.width=Math.min(700,Math.max(150,w0+ev.clientX-sx))+'px';
        el.style.height=Math.min(600,Math.max(120,h0+ev.clientY-sy))+'px'; fitCanvas(it,true); }
      function up(ev){ if(ev.pointerId!==id) return; rs.removeEventListener('pointermove',mv); rs.removeEventListener('pointerup',up); rs.removeEventListener('pointercancel',up); persistSoon(); }
      rs.addEventListener('pointermove',mv); rs.addEventListener('pointerup',up); rs.addEventListener('pointercancel',up);
    });

    // --- письмо (пенсіл / миша по полю) і перетягування пальцем ---
    var drawing=false,lx=0,ly=0,mx=0,my=0,sw=0,pid=null;
    function pos(ev){ var r=cv.getBoundingClientRect(); return {x:ev.clientX-r.left,y:ev.clientY-r.top,p:ev.pressure||.5}; }
    cv.addEventListener('pointerdown',function(e){
      front();
      if(e.pointerType==='touch'){ startDrag(e); return; }       // палець = тягнути
      e.preventDefault(); e.stopPropagation();
      var ts=toolState(); drawing=true; pid=e.pointerId; try{ cv.setPointerCapture(pid); }catch(_){}
      var p=pos(e); lx=mx=p.x; ly=my=p.y; sw=0;
      var er=ts.er||(e.buttons&2)===2||(e.buttons&32)===32;
      if(!er){ it.ctx.globalCompositeOperation='source-over'; it.ctx.fillStyle=ts.color; it.ctx.beginPath(); it.ctx.arc(p.x,p.y,Math.max(.5,ts.w*.35),0,6.283); it.ctx.fill(); }
    });
    function seg(ev,er,ts){
      var p=pos(ev), dx=p.x-lx, dy=p.y-ly, dist=Math.hypot(dx,dy); if(dist<.6) return;
      var w;
      if(er) w=ts.w*3+4;
      else{
        var nib=.4+.6*Math.abs(Math.sin(Math.atan2(dy,dx)+.7)), pr=.65+(p.p||.5)*.7, sp=Math.min(1.1,Math.max(.7,1.15-dist/40));
        var t=ts.w*1.35*nib*pr*sp; sw=sw?sw*.72+t*.28:t; w=sw;
      }
      var cx=(lx+p.x)/2, cy=(ly+p.y)/2, c=it.ctx;
      c.globalCompositeOperation=er?'destination-out':'source-over'; c.strokeStyle=ts.color; c.lineWidth=Math.max(.6,w);
      c.beginPath(); c.moveTo(mx,my); c.quadraticCurveTo(lx,ly,cx,cy); c.stroke();
      mx=cx; my=cy; lx=p.x; ly=p.y;
    }
    cv.addEventListener('pointermove',function(e){
      if(!drawing||e.pointerId!==pid) return; e.preventDefault();
      var ts=toolState(), er=ts.er||(e.buttons&2)===2||(e.buttons&32)===32;
      var evs=(e.getCoalescedEvents&&e.getCoalescedEvents().length)?e.getCoalescedEvents():[e];
      evs.forEach(function(ev){ seg(ev,er,ts); });
    });
    function end(e){ if(!drawing||e.pointerId!==pid) return; drawing=false; pid=null; persistSoon(); }
    cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
    cv.addEventListener('contextmenu',function(e){ e.preventDefault(); });
    return it;
  }

  function clearDom(){ items.forEach(function(it){ it.el.remove(); }); items=[]; }
  function load(key){
    clearDom(); loadedKey=key;
    (mem[key]||[]).forEach(function(d){ create(d); });
  }
  function save(key){ // перед зміною розділу
    mem[key==null?curKey():key]=items.map(snap);
    if(!mem[key==null?curKey():key].length) delete mem[key==null?curKey():key];
    try{ localStorage.setItem(storeKey(),JSON.stringify(mem)); }catch(e){}
  }

  function add(color){
    var w=230,h=210;
    var x=(window.pageXOffset||0)+Math.max(10,(document.documentElement.clientWidth-w)/2+(Math.random()*80-40));
    var y=(window.pageYOffset||0)+Math.max(10,(window.innerHeight-h)/2+(Math.random()*60-30));
    create({x:x,y:y,w:w,h:h,c:color}); persist();
  }

  // --- кнопка в панелі ручки + вибір кольору ---
  var menu=document.createElement('div'); menu.id='stkMenu';
  COLORS.forEach(function(c){ var b=document.createElement('button'); b.className='c'; b.style.background=c[0]; b.title=c[1]; b.addEventListener('click',function(){ add(c[0]); menu.classList.remove('show'); }); menu.appendChild(b); });
  var clr=document.createElement('button'); clr.className='x'; clr.textContent='Прибрати всі';
  clr.addEventListener('click',function(){ if(items.length&&confirm('Прибрати всі стікери з цього розділу?')){ clearDom(); persist(); } menu.classList.remove('show'); });
  menu.appendChild(clr); document.body.appendChild(menu);

  var tb=document.getElementById('pnBar');
  var btn=document.createElement('button'); btn.className='pn-tb'; btn.id='stkBtn'; btn.title='Стікер';
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none"><path d="M5 4.5h14a1 1 0 0 1 1 1V14l-6 6H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 14h-5a1 1 0 0 0-1 1v5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  if(tb){
    var last=document.getElementById('pnLastSep');
    var sep=document.createElement('div'); sep.className='pn-sep';
    if(last){ tb.insertBefore(btn,last); tb.insertBefore(sep,btn); } else tb.appendChild(btn);
  }
  btn.addEventListener('click',function(e){
    e.stopPropagation();
    var r=btn.getBoundingClientRect();
    menu.classList.toggle('show');
    menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,r.left+r.width/2-menu.offsetWidth/2))+'px';
    menu.style.bottom=(innerHeight-r.top+12)+'px';
  });
  document.addEventListener('pointerdown',function(e){ if(!e.target.closest('#stkMenu,#stkBtn')) menu.classList.remove('show'); },true);

  window.Stickers={add:add,load:load,save:save};
  setTimeout(function(){ load(curKey()); },0);
  // якщо сторінка не викликає Stickers.save/load, самі помічаємо зміну розділу
  setInterval(function(){ var k=curKey(); if(loadedKey!==null&&k!==loadedKey){ save(loadedKey); load(k); } },350);
})();
