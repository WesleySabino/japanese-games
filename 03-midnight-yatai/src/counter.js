// Touch taps finish on release even when the browser suppresses a click
// after a drag. A deliberate drag only plates food over the lacquer tray.
export function counter(menu, tray, place) {
  let hand,handled;
  function overTray(event) {
    const r=tray.getBoundingClientRect();
    return event.clientX>=r.left && event.clientX<=r.right &&
      event.clientY>=r.top && event.clientY<=r.bottom;
  }
  function clear() {
    hand?.image?.remove();
    tray.classList.remove('dropTarget');
    hand=null;
  }
  menu.addEventListener('pointerdown',event=>{
    const button=event.target.closest('button:enabled');
    if (!button || event.button!==0 || !event.isPrimary || hand) return;
    handled=null;
    hand={button,x:event.clientX,y:event.clientY,id:event.pointerId};
    button.setPointerCapture(event.pointerId);
  });
  menu.addEventListener('pointermove',event=>{
    if (hand?.id!==event.pointerId) return;
    if (!hand.image) {
      const threshold=event.pointerType==='touch'?13:9;
      if (Math.hypot(event.clientX-hand.x,event.clientY-hand.y)<threshold) return;
      hand.image=hand.button.querySelector('.dish').cloneNode();
      hand.image.className='inHand';
      document.body.append(hand.image);
    }
    hand.image.style.translate=event.clientX+'px '+event.clientY+'px';
    tray.classList.toggle('dropTarget',overTray(event));
  });
  menu.addEventListener('pointerup',event=>{
    if (hand?.id!==event.pointerId) return;
    const {button,image}=hand;
    clear();
    if (!image && event.pointerType!=='touch') return;
    // A browser can synthesize a delayed click after pointer capture.
    // Ignore it until the next press, while allowing keyboard activation.
    handled=button;
    if (!image) place(button.dataset.id,button);
    else if (overTray(event)) place(button.dataset.id);
  });
  menu.addEventListener('pointercancel',event=>{
    if (event.pointerId===hand?.id) clear();
  });
  menu.addEventListener('lostpointercapture',event=>{
    if (event.pointerId===hand?.id) clear();
  });
  window.addEventListener('blur',clear);
  menu.onclick=event=>{
    const button=event.target.closest('button');
    if (!button || (button===handled && event.detail)) return;
    place(button.dataset.id,button);
  };
}

export function transfer(source, target) {
  if (!source || !target || !target.animate) return;
  const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
  const x=a.left+a.width/2-b.left-b.width/2;
  const y=a.top+a.height/2-b.top-b.height/2;
  target.animate([
    {transform:'translate('+x+'px,'+y+'px) scale(.88)',opacity:.7},
    {transform:'translate('+x*.45+'px,'+(y*.45-42)+'px) scale(1.12)',offset:.42},
    {transform:'none',opacity:1}
  ],{duration:295,easing:'ease-out'});
}

// Move the player's actual dishes into a temporary, non-interactive copy of
// the tray. The next order can start immediately, even during this animation.
export function handover(tray,guest) {
  if (!tray.animate) return;
  const a=tray.getBoundingClientRect(), b=guest.getBoundingClientRect();
  const x=b.x+b.width/2-a.x-a.width/2;
  const y=b.bottom-a.y-a.height/2;
  const scale=Math.min(.85,b.width*1.12/a.width);
  const copy=document.createElement('div');
  copy.id='handed';
  copy.inert=true;
  copy.setAttribute('aria-hidden','true');
  Object.assign(copy.style,{left:a.x+'px',top:a.y+'px',width:a.width+'px',height:a.height+'px'});
  copy.append(...tray.children);
  document.body.append(copy);
  const move='translate('+x+'px,'+y+'px) scale('+scale+')';
  const flight=copy.animate([
    {transform:'none',opacity:1},
    {transform:move,opacity:1,offset:.75},
    {transform:move,opacity:0}
  ],{duration:610,easing:'ease-in-out'});
  flight.onfinish=flight.oncancel=()=>copy.remove();
}
