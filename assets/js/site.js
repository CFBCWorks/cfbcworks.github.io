/* CFBC archive: navigation, metadata-based collections, records, and item pages. */
(() => {
"use strict";
const $=(id)=>document.getElementById(id);
const data=Array.isArray(window.CFBC_CATALOG)?window.CFBC_CATALOG:[];
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const enc=encodeURIComponent;
const itemUrl=r=>'item.html?id='+enc(r.id);
const safeUrl=s=>{try{if(!s||/[\x00-\x20\x7f\\]/.test(s))return '';if(s.startsWith('assets/')&&!s.split('/').includes('..'))return s;const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const titleDate=r=>{if(!r.date)return 'Date not recorded';let d=r.date;if(/^\d{4}-\d{2}-\d{2}$/.test(d))d=new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));else if(/^\d{4}-\d{2}$/.test(d))d=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'-01T00:00:00Z'));else if(/^\d{4}\/\d{4}$/.test(d))d=d.replace('/','–');return d+(r.approximate==='yes'?' (approx.)':'')};
const year=r=>/^\d{4}/.test(r.date)?Number(r.date.slice(0,4)):null;
const decade=r=>year(r)===null?'Undated':String(Math.floor(year(r)/10)*10)+'s';
const linked=r=>!!(safeUrl(r.mediaUrl)||safeUrl(r.downloadUrl));
const accessLabel=r=>r.access==='access_review'?'Access under review':r.access==='external_permission'&&linked(r)?'External link':linked(r)?'Media available':'Catalog only';
const badgeClass=r=>linked(r)?' linked':r.access==='access_review'?' review':'';
const icon=(r)=>{let video=/MOV|MP4|Video/i.test(r.format)||r.category==='Oral Histories';let img=safeUrl(r.thumbnailUrl);if(img)return '<span class="record-thumb"><img src="'+esc(img)+'" alt="" loading="lazy"></span>';return '<span class="record-thumb" aria-hidden="true">'+(video?'<svg viewBox="0 0 32 32"><rect x="3" y="7" width="26" height="18" rx="2"/><path d="m13 11 8 5-8 5z"/></svg>':'<svg viewBox="0 0 32 32"><path d="M8 3h11l6 6v20H8zM19 3v7h6M12 15h9M12 20h9M12 24h6"/></svg>')+esc(r.format||'ITEM')+'</span>'};
const distinct=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const menu=document.querySelector('.menu-toggle'),nav=$('mainnav');
menu?.addEventListener('click',()=>{let open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus()}});
function statHome(){if(!$('archive-count'))return;const years=data.flatMap(r=>r.date.match(/\b\d{4}\b/g)||[]).map(Number);$('archive-count').textContent=data.length;$('category-count').textContent=distinct(data.map(r=>r.category)).length;$('date-span').textContent=years.length?Math.min(...years)+'–'+Math.max(...years):'Undated'}
statHome();
function catalog(){
 const results=$('catalog-results');if(!results)return;
 if(!Array.isArray(window.CFBC_CATALOG)){results.innerHTML='<div class="empty-state">Catalog data could not load. Please run the catalog builder and check the data path.</div>';return}
 const ids=['theme','category','subcategory','decade','access','sort','search'];
 const controls=Object.fromEntries(ids.map(k=>[k,$(k)]));
 const params=new URLSearchParams(location.search);
 const themes=distinct(data.map(r=>r.theme));
 const cats=distinct(data.map(r=>r.category));
 const subcats=distinct(data.map(r=>r.subcategory||r.newspaper));
 const decades=distinct(data.map(decade));
 const options=(el,values)=>{values.forEach(v=>{const opt=document.createElement('option');opt.value=v;opt.textContent=v;el.append(opt)})};
 options(controls.theme,themes);options(controls.category,cats);options(controls.subcategory,subcats);options(controls.decade,decades);
 for(const k of ids)if(params.has(k))controls[k].value=params.get(k);
 if(!controls.sort.value)controls.sort.value='title';
 let page=1, pageSize=12;
 $('collection-summary').textContent=data.length+' catalog records · '+cats.length+' source categories';
 const description={'Progress in Education':'Records documenting educational development and institutional change.','People':'Interviews and records associated with people connected to the College’s history.','Pivotal Role in National Development':'Records grouped around the College’s wider role in national development.'};
 function renderThemes(){
 $('theme-cards').innerHTML=themes.map(t=>{const n=data.filter(r=>r.theme===t).length;return '<article class="theme-card'+(controls.theme.value===t?' active':'')+'"><span class="theme-count">'+n+' record'+(n===1?'':'s')+'</span><h3>'+esc(t)+'</h3>'+(description[t]?'<p>'+esc(description[t])+'</p>':'')+'<button type="button" class="text-button theme-select" data-theme="'+esc(t)+'">Browse this theme →</button></article>'}).join('');
 document.querySelectorAll('.theme-select').forEach(b=>b.addEventListener('click',()=>{controls.theme.value=b.dataset.theme;controls.category.value='';controls.subcategory.value='';controls.decade.value='';controls.access.value='';controls.search.value='';page=1;render();$('records').scrollIntoView();controls.theme.focus({preventScroll:true})}));
 }
 function match(r){const q=controls.search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);let hay=[r.title,r.id,r.identifier,r.description,r.subject,r.creator,r.interviewee,r.source,r.subcategory,r.category,r.theme,r.type,r.date,titleDate(r),r.newspaper].join(' ').toLocaleLowerCase();return (!controls.theme.value||r.theme===controls.theme.value)&&(!controls.category.value||r.category===controls.category.value)&&(!controls.subcategory.value||(r.subcategory||r.newspaper)===controls.subcategory.value)&&(!controls.decade.value||decade(r)===controls.decade.value)&&(!controls.access.value||(controls.access.value==='linked'?linked(r):!linked(r)))&&q.every(s=>hay.includes(s))}
 function render(update=true){
 let filtered=data.filter(match);
 filtered.sort((a,b)=>{let sort=controls.sort.value;if(sort==='title')return a.title.localeCompare(b.title);if(!a.date&&!b.date)return a.title.localeCompare(b.title);if(!a.date)return 1;if(!b.date)return -1;return (sort==='newest'?b.date.localeCompare(a.date):a.date.localeCompare(b.date))||a.title.localeCompare(b.title)});
 let max=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.min(page,max);
 let start=(page-1)*pageSize,end=Math.min(start+pageSize,filtered.length);
 $('result-count').textContent=filtered.length?'Showing '+(start+1)+'–'+end+' of '+filtered.length+' records':'0 records found';
 results.innerHTML=filtered.length?filtered.slice(start,end).map(r=>'<article class="record">'+icon(r)+'<div><a class="record-title" href="'+itemUrl(r)+'">'+esc(r.title)+'</a><p class="record-meta"><span>'+esc(titleDate(r))+'</span><span>'+esc(r.subcategory||r.category)+'</span><span>'+esc(r.id)+'</span></p><p class="record-theme">'+esc(r.theme)+(r.themeStatus==='provisional'?' · Provisional theme':'')+'</p></div><div class="record-action"><span class="badge'+badgeClass(r)+'">'+esc(accessLabel(r))+'</span><a href="'+itemUrl(r)+'">View record →</a></div></article>').join(''):'<div class="empty-state"><h3>No matching records</h3><p>Try clearing a filter or using a different search term.</p><button class="btn" id="empty-reset">Clear filters</button></div>';
 $('empty-reset')?.addEventListener('click',reset);
 $('pagination').innerHTML=max>1?'<button type="button" id="prev-page" '+(page===1?'disabled':'')+'>Previous</button><span>Page '+page+' of '+max+'</span><button type="button" id="next-page" '+(page===max?'disabled':'')+'>Next</button>':'';
 $('prev-page')?.addEventListener('click',()=>{page--;render();$('result-count').scrollIntoView({block:'center'})});
 $('next-page')?.addEventListener('click',()=>{page++;render();$('result-count').scrollIntoView({block:'center'})});
 if(update){const p=new URLSearchParams();for(const k of ids){const v=controls[k].value;if(v&&(k!=='sort'||v!=='title'))p.set(k,v)}const qs=p.toString();try{history.replaceState(null,'',location.pathname+(qs?'?'+qs:'')+location.hash)}catch{}}
 renderThemes();
 }
 function reset(){for(const k of ids)controls[k].value=k==='sort'?'title':'';page=1;render()}
 $('clear-filters').addEventListener('click',reset);
 ids.filter(k=>k!=='search').forEach(k=>controls[k].addEventListener('change',()=>{page=1;render()}));
 controls.search.addEventListener('input',()=>{page=1;render()});
 $('search-form').addEventListener('submit',e=>{e.preventDefault();page=1;render()});
 render(false)
}
catalog();

