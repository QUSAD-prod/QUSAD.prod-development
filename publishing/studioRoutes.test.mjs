import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {studioPaths} from './studioPages.ts';
import {projectPaths} from './projects.ts';
import {matches} from '../src/utils/siteSearch.ts';
import {searchEntry} from './search.ts';

const load = path=>readFileSync('dist'+path,'utf8');
for(const lang of ['ru','en']){
  const base='/'+lang;
  test('Published search and ranking · '+lang,()=>{
    const entries=JSON.parse(load(base+'/search-index.json'));
    assert.equal(new Set(entries.map(e=>e.path)).size,entries.length);
    assert.ok(entries.every(e=>!e.path.includes('/search/') && !e.path.includes('/admin/') && !e.body.includes('STUDIO_LEAD')));
    assert.equal(searchEntry('/search/','<main><h1>Search</h1></main>'),undefined);
    assert.equal(matches(entries,'').length,0);
    if (lang==='ru') {
      for (const query of ['студия Дмитрия Островского','студия разработки Дмитрия Островского','студия QUSAD']) {
        assert.equal(matches(entries,query)[0]?.path,'/',query);
      }
    }
    assert.equal(matches(entries,'xyznoresults').length,0);
    for(const query of ['sing box','SING_BOX','sing-box']){
      assert.deepEqual(matches(entries,query).slice(0,2).map(e=>e.path).sort(),['/products/sing-box/','/projects/sing-box/']);
    }
    assert.ok(matches(entries,'Flutter').some(e=>e.path==='/services/flutter/'));
    assert.match(load(base+'/search/index.html'),/noindex,follow/);
    assert.doesNotMatch(load('/sitemap.xml'),/\/search\//);
  });
  test('Team lives on the studio page · '+lang,()=>{
    const about=load(base+'/studio/index.html');
    assert.match(about,/id="team"/);
    assert.ok(about.includes('href="'+base+'/team/dmitry-ostrovsky/"'));
    assert.ok(load(base+'/team/index.html').includes('url='+base+'/studio/#team'));
    assert.ok(!load('/sitemap.xml').includes(base+'/team/</loc>'));
    assert.ok(!JSON.parse(load(base+'/search-index.json')).some(entry=>entry.path==='/team/'));
  });
  test('Product and case navigation · '+lang,()=>{
    const products=load(base+'/products/index.html');
    for(const id of ['magic-flipper','sing-box']){
      const product=base+'/products/'+id+'/';
      const study=base+'/projects/'+id+'/';
      assert.ok(products.includes('href="'+product+'"'));
      for(const [current,other] of [[product,study],[study,product]]){
        const html=load(current+'index.html');
        const nav=html.match(/<nav class="product-switch"[^>]*>([^]*?)<\/nav>/)?.[1];
        assert.ok(nav?.includes('href="'+current+'" aria-current="page"'),current);
        assert.ok(nav.includes('href="'+other+'"'),other);
        assert.ok(html.includes('rel="canonical" href="https://qusad-prod.com'+current+'"'));
      }
    }
    for(const path of projectPaths){
      const html=load(base+path+'index.html');
      for(const form of ['brief','contact']) assert.ok(html.includes('href="'+base+'/'+form+'/?case='+path.split('/')[2]+'"'));
      assert.ok(html.includes('href="'+base+'/team/dmitry-ostrovsky/"'));
      assert.match(html,/class="case-next"/);
    }
  });
  test('Localized studio links and service markup · '+lang,()=>{
    for (const path of studioPaths) {
      const html=load(base+path+'index.html');
      const main=html.match(/<main[^>]*>([^]*?)<\/main>/)[1];
      if(lang==='en') assert.doesNotMatch(main.replace('руддщ',''),/[а-яё]/i);
      for(const [,link] of main.matchAll(/href="(\/[^"]*)"/g)){
        assert.ok(link.startsWith(base+'/'),link);
        assert.ok(existsSync('dist'+link.split(/[?#]/)[0]+'index.html'),link);
      }
      if(path.startsWith('/services/')){
        assert.match(main,/href="#brief"/);
        assert.match(main,/mailto:.*\?subject=/);
        const data=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
        assert.equal(data['@type'],'Service');
        assert.equal(data.url,'https://qusad-prod.com'+base+path);
      }
    }
  });
}
