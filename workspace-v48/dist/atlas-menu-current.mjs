// Reveal the highlight in its own scroll box, without moving page scroll or focus.
const menu = document.querySelector('.guide-site-menu, .sidebar');
if(menu){
  let last;
  function reveal(){
    const active=menu.querySelector('nav a[aria-current]');
    if(!active||active===last)return;
    last=active;
    const viewport=menu.getBoundingClientRect();
    const link=active.getBoundingClientRect();
    const edge=8;
    if(menu.scrollWidth>menu.clientWidth && (link.left<viewport.left+edge||link.right>viewport.right-edge)){
      const left=menu.scrollLeft+link.left-viewport.left-(menu.clientWidth-link.width)/2;
      menu.scrollLeft=Math.max(0,left);
    }
    if(menu.scrollHeight>menu.clientHeight && (link.top<viewport.top+edge||link.bottom>viewport.bottom-edge)){
      const top=menu.scrollTop+link.top-viewport.top-(menu.clientHeight-link.height)/2;
      menu.scrollTop=Math.max(0,top);
    }
  }
  let frame;
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(reveal);}
  new MutationObserver(schedule).observe(menu,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  addEventListener('resize',()=>{last=undefined;schedule();},{passive:true});
  schedule();
}