function previewMarkup(r, link) {

    if (!link || r.access !== "available") return "";

    const url = safeUrl(link);
    if (!url) return "";

    const path = new URL(url, location.href)
        .pathname.toLowerCase();

    const format = (r.format || "").toLowerCase();

    let media = "";

    // PDF documents
    if (path.endsWith(".pdf") || format === "pdf") {

        media = `
            <iframe
                src="${esc(url)}"
                title="${esc(r.title)}"
                class="pdf-viewer"
                loading="lazy">
            </iframe>
        `;

    }

    // Photographs and scanned images
    else if (/\.(jpg|jpeg|png|webp|gif|avif)$/.test(path)) {

        media = `
            <img
                src="${esc(url)}"
                alt="${esc(r.accessibilityText || r.title)}"
                class="image-viewer"
                loading="lazy">
        `;

    }

    // Video recordings
    else if (/\.(mp4|webm|mov|ogv)$/.test(path)) {

        media = `
            <video controls preload="metadata"
                class="video-viewer">
                <source src="${esc(url)}">
                Your browser may not support this video format.
            </video>
        `;

    }

    // Audio recordings
    else if (/\.(mp3|wav|ogg|m4a)$/.test(path)) {

        media = `
            <audio controls preload="metadata">
                <source src="${esc(url)}">
                Your browser may not support this audio format.
            </audio>
        `;

    }

    // Plain text
    else if (path.endsWith(".txt")) {

        media = `
            <iframe
                src="${esc(url)}"
                title="${esc(r.title)}"
                class="text-viewer"
                sandbox
                loading="lazy">
            </iframe>
        `;

    }

    // Unsupported formats
    else {

        media = `
            <p>
                An online preview is not available
                for this file format.
            </p>
        `;

    }

    return `
        <section class="archive-viewer">
            <div class="viewer-header">
                <h2>View archival item</h2>

                <a href="${esc(url)}"
                   target="_blank"
                   rel="noopener noreferrer">
                    Open in new tab 
                </a>
            </div>

            <div class="viewer-body">
                ${media}
            </div>
        </section>
    `;
}

