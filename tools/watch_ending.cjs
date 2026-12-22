'use strict';
// 試遊専用。音の選択から全員の送り出し、スタッフロール、最後の一文まで通常の経過時間で進める。
// 巻き戻し・コマ送り・短縮なし。チャプターの早送りは選択画面の段階で解除する。
const assert = require('node:assert/strict');
module.exports = async function watchEnding(page) {
  const expected = await page.evaluate(() => {
    if (Dialogue.isFast()) Dialogue.setFast(false);
    const watch = window.__endingWatch = { skips: 0, seconds: [], pages: 0, images: 0, unseen: [], broken: [] };
    document.addEventListener('click', e => {
      if(e.target.closest('.dlg-skip,.edr-skip')) watch.skips++;
    }, true);
    document.addEventListener('animationstart', e => {
      if(e.animationName !== 'edrScroll')return;
      const strip=e.target, seen=new Set(), images=new Set();
      const entries=[...strip.querySelectorAll(':scope > *, .edr-leaf')].filter(n=>n.innerText.trim()&&!n.classList.contains('edr-album'));
      function observe(){
        if(!strip.isConnected)return;
        const top=strip.parentElement.getBoundingClientRect().top;
        const bottom=document.querySelector('.edr-bar')?.getBoundingClientRect().top||innerHeight;
        for(const n of entries){
          const b=n.getBoundingClientRect();
          if(b.top>=bottom-20||b.bottom<=top+5)continue;
          seen.add(n);
          for(const img of n.querySelectorAll('img')){
            if(img.complete&&img.naturalWidth)images.add(img);
          }
        }
        requestAnimationFrame(observe);
      }
      requestAnimationFrame(observe);
      strip.addEventListener('animationend', end=>{
        if(end.animationName!=='edrScroll')return;
        watch.seconds.push(end.elapsedTime);
        watch.pages=seen.size;
        watch.images=images.size;
        watch.unseen=entries.filter(n=>!seen.has(n)).map(n=>n.innerText.slice(0,50));
        watch.broken=[...strip.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.alt);
      },true);
    },true);
    return { lines: endingSendoff().map(row=>row.t??row[1]), seconds: ENDING_CONFIG.scrollSeconds };
  });
  await page.locator('.navpop-go').click();
  const spoken=[];
  for(const sentence of expected.lines){
    const next=page.locator('.dlg-next:visible').first();
    await next.waitFor({timeout:45000});
    const words=await page.locator('.dlg-text:visible').first().innerText();
    const compact=s=>s.replace(/\s+/g,'');
    assert.equal(compact(words),compact(sentence));
    spoken.push(words);
    await page.waitForTimeout(Math.max(2200,words.length*101));
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(420);
  }
  await page.locator('.edr-scroll').waitFor({state:'attached',timeout:35000});
  await page.locator('.edr-done').waitFor({timeout:(expected.seconds+65)*1000});
  const watch=await page.evaluate(()=>window.__endingWatch);
  assert.equal(watch.skips,0);
  assert.deepEqual(watch.seconds,[expected.seconds]);
  assert.deepEqual(watch.unseen,[]);
  assert.deepEqual(watch.broken,[]);
  assert(watch.pages>10&&watch.images>0);
  const last=await page.locator('.edr-finale').innerText();
  assert.match(last,/あんパン/);
  return { lines:spoken.length, ...watch, last:last.slice(0,86) };
};
