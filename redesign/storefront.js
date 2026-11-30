'use strict';
const shop = document.querySelector('#shop');
const overlay = document.querySelector('#overlay');
const contents = overlay.querySelector('.overlay-content');
const cache = new Map();
const formatNames = ['Dioramas','Hero Figures','Medium Figures','Miniatures','Keychains'];
const email = 'redthumb3d@gmail.com';
let screenWidth, currentPage, currentProduct, quantity = 1, revision = 0;
let products = {}, faq = [], draft = {}, returnTo = 'home:catalogue';
const widthForScreen = () => innerWidth < 640 ? 390 : innerWidth < 1080 ? 834 : 1440;
const all = (selector, root = shop) => Array.from(root.querySelectorAll(selector));
function go(route) {
  if (overlay.open) overlay.close();
  if (location.hash.slice(1) === route) render(); else location.hash = route;
}
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function popup(title, body) {
  contents.replaceChildren(element('h2', title), body);
  if (!overlay.open) overlay.showModal();
}
overlay.querySelector('.close').onclick = () => overlay.close();
overlay.addEventListener('click', event => { if (event.target === overlay) overlay.close(); });
function scale() {
  shop.style.width = screenWidth + 'px';
  shop.style.zoom = document.documentElement.clientWidth / screenWidth;
}
async function template(page, width) {
  const key = page + '-' + width;
  if (!cache.has(key)) cache.set(key, fetch('./redesign/' + key + '.html').then(r => {
    if (!r.ok) throw Error('Catalogue layout unavailable'); return r.text();
  }).catch(e=>{cache.delete(key);throw e;}));
  return cache.get(key);
}
function setupProduct(id) {
  const item = products[id];
  const photo = shop.querySelector('main > div img[src$=".png"]');
  photo.src = item.image; photo.alt = item.name;
  const rows = all('main > p, main > button p');
  for (const row of rows) {
    const value = row.textContent.trim();
    if (value === 'CHARIZARD') row.textContent = item.name.toUpperCase();
    else if (value === 'Dioramas') row.textContent = item.format;
    else if (value.includes('category range')) row.textContent = item.size + ' · category range';
    else if (value.startsWith('DIORAMAS')) row.textContent = item.format.toUpperCase() + '  /  ' + item.size;
    else if (value.startsWith('Collections') && value.includes('/')) row.textContent = 'Collections   /   ' + item.format + '   /   ' + item.name;
  }
  const related = Object.entries(products).filter(([key,p]) => key !== id && p.format === item.format);
  all('[data-action^="item:"]').forEach((card,i) => {
    const [key,p] = related[i]; card.dataset.action = 'item:' + key;
    const img = card.querySelector('img[src$=".png"]'); img.src = p.image; img.alt = p.name;
    const ps = all('p', card); ps[0].textContent = p.format.toUpperCase() + '  /  ' + p.size; ps[1].textContent = p.name;
  });
  updateQuantity();
}
function updateQuantity(){
  const p = shop.querySelector('[data-action^="qty:"] p');
  if (p) p.textContent = '−    ' + quantity + '    +';
}
function setupForm() {
  for (const label of all('[data-action^="field-"]')) {
    const key = label.dataset.action.slice(6);
    const well = label.querySelector('.input-well');
    const ps = all('p', label);
    const field = element(key === 'What are you making?' ? 'select' : ['Describe the pose or details','Extra notes'].includes(key) ? 'textarea' : 'input');
    if (field.tagName === 'SELECT') {
      for (const option of ['',...formatNames,'Custom print','Bulk order']) {
        const el = element('option',option || 'Choose a category'); el.value = option; field.append(el);
      }
    } else if (field.tagName === 'INPUT') {
      field.type = ({'Email address':'email','Phone number':'tel','Quantity':'number'})[key] || 'text';
      if(key==='Quantity'){ field.min='1';field.step='1'; }
    }
    field.style.cssText = well.style.cssText;
    field.className='field';field.setAttribute('aria-label',key);field.placeholder=ps.at(-1).textContent.trim();
    field.required=['What are you making?','Character or idea','Quantity','Your name','Email address'].includes(key);
    field.value=draft[key] ?? (key==='Quantity'?'1':'');draft[key]=field.value;
    field.addEventListener('input',()=>{draft[key]=field.value;});
    ps.at(-1).remove();well.replaceWith(field);
  }
  const agreement=all('p').find(p=>p.textContent.includes('I understand this is an enquiry'));
  if(agreement){
    const label=element('label');label.className='consent';label.style.cssText=agreement.style.cssText;
    const check=element('input');check.type='checkbox';check.checked=!!draft.agreed;check.required=true;
    check.onchange=()=>draft.agreed=check.checked;
    label.append(check,document.createTextNode(agreement.textContent.replace(/^[☐☑\s]+/,'')));agreement.replaceWith(label);
  }
}
function draftText(){
  return ['Hello RedThumb3D,','I’d like a quote for a print.','',...Object.entries(draft).filter(([key,val])=>key!=='agreed' && val).map(([key,val])=>key+': '+val)].join('\n');
}
function setupReview(){
  const greeting=all('p').find(p=>p.textContent.trim()==='Hello RedThumb3D,');
  const panel = shop.querySelector('.enquiry-panel');
  const summaries = all(':scope > p', panel).filter(p => /^(Format:|Character:|Quantity:)/.test(p.textContent));
  const block = greeting?.parentElement || summaries.shift();
  if (block) {
    summaries.forEach(p => p.remove());
    block.classList.add('draft');
    block.style.height = '150px';
    block.textContent = draftText();
  }
}
async function render(){
  const version=++revision;
  const route=decodeURIComponent(location.hash.slice(1))||'home:top';
  const [kind,...parts]=route.split(':');const id=parts.join(':');
  const page=kind==='item'&&products[id]?'product':['print','contact','review'].includes(kind)?kind:'home';
  screenWidth=widthForScreen();scale();
  try {
    const markup=await template(page,screenWidth);if(version!==revision)return;
    currentPage=page;shop.innerHTML=markup;
    if(page==='product'){if(currentProduct!==id)quantity=1;currentProduct=id;setupProduct(id);}
    if(page==='print'||page==='contact')setupForm();
    if(page==='review')setupReview();
    for(const b of all('button[data-action]')) if(!b.textContent.trim())b.setAttribute('aria-label',b.dataset.action.split(':')[0]);
    const heading=all('p').find(p=>p.textContent.trim()===(page==='home'?'CHARACTERS':page==='product'?products[id].name.toUpperCase():''));
    if(heading){heading.setAttribute('role','heading');heading.setAttribute('aria-level','1');}
    document.title=(page==='product'?products[id].name:page==='home'?'The Collector’s Print Shop':'Print enquiry')+' | RedThumb3D';
    const target=page==='home'&&id&&id!=='top'?document.getElementById(id):null;
    if(target)target.scrollIntoView();else window.scrollTo(0,0);
  } catch(error){if(version===revision)shop.textContent='The catalogue could not load. Please refresh to try again.';console.error(error);}
}
function startForm(action){
  const item=action.startsWith('quote:')?products[currentProduct]:null;
  draft={'What are you making?':item?.format || (action==='bulk'?'Bulk order':action.startsWith('qcat')?formatNames[Number(action.slice(4))]:''),'Character or idea':item?.name||'',Quantity:String(item?quantity:1)};
  returnTo=item?'item:'+currentProduct:'home:'+(action==='bulk'?'contact':action.startsWith('qcat')?action.slice(1):'custom');
  go('print');
}
function handle(action){
  if(action.startsWith('field-'))return;
  if(action.startsWith('item:'))return go(action);
  if(action==='form'||action==='bulk'||action.startsWith('qcat')||action.startsWith('quote:'))return startForm(action);
  if(action==='back')return go(currentPage==='review'?'contact':currentPage==='contact'?'print':returnTo);
  if(action==='browse')return go('home:cat'+formatNames.indexOf(products[currentProduct].format));
  if(action==='menu'){
    const nav=element('nav');
    for(const [a,label] of [['explore','Collections'],['local','Why RedThumb'],['custom','Custom Orders'],['faq','FAQs'],['form','Request a print']]){
      const b=element('button',label);b.onclick=()=>{overlay.close();handle(a);};nav.append(b);
    }
    return popup('RedThumb3D',nav);
  }
  if(/^faq\d$/.test(action)){const [q,a]=faq[Number(action.slice(3))];return popup(q,element('p',a));}
  if(action.startsWith('zoom:')){const p=products[currentProduct],img=element('img');img.className='enlarged';img.src=p.image;img.alt=p.name;return popup(p.name,img);}
  if(action.startsWith('qty:')){
    const box=element('div');box.className='quantity';const value=element('output',quantity);
    for(const [symbol,delta] of [['−',-1],['+',1]]){
      const b=element('button',symbol);b.setAttribute('aria-label',delta<0?'Decrease quantity':'Increase quantity');
      b.onclick=()=>{quantity=Math.max(1,quantity+delta);value.textContent=quantity;updateQuantity();};box.append(b);if(delta<0)box.append(value);
    }return popup('Quantity',box);
  }
  if(action==='helpFiles')return popup('Reference images',element('p','Attach your reference images in your email app after reviewing your enquiry.'));
  if(action==='validate'){
    for(const field of all('input,select,textarea'))if(!field.reportValidity())return;
    return go(currentPage==='print'?'contact':'review');
  }
  if(action==='email'){location.href='mailto:'+email+(currentPage==='review'?'?subject='+encodeURIComponent('RedThumb3D print enquiry')+'&body='+encodeURIComponent(draftText()):'');return;}
  if(action==='tel1'||action==='tel2'){location.href='tel:'+(action==='tel1'?'+918920153740':'+919818479359');return;}
  go('home:'+action);
}
shop.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');if(button)handle(button.dataset.action);
});
window.addEventListener('hashchange',render);
window.addEventListener('resize',()=>{if(!screenWidth)return;if(widthForScreen()!==screenWidth)render();else scale();});
fetch('./redesign/catalogue.json').then(r=>r.json()).then(data=>{products=data.products;faq=data.faq;render();}).catch(()=>{shop.textContent='Please reload to open the catalogue.';});
