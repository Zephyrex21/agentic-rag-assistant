import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const stamp='2026-12-27T00:00:00Z';
const conv={id:'demo-conversation',title:'Demo evidence conversation',updatedAt:stamp,createdAt:stamp};
const source={sourceNumber:1,cited:true,documentId:'demo-document',filename:'demo.md',chunkIndex:0,section:'Pricing',excerpt:'The Team plan costs $34.',fullText:'The Team plan costs $34.',relevanceScore:.9};
const answer='The Team plan costs $34. (Source 1)\n\n```mermaid\nflowchart LR\n A[Input] --> B[Evidence]\n```\n\n```mermaid\ninvalid diagram\n```';
const detail={...conv,messages:[{id:'u1',role:'user',content:'Show pricing and the process.',createdAt:stamp},{id:'a1',role:'assistant',content:answer,sources:[source],createdAt:stamp,verified:true}]};
const structuralRules=['button-name','link-name','label','aria-valid-attr','aria-valid-attr-value','aria-required-attr','aria-allowed-attr','aria-roles','nested-interactive','duplicate-id-aria','document-title','html-has-lang','landmark-one-main'];
async function mockApi(page) {
  const requests=[];
  await page.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    requests.push({path,method:route.request().method()});
    const responses={
      '/api/auth/me':{user:null,guestQueriesRemaining:2,guestQueryLimit:2,oauthProviders:{google:false,github:false}},
      '/api/documents':{documents:[{id:'demo-document',filename:'demo.md',status:'ready',chunkCount:1,uploadedAt:stamp,folderId:null}]},
      '/api/folders':{folders:[]},
      '/api/conversations':{conversations:[conv]},
      '/api/conversations/demo-conversation':detail,
    };
    if(route.request().method()!=='GET'||!Object.hasOwn(responses,path)) return route.fulfill({status:403,json:{error:{code:'TEST_BLOCKED',message:'Unmocked API call'}}});
    return route.fulfill({json:responses[path]});
  });
  return requests;
}
async function checkStructuralA11y(page){
  const result=await new AxeBuilder({page}).withRules(structuralRules).analyze();
  expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}