function detail(){
 const content=$('item-content');if(!content)return;const id=new URLSearchParams(location.search).get('id');const r=data.find(x=>x.id===id);
 if(!r){content.innerHTML='<div class="empty-state"><h1>Record unavailable</h1><p>This record does not exist in the public catalog or is not currently accessible.</p><a class="btn" href="collections.html">Return to collections</a></div>';return}
 document.title=r.title+' | CFBC Digital History';
 $('breadcrumbs').innerHTML='<a href="collections.html">Collections</a><span aria-hidden="true">/</span><a href="collections.html?category='+enc(r.category)+'#records">'+esc(r.category)+'</a><span aria-hidden="true">/</span><span>'+esc(r.id)+'</span>';
 let link=safeUrl(r.mediaUrl)||safeUrl(r.downloadUrl),download=safeUrl(r.downloadUrl);
 let media=link&&r.access==='external_permission'?'<h2>Watch interview</h2><p>This video is hosted on '+esc(r.provider||'an external service')+'. Access may require permission or institutional sign-in.</p><a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">Open in Microsoft Stream ↗</a>':link?'<h2>Digital file</h2><p>Open the linked source in a new tab.</p><a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Open digital item ↗</a>'+(download&&download!==link?' <a class="btn" href="'+esc(download)+'" target="_blank" rel="noopener noreferrer">Download file ↗</a>':''):'<h2>Catalog record only</h2><p>'+(r.access==='access_review'?'Access restrictions require review before a digital file can be made available.':'A verified digital file has not yet been linked. Contact CFBC Library Services for access information.')+'</p>';
 let fields=[['Identifier',r.identifier||r.id],['Title',r.title],['Date',titleDate(r)],['Date precision',r.datePrecision],['Creator',r.creator],['Interviewee',r.interviewee],['Source category',r.category],['Subcollection',r.subcategory],['Theme',r.theme+(r.themeStatus==='provisional'?' (provisional)':'')],['Series',r.series],['Item type',r.type],['Digital format',r.format],['Language',r.language==='eng'?'English':r.language],['Subjects',r.subject],['Source',r.source],['Newspaper title',r.newspaper],['Publication date',r.publicationDate],['Publication page',r.publicationPage],['Date verification note',r.dateNote],['Metadata review status',r.metadataStatus==='needs_review'?'Needs review':r.metadataStatus],['Rights',r.rights||r.rightsStatement||'Rights not recorded']].filter(([,value])=>value&&value!=='Not verified');
 let citation=[r.creator&&r.creator!=='Not verified'?r.creator:null,'“'+r.title+'.”',r.date?titleDate(r)+'.':null,r.newspaper?r.newspaper+'.':null,r.publicationPage?'p. '+r.publicationPage+'.':null,'Researching the History of the CFBC, '+(r.identifier||r.id)+'.'].filter(Boolean).join(' ');
 const related=data.filter(x=>x.id!==r.id&&(x.subcategory&&x.subcategory===r.subcategory||x.category===r.category||x.theme===r.theme)).sort((a,b)=>+(b.subcategory===r.subcategory&&!!r.subcategory)-+(a.subcategory===r.subcategory&&!!r.subcategory)||+(b.category===r.category)-+(a.category===r.category)).slice(0,6);
 content.innerHTML='<div class="detail-grid"><article><div class="item-heading"><p class="eyebrow">'+esc(r.theme||r.category)+'</p><h1>'+esc(r.title)+'</h1><div class="record-meta"><span>'+esc(titleDate(r))+'</span><span>'+esc(r.category)+'</span><span class="badge'+badgeClass(r)+'">'+esc(accessLabel(r))+'</span></div>'+(r.description?'<p class="lead">'+esc(r.description)+'</p>':'')+'</div><div class="media-panel">'+icon(r)+'<div class="media-copy">'+media+'</div></div>'+previewMarkup(r,link)+'<section class="detail-card"><h2>Item information</h2><dl class="metadata-grid">'+fields.map(([label,val])=>'<div'+(val.length>110?' class="full"':'')+'><dt>'+esc(label)+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl></section>'+(r.transcript?'<section class="detail-card"><h2>Transcript</h2><p class="citation-text">'+esc(r.transcript)+'</p></section>':'')+'<section class="detail-card"><h2>Citation & rights</h2><p id="citation" class="citation-text">'+esc(citation)+'</p><p class="notice">'+esc(r.rights||r.rightsStatement||'Rights and reuse conditions are not yet verified.')+'</p><button class="text-button" id="copy-citation">Copy citation</button><span id="copy-status" role="status"></span></section></article><aside class="related-sidebar"><h2>Related records</h2>'+related.map(x=>'<a href="'+itemUrl(x)+'">'+esc(x.title)+'<small>'+esc(titleDate(x))+' · '+esc(x.category)+'</small></a>').join('')+'<a href="collections.html?category='+enc(r.category)+'#records">Browse '+esc(r.category)+' →</a></aside></div>';
 $('copy-citation').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(citation);$('copy-status').textContent=' — Copied'}catch{const range=document.createRange();range.selectNodeContents($('citation'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);$('copy-status').textContent=' — Citation selected; press Ctrl/Cmd+C.'}});
}
detail();
})();
