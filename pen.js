/* pen.js — єдина ручка для малювання поверх сторінки (уроки і тести).
   Підключення: <script src="pen.js"></script> в кінці <body>.
   Каліграфічне перо, чорний колір за замовчуванням, 3 товщини, ластик (також кнопка/«гумка» пенсіла),
   згортання панелі. Чорнило прокручується разом зі сторінкою.
   Сумісне зі старим API сторінок: isDrawingActive, clearDrawing, resizeDrawCanvas,
   getDrawingSnapshot, setDrawingSnapshot. */
(function(){
  if(window.__penLoaded) return; window.__penLoaded=true;

  var CSS=
  '#pnCanvas{position:absolute;top:0;left:0;z-index:9998;pointer-events:none;}'+
  '#pnBtn{position:fixed;right:20px;bottom:20px;width:58px;height:58px;border-radius:50%;border:1px solid rgba(255,255,255,.5);'+
    'background:linear-gradient(150deg,rgba(255,255,255,.35),rgba(255,255,255,0) 60%),linear-gradient(155deg,var(--c1-a,#5b7fb0),var(--c1-b,#375E88));'+
    'backdrop-filter:blur(10px) saturate(160%);-webkit-backdrop-filter:blur(10px) saturate(160%);'+
    'box-shadow:0 14px 28px -10px var(--c1-sh,rgba(55,94,136,.4)),inset 0 1px 1px rgba(255,255,255,.6),inset 0 -6px 10px -4px rgba(0,0,0,.15);'+
    'color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:9999;padding:0;'+
    'transition:transform .18s cubic-bezier(.34,1.56,.64,1),background .2s ease,box-shadow .2s ease;}'+
  '#pnBtn svg{width:24px;height:24px;display:block;transition:transform .25s ease,opacity .15s ease;}'+
  '#pnBtn:active{transform:scale(.90);}'+
  '#pnBtn.on{background:linear-gradient(150deg,rgba(255,255,255,.35),rgba(255,255,255,0) 60%),linear-gradient(155deg,#FF8A65,#E5484D);'+
    'box-shadow:0 14px 28px -10px rgba(229,72,77,.55),inset 0 1px 1px rgba(255,255,255,.6),inset 0 -6px 10px -4px rgba(0,0,0,.15);}'+
  '#pnBtn.on svg{transform:rotate(90deg);}'+
  '#pnBar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(130%) scale(.94);opacity:0;display:flex;align-items:center;gap:12px;'+
    'background:linear-gradient(150deg,rgba(255,255,255,.6),rgba(255,255,255,.15));backdrop-filter:blur(20px) saturate(180%);-webkit-backdrop-filter:blur(20px) saturate(180%);'+
    'border:1px solid rgba(255,255,255,.7);padding:9px 16px;border-radius:999px;box-shadow:0 24px 48px -20px rgba(19,33,59,.45),inset 0 1px 1px rgba(255,255,255,.9);'+
    'z-index:9999;transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s ease;pointer-events:none;}'+
  '#pnBar.show{transform:translateX(-50%) translateY(0) scale(1);opacity:1;pointer-events:auto;}'+
  '#pnBar.mini{transform:translateX(-50%) translateY(130%) scale(.94);opacity:0;pointer-events:none;}'+
  '#pnMini{position:fixed;left:50%;bottom:20px;transform:translateX(-50%) translateY(130%) scale(.9);opacity:0;width:40px;height:26px;border-radius:14px;'+
    'border:1px solid rgba(255,255,255,.5);background:linear-gradient(155deg,var(--c1-a,#5b7fb0),var(--c1-b,#375E88));box-shadow:0 10px 20px -10px var(--c1-sh,rgba(55,94,136,.4));'+
    'display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:9999;padding:0;transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s ease;pointer-events:none;}'+
  '#pnMini svg{width:18px;height:18px;}'+
  '#pnMini.show{transform:translateX(-50%) translateY(0) scale(1);opacity:1;pointer-events:auto;}'+
  '.pn-sw{position:relative;width:25px;height:25px;border-radius:50%;border:none;box-shadow:0 3px 8px -2px rgba(19,33,59,.35),inset 0 1px 1px rgba(255,255,255,.5);cursor:pointer;padding:0;transition:transform .15s cubic-bezier(.34,1.56,.64,1);}'+
  '.pn-sw::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #13213B;opacity:0;transform:scale(.7);transition:opacity .15s ease,transform .15s cubic-bezier(.34,1.56,.64,1);}'+
  '.pn-sw.selected{transform:scale(1.08);}'+
  '.pn-sw.selected::after{opacity:1;transform:scale(1);}'+
  '.pn-tb{width:34px;height:34px;border-radius:50%;border:none;padding:0;background:rgba(255,255,255,.5);color:#13213B;display:flex;align-items:center;justify-content:center;cursor:pointer;'+
    'transition:background .15s ease,color .15s ease,transform .15s cubic-bezier(.34,1.56,.64,1);}'+
  '.pn-tb svg{width:16px;height:16px;}'+
  '.pn-tb .dot{border-radius:50%;background:currentColor;}'+
  '#pnXthin .dot{width:3.5px;height:3.5px;}#pnThin .dot{width:7px;height:7px;}#pnThick .dot{width:12.5px;height:12.5px;}'+
  '.pn-tb.selected{background:var(--c1-b,#375E88);color:#fff;transform:scale(1.06);}'+
  '.pn-sep{width:1px;height:22px;background:rgba(19,33,59,.14);flex:none;}'+
  '@media (max-width:480px){#pnBar{max-width:94vw;overflow-x:auto;padding:8px 13px;gap:9px;}.pn-sw{width:21px;height:21px;}.pn-tb{width:30px;height:30px;}.pn-tb svg{width:14px;height:14px;}}';

  var HTML=
  '<canvas id="pnCanvas"></canvas>'+
  '<button id="pnBtn" title="Малювати"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20L4.6 16.6C4.7 15.9 5.03 15.26 5.55 14.79L15.3 5.7C16.09 4.96 17.34 4.99 18.09 5.78L18.34 6.04C19.08 6.83 19.04 8.08 18.25 8.81L8.5 17.9C8 18.37 7.37 18.66 6.7 18.75L4 20Z" stroke="white" stroke-width="1.7" stroke-linejoin="round"/><path d="M13.5 7.5L16.5 10.3" stroke="white" stroke-width="1.7" stroke-linecap="round"/></svg></button>'+
  '<div id="pnBar">'+
    '<button class="pn-sw selected" style="background:#111111" data-color="#111111"></button>'+
    '<button class="pn-sw" style="background:#F5304A" data-color="#F5304A"></button>'+
    '<button class="pn-sw" style="background:#3355EE" data-color="#3355EE"></button>'+
    '<button class="pn-sw" style="background:#17A863" data-color="#17A863"></button>'+
    '<div class="pn-sep"></div>'+
    '<button class="pn-tb selected" id="pnXthin" title="Дуже тонка лінія"><span class="dot"></span></button>'+
    '<button class="pn-tb" id="pnThin" title="Тонка лінія"><span class="dot"></span></button>'+
    '<button class="pn-tb" id="pnThick" title="Товста лінія"><span class="dot"></span></button>'+
    '<div class="pn-sep"></div>'+
    '<button class="pn-tb" id="pnEraser" title="Ластик"><svg viewBox="0 0 24 24" fill="none"><path d="M18.5 13.5L10.5 21.5H5.5L2.5 18.5C2.11 18.11 2.11 17.48 2.5 17.09L13.5 6.09C13.89 5.7 14.52 5.7 14.91 6.09L18.5 9.68C19.5 10.68 19.5 12.5 18.5 13.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 13.5L15 19.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>'+
    '<button class="pn-tb" id="pnClear" title="Очистити все"><svg viewBox="0 0 24 24" fill="none"><path d="M5 7H19" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M9.5 7V4.8C9.5 4.36 9.86 4 10.3 4H13.7C14.14 4 14.5 4.36 14.5 4.8V7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 7L7.6 19.2C7.63 19.9 8.2 20.5 8.9 20.5H15.1C15.8 20.5 16.37 19.9 16.4 19.2L17 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
    '<div class="pn-sep" id="pnLastSep"></div>'+
    '<button class="pn-tb" id="pnMin" title="Згорнути панель"><svg viewBox="0 0 24 24" fill="none"><path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
  '</div>'+
  '<button id="pnMini" title="Розгорнути панель"><svg viewBox="0 0 24 24" fill="none"><path d="M6 15L12 9L18 15" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';

  function init(){
    var st=document.createElement('style'); st.id='pnCss'; st.textContent=CSS; document.head.appendChild(st);
    var host=document.createElement('div'); host.innerHTML=HTML;
    while(host.firstChild) document.body.appendChild(host.firstChild);

    var canvas=document.getElementById('pnCanvas'), ctx=canvas.getContext('2d');
    var toggleBtn=document.getElementById('pnBtn'), toolbar=document.getElementById('pnBar'), toolbarMini=document.getElementById('pnMini');
    var minimizeBtn=document.getElementById('pnMin'), xthinBtn=document.getElementById('pnXthin'), thinBtn=document.getElementById('pnThin'), thickBtn=document.getElementById('pnThick');
    var eraserBtn=document.getElementById('pnEraser'), clearBtn=document.getElementById('pnClear');
    var swatches=document.querySelectorAll('.pn-sw');

    var drawingActive=false, isDrawing=false, currentColor='#111111', currentWidth=1.6, eraserMode=false;
    var lastX=0,lastY=0,midX=0,midY=0,smoothW=0, activePointerId=null;
    window.isDrawingActive=function(){ return drawingActive; };

    function docHeight(){ return Math.max(document.documentElement.scrollHeight,document.body.scrollHeight,window.innerHeight); }
    function resizeCanvas(){
      var w=document.documentElement.clientWidth, h=docHeight(), dpr=window.devicePixelRatio||1;
      var prev=document.createElement('canvas'); prev.width=canvas.width; prev.height=canvas.height;
      if(canvas.width&&canvas.height) prev.getContext('2d').drawImage(canvas,0,0);
      canvas.width=w*dpr; canvas.height=h*dpr; canvas.style.width=w+'px'; canvas.style.height=h+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.lineCap='round'; ctx.lineJoin='round';
      if(prev.width&&prev.height) ctx.drawImage(prev,0,0,prev.width/dpr,prev.height/dpr);
    }
    window.resizeDrawCanvas=resizeCanvas;
    resizeCanvas();
    window.addEventListener('resize',resizeCanvas);
    window.addEventListener('orientationchange',resizeCanvas);
    if(window.ResizeObserver) new ResizeObserver(function(){ resizeCanvas(); }).observe(document.body);

    window.clearDrawing=function(){ ctx.clearRect(0,0,canvas.width,canvas.height); };
    window.getDrawingSnapshot=function(){ try{ return (canvas.width&&canvas.height)?canvas.toDataURL('image/png'):null; }catch(e){ return null; } };
    var snapTok=0;
    window.setDrawingSnapshot=function(d){
      var tok=++snapTok;
      ctx.clearRect(0,0,canvas.width,canvas.height); if(!d) return;
      var img=new Image(), dpr=window.devicePixelRatio||1;
      img.onload=function(){ if(tok!==snapTok) return; ctx.drawImage(img,0,0,canvas.width/dpr,canvas.height/dpr); }; img.src=d;
    };
    // назви зі старих сторінок
    window.resizeDraw=resizeCanvas; window.getSnap=window.getDrawingSnapshot; window.setSnap=window.setDrawingSnapshot;
    window.isDrawing_=window.isDrawingActive;

    function setActive(on){
      drawingActive=on; toolbar.classList.toggle('show',on); toolbar.classList.remove('mini'); toolbarMini.classList.remove('show');
      toggleBtn.classList.toggle('on',on); toggleBtn.title=on?'Вимкнути малювання':'Малювати';
    }
    toggleBtn.addEventListener('click',function(){ setActive(!drawingActive); });
    minimizeBtn.addEventListener('click',function(){ toolbar.classList.remove('show'); toolbar.classList.add('mini'); toolbarMini.classList.add('show'); });
    toolbarMini.addEventListener('click',function(){ toolbar.classList.remove('mini'); toolbar.classList.add('show'); toolbarMini.classList.remove('show'); });

    swatches.forEach(function(sw){ sw.addEventListener('click',function(){
      swatches.forEach(function(s){ s.classList.remove('selected'); }); sw.classList.add('selected');
      currentColor=sw.dataset.color; eraserMode=false; eraserBtn.classList.remove('selected'); }); });
    function setW(btn,w){ btn.addEventListener('click',function(){ currentWidth=w; [xthinBtn,thinBtn,thickBtn].forEach(function(b){ b.classList.remove('selected'); }); btn.classList.add('selected'); }); }
    setW(xthinBtn,1.6); setW(thinBtn,3); setW(thickBtn,7);
    eraserBtn.addEventListener('click',function(){ eraserMode=!eraserMode; eraserBtn.classList.toggle('selected',eraserMode); });
    clearBtn.addEventListener('click',function(){ window.clearDrawing(); });

    function pointerPos(e){ var r=canvas.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top,pressure:e.pressure||.5}; }
    function isOnControls(e){ return !!(e.target.closest&&e.target.closest('#pnBar,#pnMini,#pnBtn')); }

    document.addEventListener('pointerdown',function(e){
      if(!drawingActive||e.pointerType!=='pen'||isOnControls(e)) return;
      e.preventDefault(); isDrawing=true; activePointerId=e.pointerId;
      var p=pointerPos(e); lastX=midX=p.x; lastY=midY=p.y; smoothW=0;
      var er=eraserMode||(e.buttons&2)===2||(e.buttons&32)===32;
      if(!er){ ctx.globalCompositeOperation='source-over'; ctx.fillStyle=currentColor; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(.5,currentWidth*.35),0,Math.PI*2); ctx.fill(); }
    },{passive:false});

    var NIB=-0.7; // кут каліграфічного пера
    function strokePoint(ev,erasing){
      var p=pointerPos(ev), dx=p.x-lastX, dy=p.y-lastY, dist=Math.hypot(dx,dy); if(dist<.6) return;
      var w;
      if(erasing) w=currentWidth*3;
      else{
        var ang=Math.atan2(dy,dx), nib=.4+.6*Math.abs(Math.sin(ang-NIB)), pr=.65+(p.pressure||.5)*.7, sp=Math.min(1.1,Math.max(.7,1.15-dist/40));
        var t=currentWidth*1.35*nib*pr*sp; smoothW=smoothW?smoothW*.72+t*.28:t; w=smoothW;
      }
      var mx=(lastX+p.x)/2, my=(lastY+p.y)/2;
      ctx.globalCompositeOperation=erasing?'destination-out':'source-over'; ctx.strokeStyle=currentColor; ctx.lineWidth=Math.max(.6,w);
      ctx.beginPath(); ctx.moveTo(midX,midY); ctx.quadraticCurveTo(lastX,lastY,mx,my); ctx.stroke();
      midX=mx; midY=my; lastX=p.x; lastY=p.y;
    }
    document.addEventListener('pointermove',function(e){
      if(!drawingActive||!isDrawing||e.pointerId!==activePointerId) return; e.preventDefault();
      var er=eraserMode||(e.buttons&2)===2||(e.buttons&32)===32;
      var evs=(e.getCoalescedEvents&&e.getCoalescedEvents().length)?e.getCoalescedEvents():[e];
      evs.forEach(function(ev){ strokePoint(ev,er); });
    },{passive:false});
    function stop(e){ if(e&&e.pointerId!==undefined&&e.pointerId!==activePointerId) return; isDrawing=false; activePointerId=null; }
    document.addEventListener('pointerup',stop); document.addEventListener('pointercancel',stop);
    document.addEventListener('contextmenu',function(e){ if(drawingActive) e.preventDefault(); });
    document.addEventListener('touchmove',function(e){
      if(drawingActive&&e.touches&&e.touches[0]&&e.touches[0].touchType==='stylus') e.preventDefault();
    },{passive:false});
    window.dispatchEvent(new Event('pen-ready'));
  }
  if(document.body) init(); else document.addEventListener('DOMContentLoaded',init);
})();