test('desktop landing, theme persistence and scoped workspace requests',async({page})=>{
  const requests=await mockApi(page);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'From documents to decisions.'})).toBeVisible();
  const showcase=page.getByRole('region',{name:/More than a RAG chatbot/});
  await expect(showcase.getByRole('heading',{name:'Full pipeline observability'})).toBeVisible();
  await expect(showcase.getByRole('article')).toHaveCount(6);
  await expect(showcase.locator('.capability-heading-active')).toBeVisible();
  await expect(showcase.getByText('Illustrative trace')).toHaveCount(0);
  await showcase.scrollIntoViewIfNeeded();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0);
  await expect.poll(()=>page.locator('.home-sticky-nav').evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(0);
  const cardHeights=await showcase.getByRole('article').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
  expect(Math.max(...cardHeights)-Math.min(...cardHeights)).toBeLessThan(2);
  await noOverflow(page);
  await checkStructuralA11y(page);
  expect(requests.filter(r=>['/api/documents','/api/folders','/api/conversations'].includes(r.path))).toHaveLength(0);
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(showcase.locator('.capability-heading-active')).toBeVisible();
  await noOverflow(page);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button',{name:'Switch to light mode'}).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByRole('button',{name:'Enter the assistant'}).click();
  await expect(page.getByRole('main',{name:'Document workspace'})).toBeVisible();
  await expect(page.getByRole('button',{name:conv.title,exact:true})).toBeVisible();
  await checkStructuralA11y(page);
  await noOverflow(page);
  expect(requests.filter(r=>r.path==='/api/conversations')).toHaveLength(1);
  expect(requests.every(r=>r.method==='GET')).toBe(true);
});
for(const width of [320,390])test(`mobile ${width}px: no overflow and keyboard drawer restoration`,async({page})=>{
  const requests=await mockApi(page);
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Enter the assistant'})).toBeVisible();
  const showcase=page.getByRole('region',{name:/More than a RAG chatbot/});
  await expect(showcase.getByRole('article')).toHaveCount(6);
  await showcase.getByRole('heading',{name:'Intelligent efficiency'}).scrollIntoViewIfNeeded();
  await expect.poll(()=>page.locator('.home-sticky-nav').evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(0);
  await noOverflow(page);
  await page.getByRole('button',{name:'Enter the assistant'}).click();
  const menu=page.getByRole('button',{name:'Open menu'});
  await expect(menu).toBeVisible();
  await menu.click();
  const drawer=page.getByRole('dialog',{name:'Workspace navigation'});
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button',{name:'Close menu'})).toBeFocused();
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
  expect(requests.every(r=>r.method==='GET')).toBe(true);
});
test('real Mermaid rendering, invalid diagram fallback and citation disclosure',async({page})=>{
  const requests=await mockApi(page);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await page.getByRole('button',{name:'Enter the assistant'}).click();
  await page.getByRole('button',{name:conv.title,exact:true}).click();
  await expect(page.getByText('The Team plan costs $34.',{exact:false}).first()).toBeVisible();
  await expect(page.locator('svg[id^="mermaid-"]')).toHaveCount(1,{timeout:25000});
  await expect(page.locator('pre').filter({hasText:'invalid diagram'})).toBeVisible();
  await page.getByRole('button',{name:'Show source 1: demo.md'}).click();
  await expect(page.getByRole('button',{name:'Close source'})).toBeVisible();
  await expect(page.getByText('The Team plan costs $34.',{exact:true}).last()).toBeVisible();
  await page.getByRole('button',{name:'Close source'}).click();
  expect(requests.every(r=>r.method==='GET')).toBe(true);
});

test('all capability details open with unique examples, keyboard focus and zero AI traffic',async({page})=>{
  const requests=await mockApi(page);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  const names=['Agentic orchestration','Multi-stage retrieval','Full pipeline observability','Cross-document intelligence','Evidence & self-verification','Intelligent efficiency'];
  const examples=['Agent plans a search','Reciprocal Rank Fusion','Query planning','120 + 80 = 200 units','Claim matches passage','Scoped cache lookup'];
  const showcase=page.getByRole('region',{name:/More than a RAG chatbot/});
  for(let i=0;i<names.length;i++){
    const trigger=showcase.getByRole('button',{name:'Explore '+names[i],exact:true});
    await trigger.click();
    const dialog=page.getByRole('dialog',{name:names[i],exact:true});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(examples[i],{exact:true})).toBeVisible();
    await expect(dialog.getByRole('list').first().getByRole('listitem')).toHaveCount(4);
    await expect(dialog.getByRole('button',{name:'Close feature details'})).toBeFocused();
    expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
    await noOverflow(page);
    const body=dialog.getByRole('region',{name:'Feature explanation'});
    await expect(body).toHaveCSS('scrollbar-width','thin');
    await expect(dialog).toHaveCSS('overflow-y','hidden');
    expect(await body.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
    if(i===0) await checkStructuralA11y(page);
    if(i===1) await page.mouse.click(4,4);
    else if(i%2===0) await page.keyboard.press('Escape');
    else await dialog.getByRole('button',{name:'Close feature details'}).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
  }
  expect(requests.filter(r=>r.method!=='GET'||['/api/documents','/api/folders','/api/conversations'].includes(r.path))).toHaveLength(0);
  const nav=page.locator('.home-sticky-nav');
  await expect(nav).toHaveCSS('background-color','rgb(255, 255, 255)');
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await expect(nav).toHaveCSS('background-color','rgb(18, 24, 36)');
  await showcase.getByRole('button',{name:'Explore Multi-stage retrieval'}).click();
  await expect(page.getByRole('dialog',{name:'Multi-stage retrieval'})).toHaveCSS('background-color','rgb(18, 24, 36)');
  await page.keyboard.press('Escape');
});
test('mobile detail dialog is scrollable with a visible close control and reduced motion',async({page})=>{
  await mockApi(page);
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const trigger=page.getByRole('button',{name:'Explore Full pipeline observability'});
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Full pipeline observability'});
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('animation-name','none');
  const body=dialog.getByRole('region',{name:'Feature explanation'});
  await expect(body).toHaveCSS('scrollbar-width','thin');
  await expect(dialog).toHaveCSS('overflow-y','hidden');
  expect(await body.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
  await body.evaluate(el=>el.scrollTop=el.scrollHeight);
  expect(await body.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  const close=dialog.getByRole('button',{name:'Close feature details'});
  await expect(close).toBeInViewport();
  const scrollBounds=await body.boundingBox();
  const closeBounds=await close.boundingBox();
  expect(closeBounds.y+closeBounds.height).toBeLessThan(scrollBounds.y);
  await noOverflow(page);
  await close.click();
  await expect(trigger).toBeFocused();
});
