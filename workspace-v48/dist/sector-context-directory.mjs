/* Use the existing, labelled north-up photos as the primary sector maps.
 * Keep the calibrated pin map separate: photo-frame coordinates are not game-map coordinates. */
import {sectorContextFor,sectorContextImageStyle} from './atlas-sector-context.mjs';

const safeSource=path=>typeof path==='string'&&/^assets\/atlas\/sector-context\/20261126_\d{6}\.jpg$/.test(path);

for(const card of document.querySelectorAll('article.extra-sector[id]')){
  const sectorId=card.id.replace(/-(\d+)$/,'-sector-$1');
  const context=sectorContextFor(sectorId);
  const pinMap=card.querySelector('.extra-map');
  const pinKey=card.querySelector('.extra-map-key');
  const original=card.querySelector('figure.atlas-source-map');
  if(!pinMap||!context||!safeSource(context.path))continue;

  const sectorName=card.querySelector('h3')?.textContent.trim()||sectorId;
  const image=document.createElement('img');
  image.className='sector-context-image';
  image.alt=sectorName+' on the original game map, with nearby street and landmark labels';
  image.width=context.width;image.height=context.height;
  image.decoding='async';
  image.loading=(location.hash==='#'+card.id||(!location.hash&&card.id==='vert-1'))?'eager':'lazy';
  image.style.cssText=sectorContextImageStyle(context);

  const frame=document.createElement('span');frame.className='sector-context-window';frame.append(image);
  const link=document.createElement('a');link.href=context.path;
  link.target='_blank';link.rel='noopener noreferrer';
  link.setAttribute('aria-label','Open full labelled map photograph for '+sectorName);
  link.append(frame);
  const figure=document.createElement('figure');figure.className='sector-context-photo';
  const caption=document.createElement('figcaption');
  caption.textContent='Street and landmark map. Tap the image to see the full original. For item locations and access clues, open the pin map below.';
  figure.append(link,caption);

  const closeup=document.createElement('details');closeup.className='sector-context-detail';
  const summary=document.createElement('summary');summary.textContent='Show pickup pins and old close-ups';
  closeup.append(summary);

  image.addEventListener('error',()=>{
    figure.remove();
    closeup.open=true;
  },{once:true});

  pinMap.before(figure,closeup);
  closeup.append(pinMap);
  if(pinKey)closeup.append(pinKey);
  if(original)closeup.append(original);
  image.src=context.path;
}
