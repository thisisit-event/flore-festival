// Ton week-end : les filtres, les photos qui glissent et la carte
(function(){
  var L0=JSON.parse(document.getElementById('we-lieux').textContent),boite=document.getElementById('we-map'),plan=document.querySelector('.we-plan'),carte,reps={},cat='tout';
  document.querySelectorAll('.we-ph').forEach(function(p){var f=p.querySelector('.we-film'),i=p.querySelectorAll('.we-pts i');if(!i.length)return;i[0].className='on';var lien=p.parentNode.querySelector('h3 a');f.addEventListener('click',function(){lien.click()});p.querySelectorAll('.we-fl').forEach(function(b){b.addEventListener('click',function(){var n=i.length,k=Math.round(f.scrollLeft/f.clientWidth)+(b.classList.contains('ap')?1:-1);f.scrollTo({left:((k+n)%n)*f.clientWidth,behavior:'smooth'})})});f.addEventListener('scroll',function(){var n=Math.round(f.scrollLeft/f.clientWidth);i.forEach(function(x,k){x.className=k===n?'on':''})},{passive:true})});
  var F=[46.187698,5.245459],bloc=null,calme=matchMedia('(prefers-reduced-motion:reduce)').matches,liste=!!document.querySelector('.we-bloc');
  function large(){return innerWidth>900}
  // sur ordinateur, la carte suit la rubrique qu'on lit ; les hôtels voisins n'apparaissent qu'avec « Où dormir »
  function vus(){var c=cat!=='tout'?cat:large()?bloc:null;return L0.filter(function(l){return c?l.c===c:!l.u})}
  // le point est toujours à sa vraie place ; le nom se pose là où il ne couvre rien, sinon il se réduit aux minutes
  function ranger(){if(!carte)return;var T=carte.getSize(),v=vus(),fixe=[],pris=[],P={},O={},mieux=null;
    function boiteDe(p,dx,dy,w,h){return[p.x+dx,p.y+dy,p.x+dx+w,p.y+dy+h]}
    function libre(b){return b[0]>4&&b[1]>4&&b[2]<T.x-4&&b[3]<T.y-22&&!pris.some(function(q){return b[0]<q[2]+3&&b[2]>q[0]-3&&b[1]<q[3]+3&&b[3]>q[1]-3})}
    fixe.push([0,0,52,84]);
    if(innerWidth<901&&plan&&plan.classList.contains('ouvert'))fixe.push([T.x/2-95,T.y-90,T.x/2+95,T.y]);
    var tous=[{s:'flore',a:F[0],o:F[1]}].concat(v).filter(function(l){return reps[l.s]&&reps[l.s].getElement()});
    tous.forEach(function(l){var p=P[l.s]=carte.latLngToContainerPoint([l.a,l.o]),t=reps[l.s].getElement().querySelector('.we-rep');fixe.push([p.x-7,p.y-7,p.x+7,p.y+7]);
      O[l.s]=['','court'].map(function(k){t.classList.toggle('court',!!k);return[t.offsetWidth,t.offsetHeight]})});
    // plusieurs ordres essayés, on garde celui qui montre le plus de noms
    for(var tour=0;tour<tous.length&&(!mieux||mieux.note);tour++){pris=fixe.slice();var essai={note:0,pose:{}};
      [tous[0]].concat(tous.slice(1+tour),tous.slice(1,1+tour)).forEach(function(l){var p=P[l.s],ok=O[l.s].some(function(d,k){var w=d[0],h=d[1];
        return[[11,-h/2],[-w-11,-h/2],[-w/2,-h-11],[-w/2,11],[9,-h-6],[9,6],[-w-9,-h-6],[-w-9,6],[-w/2,-h-30],[-w/2,30],[14,-h-22],[14,22],[-w-14,-h-22],[-w-14,22]].some(function(c){var b=boiteDe(p,c[0],c[1],w,h);if(!libre(b))return false;pris.push(b);essai.pose[l.s]=[c[0],c[1],k];essai.note+=k;return true})});if(!ok)essai.note+=3});
      if(!mieux||essai.note<mieux.note)mieux=essai}
    tous.forEach(function(l){var t=reps[l.s].getElement().querySelector('.we-rep'),q=mieux.pose[l.s]||(l.s==='flore'?[11,-15,0]:null);t.style.visibility=q?'':'hidden';if(q){t.classList.toggle('court',!!q[2]);t.style.left=q[0]+'px';t.style.top=q[1]+'px'}})}
  function cadrer(doux){if(!carte)return;var v=vus();L0.forEach(function(l){var m=reps[l.s];v.indexOf(l)>=0?m.addTo(carte):m.remove()});if(!v.length)return;
    // un hôtel nettement plus loin que les autres ne dézoome pas toute la carte
    var pres=v.filter(function(l){return !l.u||Math.abs(l.a-F[0])+Math.abs(l.o-F[1])*.69<.045&&l.a>F[0]-.02});
    carte.fitBounds([F].concat((pres.length?pres:v).map(function(l){return[l.a,l.o]})),{paddingTopLeft:[56,46],paddingBottomRight:[70,46],maxZoom:14,animate:!!doux&&!calme,duration:.45});ranger()}
  function poser(){carte=L.map(boite,{scrollWheelZoom:false,zoomSnap:.5});L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:19}).addTo(carte);carte.setView(F,10);
    var ic=function(c,t){return L.divIcon({className:'we-mq',html:'<i class="we-pt '+c+'"></i><span class="we-rep '+c+'">'+t+'</span>',iconSize:[0,0]})},net=function(t){return String(t).replace(/[&<>"]/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
    reps.flore=L.marker(F,{icon:ic('flore','<b>FLORE</b>'),interactive:false}).addTo(carte);
    L0.forEach(function(l){reps[l.s]=L.marker([l.a,l.o],{icon:ic('','<span>'+net(l.r)+'</span><b>'+l.m+' min</b>'),title:l.n,riseOnHover:true}).addTo(carte).on('click',function(){if(l.u)window.open(l.u,'_blank','noopener');else if(liste)location.href='/sejour/'+l.s+'/'})});carte.on('zoomend moveend resize',ranger);cadrer();if(document.fonts)document.fonts.ready.then(ranger)}
  function charger(){if(charger.fait)return;charger.fait=1;var c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);var j=document.createElement('script');j.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';j.onload=poser;document.body.appendChild(j)}
  if('IntersectionObserver'in window){var o=new IntersectionObserver(function(l){if(l[0].isIntersecting){o.disconnect();charger()}},{rootMargin:'300px'});o.observe(boite)}else charger();
  // on survole un lieu dans la liste : son repère ressort, avec son nom
  var sorti=0;function montrer(s,y){var m=reps[s];if(!m||!carte)return;var l=L0.filter(function(x){return x.s===s})[0];if(y&&!carte.hasLayer(m)&&cat==='tout'){bloc=l.c;cadrer()}
    var e=m.getElement();if(!e)return;e.classList.toggle('on',y);m.setZIndexOffset(y?2000:0);if(y&&!carte.getBounds().pad(-.06).contains(m.getLatLng())){sorti=1;carte.fitBounds([F,m.getLatLng()],{padding:[70,60],maxZoom:14,animate:false});ranger()}else if(!y&&sorti){sorti=0;cadrer()}if(y){var t=e.querySelector('.we-rep');if(t.classList.contains('court')||t.style.visibility){t.classList.remove('court');t.style.visibility='';t.style.left='11px';t.style.top='-15px'}}else ranger()}
  if(liste)document.querySelectorAll('.we-liste [data-slug]').forEach(function(a){[['mouseenter',1],['mouseleave',0],['focusin',1],['focusout',0]].forEach(function(t){a.addEventListener(t[0],function(){if(large())montrer(a.dataset.slug,!!t[1])})})});
  if(liste&&'IntersectionObserver'in window){var vb=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting&&bloc!==x.target.dataset.cat){bloc=x.target.dataset.cat;if(cat==='tout'&&large())cadrer(1)}})},{rootMargin:'-38% 0px -60% 0px'});document.querySelectorAll('.we-bloc').forEach(function(b,i){if(!i)bloc=b.dataset.cat;vb.observe(b)})}
  function choisir(c){cat=c;document.querySelectorAll('.we-onglets [data-cat]').forEach(function(b){var y=b.dataset.cat===c;b.classList.toggle('active',y);b.setAttribute('aria-pressed',y)});document.querySelectorAll('.we-bloc').forEach(function(b){b.hidden=c!=='tout'&&b.dataset.cat!==c});cadrer(1);var h=document.getElementById('activites');if(h.getBoundingClientRect().top<-40)h.scrollIntoView()}
  document.querySelectorAll('.we-onglets [data-cat]').forEach(function(b){b.addEventListener('click',function(){choisir(b.dataset.cat);history.replaceState(null,'',location.pathname+(cat==='tout'?'':'#'+cat))})});
  document.querySelectorAll('[data-carte]').forEach(function(b){b.addEventListener('click',function(){var y=plan.classList.toggle('ouvert');document.body.style.overflow=y?'hidden':'';if(y){charger();setTimeout(function(){if(carte){carte.invalidateSize();cadrer()}},60)}})});
  // les photos d'une fiche s'ouvrent en grand
  var G=[].slice.call(document.querySelectorAll('.we-galerie img'));
  if(G.length&&window.HTMLDialogElement){var D=document.createElement('dialog');D.className='we-grand';D.setAttribute('aria-label','Photos en grand');
    var fl='<svg class="d fleche" aria-hidden="true"><use href="/assets/fait-main/signes.svg#fleche"/></svg>';
    D.innerHTML='<div class="we-piste">'+G.map(function(){return'<figure><img alt="" decoding="async"></figure>'}).join('')+'</div><button class="we-x" type="button">Fermer</button>'+(G.length>1?'<button class="we-fl av" type="button" aria-label="Photo précédente">'+fl+'</button><button class="we-fl ap" type="button" aria-label="Photo suivante">'+fl+'</button><p class="we-n" aria-live="polite"></p>':'');
    document.body.appendChild(D);var P=D.querySelector('.we-piste'),I=D.querySelectorAll('img'),N=D.querySelector('.we-n'),ou=0,retour;
    var charge=function(k){[k,k+1,k-1].forEach(function(x){x=(x+G.length)%G.length;if(!I[x].src){I[x].src=G[x].src;I[x].alt=G[x].alt}})},ici=function(){ou=Math.round(P.scrollLeft/P.clientWidth);charge(ou);if(N)N.textContent=(ou+1)+' / '+G.length},aller=function(k,vite){k=(k+G.length)%G.length;charge(k);P.scrollTo({left:k*P.clientWidth,behavior:vite||calme?'instant':'smooth'});if(vite)ici()};
    var ouvrir=function(k){retour=document.activeElement;D.showModal();document.documentElement.style.overflow='hidden';aller(k,1)};
    P.addEventListener('scroll',ici,{passive:true});D.addEventListener('close',function(){document.documentElement.style.overflow='';if(retour)retour.focus({preventScroll:true})});
    D.addEventListener('click',function(e){if(e.target.closest('.we-x')||!e.target.closest('img,button'))D.close();else if(e.target.closest('.we-fl'))aller(ou+(e.target.closest('.ap')?1:-1))});
    D.addEventListener('keydown',function(e){if(e.key==='ArrowRight')aller(ou+1);if(e.key==='ArrowLeft')aller(ou-1)});addEventListener('resize',function(){if(D.open)aller(ou,1)});
    G.forEach(function(g,k){g.tabIndex=0;g.setAttribute('role','button');g.setAttribute('aria-label','Voir en grand : '+g.alt);g.addEventListener('click',function(){ouvrir(k)});g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();ouvrir(k)}})});
    var T=document.querySelector('.we-tout');if(T)T.addEventListener('click',function(){ouvrir(0)})}
  // anciennes adresses : /sejour/#appart-city-classic-bourg-en-bresse mène à la page du lieu
  function parAdresse(){var v=decodeURIComponent(location.hash.slice(1));if(!plan||!v)return;if(L0.some(function(l){return l.s===v}))location.replace('/sejour/'+v+'/');else if(document.querySelector('.we-bloc[data-cat="'+CSS.escape(v)+'"]')){choisir(v);requestAnimationFrame(function(){document.getElementById('activites').scrollIntoView()})}}
  parAdresse();addEventListener('hashchange',parAdresse);
})();
