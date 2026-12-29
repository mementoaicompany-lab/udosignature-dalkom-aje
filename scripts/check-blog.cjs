// Local-only test for the shared blog archive on each site's reviews page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read = file => fs.readFileSync(__dirname+'/../docs/'+file,'utf8');
const tick = () => new Promise(resolve=>setImmediate(resolve));
(async()=>{
  const {window:w} = new JSDOM(read('reviews/index.html'), {runScripts:'outside-only',url:'https://example.com/reviews/'});
  const q = s=>w.document.querySelector(s);
  const links = ()=>[...w.document.querySelectorAll('.blog-entry')];
  const news = JSON.parse(read('assets/blog-posts.json'));
  assert.equal(new Set(news.map(row=>row[0])).size,news.length);
  assert.equal(links().length,10);
  let calls=0;
  w.fetch = async url=>{
    assert.match(url,/^\/assets\/blog-posts\.json\?v=\w+$/);
    calls++;
    if (calls===1) return {ok:false};
    return {ok:true,json:async()=>news};
  };
  w.eval(read('assets/blog.js'));
  const more=q('.blog-more'), field=q('.blog-tools input');
  assert.equal(calls,0);
  more.click(); await tick();
  assert.equal(links().length,10);
  assert.ok(q('.blog-status').textContent && !more.disabled);
  for(let n=10;n<news.length;n+=20){
    more.click(); await tick();
    assert.equal(links().length,Math.min(n+20,news.length));
  }
  assert.ok(more.hidden);
  links().forEach((a,i)=>{
    const [slug,title,author,date]=news[i];
    assert.equal(a.href,'https://blog.naver.com/'+slug);
    assert.equal(a.querySelector('time').dateTime,date);
    assert.ok(!i || news[i-1][3]>=date);
    assert.equal(a.querySelector('b').textContent,title);
    assert.equal(a.querySelector('span').textContent,author);
    assert.ok(a.target==='_blank' && a.rel.includes('noopener'));
  });
  const find = tag=>{field.value=tag;field.dispatchEvent(new w.Event('input'))};
  find('no-hit-971345'); assert.equal(links().length,0);
  find(news.at(-1)[2]);assert(links().length>0);
  find('');assert.equal(links().length,10);
  assert.equal(calls,2);
  w.close();
  console.log('Blog links, date order, offline retry, pagination and search OK',news.length);
})().catch(e=>{console.error(e);process.exitCode=1});
