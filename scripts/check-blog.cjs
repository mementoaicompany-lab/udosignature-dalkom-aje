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
  const size = 5;
  assert.equal(new Set(news.map(row=>row[0])).size,news.length);
  assert.ok(news.every((row,i)=>!i || news[i-1][3]>=row[3]));
  assert.equal(links().length,size);
  let calls=0;
  w.fetch = async url=>{
    assert.match(url,/^\/assets\/blog-posts\.json\?v=\w+$/);
    calls++;
    if (calls===1) return {ok:false};
    return {ok:true,json:async()=>news};
  };
  w.eval(read('assets/blog.js'));
  const pages=q('.blog-pages'), prev=q('button.blog-prev'), next=q('button.blog-next'), field=q('.blog-tools input');
  function checkPage(rows,page) {
    const count=Math.ceil(rows.length/size);
    assert.equal(pages.hidden,count<=1);
    if (count>1) {
      assert.equal(q('.blog-page').textContent.trim(),page+' / '+count);
      assert.equal(prev.disabled,page===1);
      assert.equal(next.disabled,page===count);
    }
    const items=links(), expected=rows.slice((page-1)*size,page*size);
    assert.equal(items.length,expected.length);
    items.forEach((a,i)=>{
      const [slug,title,author,date]=expected[i];
      assert.equal(a.href,'https://blog.naver.com/'+slug);
      assert.equal(a.querySelector('time').dateTime,date);
      assert.equal(a.querySelector('b').textContent,title);
      assert.equal(a.querySelector('span').textContent,author);
      assert.ok(a.target==='_blank' && a.rel.includes('noopener'));
    });
  }
  assert.equal(calls,0);
  checkPage(news,1);
  next.click(); await tick();
  assert.equal(calls,1);
  assert.ok(q('.blog-status').textContent.trim());
  checkPage(news,1);
  const last=Math.ceil(news.length/size);
  for(let page=2;page<=last;page++){
    next.click(); await tick();
    checkPage(news,page);
  }
  prev.click(); await tick();
  checkPage(news,last-1);
  const normalize=text=>text.normalize('NFC').toLowerCase().replace(/\s+/g,'');
  async function find(tag) {
    field.value=tag;
    field.dispatchEvent(new w.Event('input'));
    await tick();
    const matches=news.filter(([,title,author])=>normalize(title+' '+author).includes(normalize(tag)));
    checkPage(matches,1);
    return matches;
  }
  const results=await find('우도');
  assert.ok(results.length>size);
  next.click(); await tick();
  checkPage(results,2);
  await find('no-hit-971345');
  assert.equal(links().length,0);
  await find(news.at(-1)[2]);
  await find(news.at(-1)[1]);
  await find('');
  assert.equal(calls,2);
  w.close();
  console.log('Blog links, date order, offline retry, five per page and search OK',news.length);
})().catch(e=>{console.error(e);process.exitCode=1});
