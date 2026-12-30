/* Formulaire de don HelloAsso : hauteur, message d'attente. Le lien de secours vers HelloAsso est dans la page, toujours visible. */
(function(){
  var f = document.getElementById('haWidgetLight');
  if (!f) return;
  function pret(){
    var sk = document.getElementById('don-skeleton');
    if (sk) sk.remove();
  }
  // Écouté dès le départ : le formulaire peut envoyer sa hauteur avant la fin de son chargement
  window.addEventListener('message', function(e){
    if (!/^https:\/\/([a-z0-9-]+\.)*helloasso\.com$/.test(e.origin)) return;
    var h = e.data && parseFloat(e.data.height);
    if (h > 300) f.style.height = Math.ceil(h) + 'px';
    pret();
  });
  f.addEventListener('load', function(){ if (f.getAttribute('src')) pret(); });
})();
