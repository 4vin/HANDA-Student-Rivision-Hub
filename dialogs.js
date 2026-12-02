
(() => {
  let lastInfoOpener=null;
  let infoCloseTimer=null; window.openHubInfo=function(which){clearTimeout(infoCloseTimer);const modal=document.getElementById(which==='letter'?'creator-letter':'hub-guide');if(!modal)return;lastInfoOpener=document.activeElement;modal.classList.remove('info-closing');modal.hidden=false;const heading=modal.querySelector('h2');if(heading)heading.focus();};
  window.closeHubInfo=function(which){const modal=document.getElementById(which==='letter'?'creator-letter':'hub-guide');if(!modal||modal.hidden)return;const opener=lastInfoOpener;if(which==='letter'||which==='guide'){modal.classList.add('info-closing');infoCloseTimer=setTimeout(()=>{modal.hidden=true;modal.classList.remove('info-closing');if(opener&&typeof opener.focus==='function')opener.focus();},180);}else{modal.hidden=true;if(opener&&typeof opener.focus==='function')opener.focus();}};
  document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const guide=document.getElementById('hub-guide'),letter=document.getElementById('creator-letter');if(guide&&!guide.hidden){event.stopImmediatePropagation();closeHubInfo('guide');}else if(letter&&!letter.hidden){event.stopImmediatePropagation();closeHubInfo('letter');}},true);
})();
