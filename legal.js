/* ===================================================================
   FLORE Festival · Mentions légales, confidentialité et bandeau cookies
   Fichier autonome : styles, fenêtres modales et bandeau sont injectés
   au chargement. À inclure avec <script src="legal.js" defer></script>.

   Déclencheurs : tout élément avec data-legal="mentions" ou
   data-legal="confidentialite" ouvre la fenêtre correspondante.
   =================================================================== */
(function () {
  'use strict';

  /* ---------- Styles ---------- */
  var CSS = [
    '.lgl-link{background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;text-decoration:none;transition:color .2s}',
    '.lgl-link:hover{color:var(--sun,#DAEF52)}',
    '.footer-legal{display:inline-flex;flex-wrap:wrap;gap:8px;align-items:center}',

    '.lgl-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(11,24,50,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;visibility:hidden;transition:opacity .3s ease,visibility .3s ease}',
    '.lgl-overlay[hidden]{display:none}',
    '.lgl-overlay.open{opacity:1;visibility:visible;transition:opacity .3s ease,visibility 0s}',
    '.lgl-card{position:relative;display:flex;flex-direction:column;background:#fff;width:100%;max-width:640px;max-height:86vh;border-radius:28px;box-shadow:0 40px 90px rgba(11,24,50,.4);transform:translateY(22px) scale(.97);transition:transform .34s cubic-bezier(.34,.1,.2,1)}',
    '.lgl-overlay.open .lgl-card{transform:translateY(0) scale(1)}',
    '.lgl-close{position:absolute;top:14px;right:14px;z-index:2;width:40px;height:40px;border:none;border-radius:50%;background:var(--sky-pale,#E7F4FB);color:var(--ink,#15395B);font-size:1.6rem;line-height:1;cursor:pointer;display:grid;place-items:center;transition:background .2s,transform .2s}',
    '.lgl-close:hover{background:var(--sun,#DAEF52);transform:rotate(90deg)}',
    '.lgl-body{overflow-y:auto;margin-top:60px;padding:0 38px 34px;-webkit-overflow-scrolling:touch}',
    '.lgl-kicker{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.74rem;letter-spacing:.12em;text-transform:uppercase;color:var(--sun-deep,#92A824);margin-bottom:10px}',
    '.lgl-body h2{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:800;font-size:1.85rem;line-height:1.1;letter-spacing:-.02em;color:var(--ink,#15395B);margin-bottom:12px}',
    '.lgl-body h3{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:1.06rem;color:var(--sky-deep,#2E7FB8);margin:22px 0 6px}',
    '.lgl-body p{font-family:\'Inter FLORE\',system-ui,sans-serif;font-size:.95rem;line-height:1.62;color:var(--ink-soft,#5C7993);margin-bottom:10px}',
    '.lgl-body ul{list-style:none;display:flex;flex-direction:column;gap:8px;margin:6px 0 12px}',
    '.lgl-body li{font-family:\'Inter FLORE\',system-ui,sans-serif;font-size:.95rem;line-height:1.6;color:var(--ink-soft,#5C7993);padding-left:18px;position:relative}',
    '.lgl-body li::before{content:"";position:absolute;left:0;top:9px;width:6px;height:6px;border-radius:50%;background:var(--sun,#DAEF52)}',
    '.lgl-body strong{color:var(--ink,#15395B);font-weight:700}',
    '.lgl-body a{color:var(--sky-deep,#2E7FB8);text-decoration:underline;font-weight:600}',
    '.lgl-todo{color:#C77B1E;font-style:italic;font-weight:600}',
    '.lgl-updated{margin-top:20px;font-size:.83rem;font-style:italic}',

    '.lgl-cookie{position:fixed;left:22px;bottom:22px;z-index:9000;width:332px;max-width:calc(100vw - 44px);background:#fff;border:1px solid rgba(21,57,91,.08);border-radius:22px;padding:21px 22px 19px;box-shadow:0 24px 60px rgba(11,24,50,.28);transform:translateX(-135%);transition:transform .55s cubic-bezier(.34,.1,.2,1)}',
    '.lgl-cookie.show{transform:translateX(0)}',
    '.lgl-cookie .ck-top{display:flex;align-items:center;gap:9px;margin-bottom:7px}',
    '.lgl-cookie .ck-emoji{font-size:1.45rem;line-height:1}',
    '.lgl-cookie h4{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:800;font-size:1.08rem;color:var(--ink,#15395B)}',
    '.lgl-cookie p{font-family:\'Inter FLORE\',system-ui,sans-serif;font-size:.86rem;line-height:1.55;color:var(--ink-soft,#5C7993);margin-bottom:14px}',
    '.lgl-cookie .ck-court{display:none}',
    '.lgl-cookie .ck-learn{background:none;border:none;padding:0;font:inherit;color:var(--sky-deep,#2E7FB8);font-weight:700;text-decoration:underline;cursor:pointer}',
    '.lgl-cookie .ck-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap}',
    '.lgl-cookie .ck-ok{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.9rem;background:var(--ink,#15395B);color:var(--white,#fff);border:none;cursor:pointer;padding:11px 22px;border-radius:100px;transition:transform .2s,background .2s}',
    '.lgl-cookie .ck-ok:hover{transform:translateY(-2px);background:var(--navy,#0B1832)}',
    '.lgl-cookie .ck-decline{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.9rem;background:none;color:var(--ink-soft,#5C7993);border:1px solid rgba(21,57,91,.18);cursor:pointer;padding:10px 18px;border-radius:100px;transition:background .2s}',
    '.lgl-cookie .ck-decline:hover{background:rgba(21,57,91,.06)}',
    '.lgl-cookie .ck-more{font-family:\'Inter FLORE\',system-ui,sans-serif;font-size:.84rem;font-weight:600;color:var(--ink-soft,#5C7993);background:none;border:none;cursor:pointer;text-decoration:underline;width:100%;text-align:center;margin-top:2px}',
    '@media (pointer:coarse){.lgl-cookie .ck-more{position:relative}.lgl-cookie .ck-more::before{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}}',
    '.lgl-cookie .ck-custom{margin-top:14px;padding-top:14px;border-top:1px solid rgba(21,57,91,.1);display:flex;flex-direction:column;gap:14px}',
    '.lgl-cookie .ck-custom[hidden]{display:none}',
    '.lgl-cookie .ck-toggle{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}',
    '.lgl-cookie .ck-toggle-text strong{display:block;font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.86rem;color:var(--ink,#15395B)}',
    '.lgl-cookie .ck-toggle-text small{display:block;font-size:.78rem;line-height:1.4;color:var(--ink-soft,#5C7993);margin-top:2px}',
    '.lgl-cookie .ck-switch{position:relative;flex:none;width:38px;height:22px;margin-top:2px}',
    '.lgl-cookie .ck-switch input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}',
    '.lgl-cookie .ck-switch .ck-track{position:absolute;inset:0;background:rgba(21,57,91,.18);border-radius:100px;transition:background .2s}',
    '.lgl-cookie .ck-switch .ck-thumb{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(11,24,50,.3);transition:transform .2s}',
    '.lgl-cookie .ck-switch input:checked ~ .ck-track{background:var(--sky-deep,#2E7FB8)}',
    '.lgl-cookie .ck-switch input:checked ~ .ck-thumb{transform:translateX(16px)}',
    '.lgl-cookie .ck-switch input:disabled{cursor:not-allowed}',
    '.lgl-cookie .ck-switch input:disabled ~ .ck-track{opacity:.5}',
    '.lgl-cookie .ck-save{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.88rem;background:var(--ink,#15395B);color:var(--white,#fff);border:none;cursor:pointer;padding:10px 20px;border-radius:100px;align-self:flex-start;transition:background .2s,transform .2s}',
    '.lgl-cookie .ck-save:hover{background:var(--navy,#0B1832);transform:translateY(-2px)}',
    'body.lgl-locked{overflow:hidden}',
    '.lgl-body .lgl-langue{margin-bottom:14px;font-style:italic}',
    /* Tant que le choix des cookies n'est pas fait, le bas de page s'allonge : le bandeau ne cache plus les mentions légales, les CGV ni les langues */
    'body.fm:has(.lgl-cookie.show) .sf-bottom{padding-bottom:112px}',
    '@media(max-width:480px){.lgl-cookie{left:14px;right:14px;bottom:14px;width:auto}.lgl-body{padding:0 22px 28px}}',
    /* Téléphone : barre fine en haut de l'écran (19/12/2026), phrase courte, elle ne cache plus les boutons du premier écran ; mêmes choix qu'avant */
    '@media(max-width:480px){.lgl-cookie{left:8px;right:8px;top:8px;bottom:auto;max-width:none;transform:translateY(-140%);padding:9px 12px;border-radius:14px}.lgl-cookie.show{transform:none}.lgl-cookie .ck-top,.lgl-cookie .ck-long{display:none}.lgl-cookie .ck-court{display:inline}.lgl-cookie p{font-size:.76rem;line-height:1.35;margin-bottom:7px}.lgl-cookie .ck-row{flex-wrap:nowrap;gap:6px}.lgl-cookie .ck-ok,.lgl-cookie .ck-decline{padding:7px 13px;font-size:.8rem;white-space:nowrap}.lgl-cookie .ck-more{width:auto;margin:0 0 0 auto;font-size:.74rem;white-space:nowrap}.lgl-cookie .ck-custom{margin-top:8px;padding-top:8px;gap:10px}}',
    '@media(prefers-reduced-motion:reduce){.lgl-overlay,.lgl-overlay.open,.lgl-card,.lgl-cookie{transition:none}.lgl-close:hover{transform:none}}',
    '.lgl-manage-cookies{font-family:\'Inter FLORE\',system-ui,sans-serif;font-weight:700;font-size:.88rem;background:var(--sun,#DAEF52);color:var(--ink,#15395B);border:none;cursor:pointer;padding:10px 20px;border-radius:100px;transition:transform .2s,background .2s}',
    '.lgl-manage-cookies:hover{transform:translateY(-2px);background:var(--sun-deep,#92A824)}'
  ].join('');

  /* ---------- Mentions légales ---------- */
  var MENTIONS =
    '<div class="lgl-kicker">Informations légales</div>' +
    '<h2 id="lgl-mentions-title">Mentions légales</h2>' +
    '<p>Conformément à la loi pour la confiance dans l\'économie numérique (LCEN), voici les informations relatives à l\'éditeur et à l\'hébergeur du présent site.</p>' +

    '<h3>Éditeur du site</h3>' +
    '<p><strong>MG Entertainment</strong>, association régie par la loi du 1<sup>er</sup> juillet 1901.<br>' +
    'Siège social : 7 rue Pierre Bernin, 01800 Meximieux.<br>' +
    'N° RNA : W012014876.<br>' +
    'SIREN : 889 266 037.<br>' +
    'SIRET : 889 266 037 00023.<br>' +
    'Licence d\'entrepreneur de spectacles vivants : n° 3-031205.<br>' +
    'Téléphone : 07 44 98 00 15<br>' +
    'E-mail : <a href="mailto:contact@mgentertainment.fr">contact@mgentertainment.fr</a><br>' +
    '</p>' +

    '<h3>Directeur de la publication</h3>' +
    '<p>Morgan Spirli, en qualité de président de l\'association.</p>' +

    '<h3>Hébergeur</h3>' +
    '<p>Le site est hébergé par <strong>GitHub, Inc.</strong> via le service GitHub Pages.<br>' +
    '88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.<br>' +
    '<a href="https://github.com" target="_blank" rel="noopener">github.com</a></p>' +

    '<h3>Nom de domaine</h3>' +
    '<p>Le nom de domaine flore-festival.fr est enregistré auprès de <strong>Infomaniak Network SA</strong>.<br>' +
    'Rue Eugène-Marziano 25, 1227 Genève, Suisse.<br>' +
    '<a href="https://www.infomaniak.com" target="_blank" rel="noopener">infomaniak.com</a></p>' +

    '<h3>Propriété intellectuelle</h3>' +
    '<p>La marque « FLORE FESTIVAL » est déposée à l\'INPI par Morgan Spirli et exploitée par MG Entertainment avec son autorisation. Les autres contenus de ce site (textes, visuels, illustrations, identité graphique, mascotte « Florette » et logo) sont la propriété de MG Entertainment, sauf mention contraire. Toute reproduction, représentation ou diffusion, totale ou partielle, sans autorisation écrite préalable, est interdite.</p>' +

    '<h3>Crédits et ressources</h3>' +
    '<p>Police d\'écriture : Inter FLORE. Animations au défilement : bibliothèque AOS (Animate On Scroll). Carte : Leaflet, fonds de carte © contributeurs OpenStreetMap. Certaines photos d\'illustration : Unsplash. Illustrations originales (mascotte Florette, motifs floraux) : MG Entertainment.</p>' +

    '<h3>Responsabilité</h3>' +
    '<p>MG Entertainment s\'efforce d\'assurer l\'exactitude des informations publiées (lieu, dates, tarifs, programmation). Celles-ci sont données à titre indicatif et susceptibles d\'évoluer ; les informations définitives seront communiquées avant l\'événement.</p>' +

    '<p class="lgl-updated">Pour toute question : <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a></p>';

  /* ---------- Confidentialité et cookies ---------- */
  var CONFID =
    '<div class="lgl-kicker">Vie privée</div>' +
    '<h2 id="lgl-confid-title">Confidentialité et cookies</h2>' +
    '<p>MG Entertainment attache de l\'importance à la protection de vos données. Cette page explique, en toute transparence, ce que le site collecte (très peu) et comment il fonctionne.</p>' +

    '<h3>1. Responsable du traitement</h3>' +
    '<p>MG Entertainment, association loi 1901, 7 rue Pierre Bernin, 01800 Meximieux. Contact : <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a>.</p>' +

    '<h3>2. Données collectées</h3>' +
    '<p>Ce site est volontairement minimaliste. Selon le formulaire utilisé :</p>' +
    '<ul>' +
      '<li><strong>Newsletter, liste d\'attente et formulaires de candidature</strong> (exposants, artistes, causeries, hébergement, Guide FLORE, Club Influence...) : les informations que vous saisissez (nom, e-mail, et selon le formulaire téléphone, adresse, présentation de votre activité) sont transmises via notre prestataire technique <strong>Web3Forms</strong>, qui nous les fait parvenir par e-mail.</li>' +
      '<li><strong>Nos e-mails d\'information</strong> : si vous vous inscrivez à la newsletter ou à la liste d\'attente, votre adresse est enregistrée chez <strong>Brevo</strong>, le prestataire français qui envoie nos e-mails. Il nous indique si un message a été ouvert et quels liens ont été suivis, pour savoir ce qui vous intéresse. Chaque message contient un lien pour vous désinscrire en un clic.</li>' +
      '<li><strong>Demandes presse</strong> (page Espace presse) : votre identité, votre média, vos coordonnées et votre demande (accréditation, interview, question, visuels) sont enregistrées dans la base de données de FLORE, hébergée par <strong>Supabase</strong> dans l\'Union européenne, consultées seulement par l\'équipe presse de FLORE et conservées jusqu\'à un an après le festival, ou supprimées sur simple demande.</li>' +
      '<li><strong>Pack Partenaire Digital</strong> (page Nos partenaires) : la marque, le contact (nom, fonction, e-mail, téléphone facultatif) puis, dans l\'espace partenaire, les informations de facturation (raison sociale, adresse, SIRET et TVA facultatifs) sont enregistrés dans la base de données de FLORE, hébergée par <strong>Supabase</strong> dans l\'Union européenne, consultés seulement par l\'équipe partenariats et conservés le temps du partenariat puis selon les obligations comptables.</li>' +
      '<li><strong>Bénévoles</strong> (page Devenir bénévole, puis votre espace bénévole) : votre identité et votre e-mail lors de la demande, puis vos coordonnées, votre âge, vos disponibilités et vos préférences de mission saisis dans votre espace sont enregistrés dans la base de données de FLORE, hébergée par <strong>Supabase</strong> dans l\'Union européenne, consultées seulement par l\'équipe FLORE qui organise les bénévoles et conservées jusqu\'à un an après le festival, ou supprimées sur simple demande.</li>' +
      '<li><strong>Club Influence</strong> : la candidature (identité, pseudo, e-mail, téléphone facultatif, ville, liens et nombre d\'abonnés de vos réseaux, part de votre audience en France, présentation de votre contenu) est enregistrée dans la base de données de FLORE, hébergée par <strong>Supabase</strong> dans l\'Union européenne, et consultée seulement par l\'équipe FLORE qui étudie les candidatures. Elle est conservée pendant le festival et jusqu\'à un an après la dernière édition à laquelle vous avez participé, ou supprimée sur simple demande.</li>' +
      '<li><strong>Suivi des erreurs techniques</strong> (tout le site, les espaces exposant, partenaire, Club, équipe et presse, et l\'outil interne de l\'équipe) : quand une page rencontre une erreur, des informations techniques (page concernée, navigateur, système, message d\'erreur, temps de chargement) sont transmises à notre prestataire <strong>Sentry</strong>, avec des données hébergées dans l\'Union européenne. Aucun cookie n\'est déposé, l\'adresse IP n\'est pas conservée, les adresses e-mail et codes de connexion sont masqués avant l\'envoi, et rien de ce que vous saisissez ou voyez à l\'écran n\'est enregistré. Ces informations servent seulement à corriger les problèmes et sont supprimées automatiquement, au plus tard au bout de 90 jours.</li>' +
      '<li><strong>Contact direct</strong> : si vous nous écrivez, nous conservons votre message le temps nécessaire pour vous répondre.</li>' +
      '<li><strong>Messages sur Instagram et Facebook</strong> : quand vous écrivez à @flore.festival ou à la page Flore Festival, nous recevons votre message, votre nom de profil et votre photo de profil publique. L\'équipe FLORE les lit et y répond, dans l\'application Instagram ou Facebook, ou avec son outil interne relié à l\'API officielle de Meta. Ces messages servent seulement à vous répondre et à suivre l\'échange (par exemple un partenariat ou une demande presse). Ils ne sont ni revendus, ni utilisés pour de la publicité.</li>' +
      '<li><strong>Dons</strong> : les dons sont collectés par <strong>HelloAsso</strong>, plateforme de paiement des associations, qui traite vos données (identité, coordonnées, paiement) selon ses propres conditions, consultables sur <a href="https://www.helloasso.com" target="_blank" rel="noopener">helloasso.com</a>. Le formulaire HelloAsso intégré au site ne se charge que lorsque vous ouvrez le module de don ou arrivez à la section dédiée.</li>' +
    '</ul>' +

    '<h3>3. Billetterie (Weezevent)</h3>' +
    '<p>Lorsque vous achetez un billet, vos informations (nom, prénom, e-mail, adresse postale/pays, et selon le mode de paiement choisi les données nécessaires à la transaction) sont collectées et traitées par notre prestataire de billetterie <strong>Weezevent</strong>, qui agit comme sous-traitant pour le compte de MG Entertainment (responsable du traitement). Ces données servent à traiter votre commande, vous envoyer vos billets, gérer le contrôle d\'accès le jour de l\'événement et, si vous l\'avez accepté, vous informer des prochaines éditions.</p>' +
    '<p>Si vous souscrivez l\'assurance annulation optionnelle, les données nécessaires à votre couverture sont transmises à <strong>Protect Group</strong>, qui les traite selon ses propres conditions communiquées lors de la souscription.</p>' +
    '<p>Nous pouvons publier des statistiques agrégées et anonymisées issues de ces données (par exemple, la répartition géographique de nos acheteurs par département ou par pays), sans qu\'aucun billet ni acheteur ne soit identifiable individuellement.</p>' +
    '<p>Le traitement de vos données par Weezevent est également régi par leurs propres conditions, consultables sur <a href="https://www.weezevent.com" target="_blank" rel="noopener">weezevent.com</a>.</p>' +

    '<h3>4. Finalités et bases légales</h3>' +
    '<p>Vos données servent uniquement à répondre à votre demande, instruire votre candidature, traiter votre commande de billets ou de don, ou vous informer de l\'actualité du festival. Bases légales : votre consentement (newsletter, liste d\'attente, cookies de mesure et de publicité), l\'exécution du contrat ou de mesures précontractuelles (billetterie, candidatures), et nos obligations légales (comptabilité). Vos données ne sont ni vendues, ni cédées, ni transmises à des tiers à des fins commerciales.</p>' +

    '<h3>5. Destinataires et transferts hors de l\'Union européenne</h3>' +
    '<p>Vos données sont destinées à l\'équipe de MG Entertainment et à ses prestataires techniques, dans la limite de leurs missions : Web3Forms (formulaires), Brevo (envoi des e-mails d\'information), Supabase (base de données, dans l\'Union européenne), Weezevent (billetterie), HelloAsso (dons), GitHub (hébergement du site), Google (mesure d\'audience) et Meta (mesure publicitaire, messages Instagram et Facebook). Certains sont situés hors de l\'Union européenne, notamment aux États-Unis. Ces transferts sont encadrés par le cadre de protection des données UE-États-Unis (Data Privacy Framework) lorsque le prestataire y adhère, ou à défaut par les clauses contractuelles types de la Commission européenne.</p>' +

    '<h3>6. Durée de conservation</h3>' +
    '<ul>' +
      '<li><strong>Candidatures et échanges par e-mail</strong> : le temps nécessaire à leur traitement, puis supprimés.</li>' +
      '<li><strong>Newsletter et liste d\'attente</strong> : jusqu\'à votre désinscription, et au plus 3 ans après votre dernier contact avec nous.</li>' +
      '<li><strong>Billetterie et dons</strong> : le temps nécessaire à l\'organisation de l\'événement, puis la durée imposée par nos obligations comptables (10 ans pour les pièces comptables).</li>' +
      '<li><strong>Messages Instagram et Facebook</strong> : ils restent dans la messagerie de Meta tant que la conversation n\'est pas supprimée. Ce que nous en notons dans nos outils (nom de la marque ou du média, suite donnée) est conservé le temps de l\'échange, puis 3 ans au plus après le dernier contact.</li>' +
      '<li><strong>Votre choix sur les cookies</strong> : 6 mois, après quoi il vous est redemandé. Les cookies de mesure et de publicité ont une durée de vie de 13 mois au maximum.</li>' +
    '</ul>' +

    '<h3>7. Vos droits</h3>' +
    '<p>Conformément au RGPD et à la loi Informatique et Libertés, vous disposez d\'un droit d\'accès, de rectification, d\'effacement, de limitation, d\'opposition et de portabilité de vos données, du droit de retirer votre consentement à tout moment, et du droit de définir des directives sur le sort de vos données après votre décès. Pour vous désinscrire ou exercer ces droits, écrivez à <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a> : nous répondons sous un mois. Vous pouvez également adresser une réclamation à la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noopener">cnil.fr</a>).</p>' +
    '<p><strong>Supprimer vos données de messagerie</strong> : pour faire effacer vos messages Instagram ou Facebook et ce que nous en avons noté, écrivez à <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a> ou envoyez « Supprimer mes données » en message à @flore.festival. Nous les effaçons de nos outils sous un mois et vous le confirmons. Vous pouvez aussi supprimer la conversation vous-même dans l\'application.</p>' +

    '<h3>8. Cookies et traceurs</h3>' +
    '<p>Ce site ne fait aucun profilage à des fins autres que la mesure d\'audience et publicitaire décrites ici, et ne revend jamais vos données. Avec votre consentement uniquement, il utilise <strong>Google Analytics</strong> (comprendre de façon anonymisée comment le site est visité : pages consultées, provenance, appareil) et le <strong>Pixel Meta</strong> (Facebook/Instagram), qui mesure l\'efficacité de nos publications et campagnes sur ces réseaux.</p>' +
    '<ul>' +
      '<li><strong>Google Analytics</strong> et <strong>Pixel Meta</strong> : déposés uniquement si vous les acceptez sur le bandeau cookies (tout accepter, ou un par un via « Personnaliser »). Refuser n\'affecte pas votre navigation.</li>' +
      '<li><strong>Contenus intégrés</strong> : les lecteurs YouTube et Spotify des fiches artistes ne se chargent que si vous cliquez dessus. Ces services peuvent alors déposer leurs propres traceurs. Le formulaire de don HelloAsso suit la même logique (voir point 2).</li>' +
      '<li><strong>Stockage local</strong> : nous mémorisons sur votre appareil votre choix sur les cookies, pour ne pas vous le redemander à chaque visite. Cette donnée reste dans votre navigateur.</li>' +
      '<li><strong>Ressources techniques</strong> : pour afficher le site, certains fichiers sont chargés depuis des serveurs tiers : hébergement (GitHub Pages), images (bunny.net), bibliothèques d\'animation et de carte (unpkg), fonds de carte (OpenStreetMap) et quelques photos (Unsplash). Ces serveurs reçoivent votre adresse IP, nécessaire pour vous transmettre les fichiers, sans traceur ni suivi de votre navigation de notre part.</li>' +
    '</ul>' +
    '<p><button type="button" class="lgl-manage-cookies">Modifier mon choix sur les cookies</button></p>' +

    '<p class="lgl-updated">Dernière mise à jour : 25 décembre 2026.</p>';

  /* ---------- Conditions générales de vente (billetterie) ---------- */
  var CGV =
    '<div class="lgl-kicker">Billetterie</div>' +
    '<h2 id="lgl-cgv-title">Conditions générales de vente</h2>' +
    '<p>Les présentes conditions régissent la vente des billets d\'accès au festival FLORE, organisé par MG Entertainment, association loi 1901.</p>' +

    '<h3>1. Objet et vendeur</h3>' +
    '<p>Le vendeur et organisateur du festival est <strong>MG Entertainment</strong>, association loi 1901, 7 rue Pierre Bernin, 01800 Meximieux, SIRET 889 266 037 00023, licence d\'entrepreneur de spectacles vivants n° 3-031205, <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a>. La billetterie est assurée par notre prestataire <strong>Weezevent</strong>, plateforme de billetterie en ligne, qui agit en tant que prestataire technique de paiement et d\'émission des billets.</p>' +

    '<h3>2. Prix</h3>' +
    '<p>Les prix des billets sont indiqués en euros, toutes taxes comprises (TTC). Ils peuvent inclure des frais de service, clairement affichés dans le panier avant validation du paiement. Le Pass Journée est proposé en tarif Prévente dans la limite des places disponibles, puis au tarif plein une fois ce contingent épuisé.</p>' +

    '<h3>3. Commande et paiement</h3>' +
    '<p>La commande est finalisée après acceptation des présentes conditions et paiement intégral par carte bancaire, via l\'interface sécurisée de Weezevent. Une confirmation de commande et les billets sont envoyés par e-mail à l\'adresse renseignée lors de l\'achat.</p>' +

    '<h3>4. Droit de rétractation</h3>' +
    '<p>Conformément à l\'article L221-28 du Code de la consommation, les prestations de loisirs fournies à une date déterminée ne bénéficient pas du droit de rétractation de 14 jours applicable aux achats à distance.</p>' +

    '<h3>5. Annulation, report ou modification</h3>' +
    '<p>En cas d\'annulation du festival par l\'organisateur, les billets sont intégralement remboursés. En cas de report, les billets déjà acquis restent valables pour la nouvelle date ; un remboursement peut être proposé selon les circonstances. Hors annulation ou report par l\'organisateur, les billets ne sont ni repris ni échangés, sauf disposition contraire prévue par la loi ou souscription à l\'assurance annulation optionnelle décrite à l\'article 6.</p>' +

    '<h3>6. Assurance annulation (optionnelle)</h3>' +
    '<p>Une assurance annulation optionnelle, proposée lors de l\'achat et gérée par le prestataire tiers <strong>Protect Group</strong>, peut être souscrite en complément du billet. Il s\'agit d\'une assurance contre certains imprévus graves et justifiables, et non d\'un droit de rétractation ni d\'une possibilité d\'annulation pour simple changement d\'avis, indisponibilité ou erreur de date.</p>' +
    '<p>Les motifs couverts, les justificatifs exigés et la procédure complète de demande sont définis par les conditions générales de remboursement de Protect Group, communiquées dans l\'e-mail de confirmation de commande. Toute demande de remboursement au titre de cette assurance s\'effectue directement auprès de Protect Group ; l\'organisateur ne gère pas ces demandes et n\'intervient pas dans leur traitement.</p>' +

    '<h3>7. Accès au festival</h3>' +
    '<p>L\'accès au site se fait sur présentation du billet (format papier ou numérique) et d\'une pièce d\'identité si demandée. Toute personne dont le comportement compromet la sécurité ou le bon déroulement de l\'événement pourra se voir refuser l\'accès ou être invitée à quitter les lieux, sans remboursement.</p>' +

    '<h3>8. Revente des billets</h3>' +
    '<p>Les billets sont strictement personnels à l\'acheteur ou à la personne qu\'il désigne. Conformément à l\'article 313-6-2 du Code pénal, la revente de billets de manière habituelle sans l\'autorisation de l\'organisateur est interdite. Un billet acquis en dehors de la billetterie officielle peut être refusé à l\'entrée.</p>' +

    '<h3>9. Photos et vidéos</h3>' +
    '<p>Le festival fait l\'objet de prises de vues (photos, vidéos) destinées à sa communication. En accédant au site, le public est informé qu\'il est susceptible d\'apparaître sur ces images, notamment dans des plans d\'ensemble. Toute personne qui ne souhaite pas apparaître sur une image où elle est identifiable peut le signaler à l\'équipe sur place ou à <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a>.</p>' +

    '<h3>10. Responsabilité</h3>' +
    '<p>L\'organisateur se réserve le droit de modifier la programmation ou les horaires en cas de nécessité, sans que cela ouvre droit à remboursement, dès lors que l\'événement se tient. MG Entertainment ne saurait être tenue responsable des dommages liés à un cas de force majeure ou au non-respect du règlement intérieur du festival par un visiteur.</p>' +

    '<h3>11. Droit applicable</h3>' +
    '<p>Les présentes conditions sont soumises au droit français. Pour toute question relative à votre commande : <a href="mailto:contact@flore-festival.fr">contact@flore-festival.fr</a>.</p>' +

    '<p class="lgl-updated">Dernière mise à jour : 17 novembre 2026.</p>';

  /* ---------- Bandeau cookies (traduit, le reste des mentions/confidentialité
     reste en français : contenu juridique d'une entité française, cf. README) ---------- */
  var COOKIE_I18N = {
    fr: { title: 'On reste léger', text: 'Ces cookies nous aident à voir ce qui vous plaît sur le site et à faire connaître FLORE sur les réseaux, sans pub intrusive. Vous pouvez changer d\'avis à tout moment.', learn: 'En savoir plus', accept: 'Tout accepter', decline: 'Refuser', more: 'Personnaliser', aria: 'Information cookies',
      analyticsTitle: 'Mesure d\'audience', analyticsDesc: 'Google Analytics, pour comprendre anonymement comment le site est visité.',
      marketingTitle: 'Publicité &amp; réseaux sociaux', marketingDesc: 'Pixel Meta, pour mesurer l\'efficacité de nos publications Facebook/Instagram.',
      save: 'Enregistrer mes préférences' },
    en: { title: 'Keeping it light', text: 'These cookies help us see what you enjoy on the site and spread the word about FLORE on social media, without intrusive ads. You can change your mind at any time.', learn: 'Learn more', accept: 'Accept all', decline: 'Decline', more: 'Customize', aria: 'Cookie information',
      analyticsTitle: 'Audience measurement', analyticsDesc: 'Google Analytics, to anonymously understand how the site is visited.',
      marketingTitle: 'Advertising &amp; social media', marketingDesc: 'Meta Pixel, to measure the effectiveness of our Facebook/Instagram posts.',
      save: 'Save my preferences' },
    it: { title: 'Restiamo leggeri', text: 'Questi cookie ci aiutano a capire cosa ti piace sul sito e a far conoscere FLORE sui social, senza pubblicità invadente. Puoi cambiare idea in qualsiasi momento.', learn: 'Scopri di più', accept: 'Accetta tutto', decline: 'Rifiuta', more: 'Personalizza', aria: 'Informazioni sui cookie',
      analyticsTitle: 'Misurazione del pubblico', analyticsDesc: 'Google Analytics, per capire in modo anonimo come viene visitato il sito.',
      marketingTitle: 'Pubblicità e social media', marketingDesc: 'Pixel Meta, per misurare l\'efficacia dei nostri post Facebook/Instagram.',
      save: 'Salva le mie preferenze' },
    de: { title: 'Wir bleiben leicht', text: 'Diese Cookies helfen uns zu sehen, was Ihnen auf der Website gefällt, und FLORE in den sozialen Medien bekannt zu machen, ohne aufdringliche Werbung. Sie können Ihre Wahl jederzeit ändern.', learn: 'Mehr erfahren', accept: 'Alle akzeptieren', decline: 'Ablehnen', more: 'Anpassen', aria: 'Cookie-Informationen',
      analyticsTitle: 'Reichweitenmessung', analyticsDesc: 'Google Analytics, um anonym zu verstehen, wie die Website besucht wird.',
      marketingTitle: 'Werbung &amp; soziale Medien', marketingDesc: 'Meta-Pixel, um die Wirksamkeit unserer Facebook-/Instagram-Beiträge zu messen.',
      save: 'Meine Einstellungen speichern' },
    es: { title: 'Mantenemos la ligereza', text: 'Estas cookies nos ayudan a ver qué te gusta del sitio y a dar a conocer FLORE en redes sociales, sin publicidad invasiva. Puedes cambiar de opinión en cualquier momento.', learn: 'Más información', accept: 'Aceptar todo', decline: 'Rechazar', more: 'Personalizar', aria: 'Información sobre cookies',
      analyticsTitle: 'Medición de audiencia', analyticsDesc: 'Google Analytics, para entender de forma anónima cómo se visita el sitio.',
      marketingTitle: 'Publicidad y redes sociales', marketingDesc: 'Píxel de Meta, para medir la eficacia de nuestras publicaciones en Facebook/Instagram.',
      save: 'Guardar mis preferencias' }
  };
  var cookieLang = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
  var ct = COOKIE_I18N[cookieLang] || COOKIE_I18N.fr;
  /* Phrase courte du bandeau sur téléphone (19/12/2026) */
  var COOKIE_COURT = {
    fr: 'Cookies de mesure : visites et pubs.',
    en: 'Measurement cookies: visits and ads.',
    it: 'Cookie di misura: visite e pubblicità.',
    de: 'Mess-Cookies: Besuche und Werbung.',
    es: 'Cookies de medición: visitas y anuncios.'
  };
  var ctCourt = COOKIE_COURT[cookieLang] || COOKIE_COURT.fr;
  function toggleRow(id, title, desc) {
    return '<label class="ck-toggle" for="' + id + '">' +
      '<span class="ck-toggle-text"><strong>' + title + '</strong><small>' + desc + '</small></span>' +
      '<span class="ck-switch"><input type="checkbox" id="' + id + '"><span class="ck-track"></span><span class="ck-thumb"></span></span>' +
    '</label>';
  }

  var COOKIE =
    '<div class="ck-top">' +
      '<span class="ck-emoji" aria-hidden="true">🍪</span>' +
      '<h4>' + ct.title + '</h4>' +
    '</div>' +
    '<p><span class="ck-long">' + ct.text + '</span><span class="ck-court">' + ctCourt + '</span> <button type="button" class="ck-learn" data-legal="confidentialite">' + ct.learn + '</button></p>' +
    '<div class="ck-row">' +
      '<button type="button" class="ck-ok" data-choice="granted">' + ct.accept + '</button>' +
      '<button type="button" class="ck-decline" data-choice="denied">' + ct.decline + '</button>' +
      '<button type="button" class="ck-more" id="ck-more-btn">' + ct.more + '</button>' +
    '</div>' +
    '<div class="ck-custom" id="ck-custom" hidden>' +
      toggleRow('ck-analytics', ct.analyticsTitle, ct.analyticsDesc) +
      toggleRow('ck-marketing', ct.marketingTitle, ct.marketingDesc) +
      '<button type="button" class="ck-save" id="ck-save-btn">' + ct.save + '</button>' +
    '</div>';

  /* Clé v3 : consentement désormais détaillé par finalité (analytics / marketing),
     plutôt qu'un seul choix "granted/denied" qui liait Google Analytics et le
     Pixel Meta ensemble. L'ancienne clé v2 est migrée automatiquement ci-dessous
     (un "granted" v2 devient {analytics:true, marketing:true}, pas reperdu). */
  var STORE_KEY = 'flore_cookie_consent_v3';
  var LEGACY_STORE_KEY = 'flore_cookie_consent_v2';
  var CONSENT_MAX_AGE = 1000 * 60 * 60 * 24 * 182; // 6 mois
  var GA_ID = 'G-PGW3GQF49M';
  var META_PIXEL_ID = '1061377453086854';
  var lastFocus = null;
  /* Copie locale du site (tests, vérifications) : ni Google Analytics ni Pixel Meta,
     pour ne pas fausser les statistiques et l'apprentissage des publicités. */
  var LOCAL = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';

  /* Charge Google Analytics uniquement après un consentement explicite,
     jamais au chargement de la page tant que l'utilisateur n'a pas cliqué "Accepter". */
  function loadGA() {
    if (LOCAL || window.__floreGaLoaded) return;
    window.__floreGaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }

  /* Charge le Pixel Meta (Facebook/Instagram) uniquement après consentement,
     même logique que loadGA(). Sert à mesurer les campagnes publicitaires Meta. */
  function loadMetaPixel() {
    if (LOCAL || window.__floreMetaLoaded) return;
    window.__floreMetaLoaded = true;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  /* Renvoie {analytics:bool, marketing:bool} si un choix existe déjà, sinon null.
     Migre silencieusement l'ancienne clé v2 (un seul choix granted/denied) vers
     le nouveau format détaillé, pour ne pas reperdre le consentement déjà donné. */
  function getConsent() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      // Choix conservé 6 mois puis redemandé (recommandation CNIL). Un choix sans date
      // (ancien format) est redemandé une fois.
      if (!c || !c.ts || Date.now() - c.ts > CONSENT_MAX_AGE) return null;
      return c;
    } catch (err) { return null; }
  }

  /* Un refus efface aussi les cookies déjà posés lors d'un accord précédent (Google Analytics, Meta). */
  function effacerTraceurs(analytics, marketing) {
    var domaines = ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var nom = c.split('=')[0].trim();
      if ((!analytics && /^_(ga|gid|gat)/.test(nom)) || (!marketing && /^_fb[pc]$/.test(nom))) {
        domaines.forEach(function (d) { document.cookie = nom + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
      }
    });
  }

  /* La billetterie Weezevent embarque des traceurs : les pages ne la préparent à l'avance
     (survol, début d'appui) qu'avec un accord complet. Sinon elle attend l'ouverture. */
  window.floreAccord = function () { var c = getConsent(); return !!(c && c.analytics && c.marketing); };

  function setConsent(value) {
    value.ts = Date.now();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(value)); localStorage.removeItem(LEGACY_STORE_KEY); } catch (err) {}
  }

  /* Les textes légaux n'existent qu'en français : sur les pages en langue, on le dit et la croix parle la langue de la page */
  var FERMER = { fr: 'Fermer', en: 'Close', it: 'Chiudi', de: 'Schließen', es: 'Cerrar' }[cookieLang] || 'Fermer';
  var EN_FRANCAIS = { en: 'This text is only available in French.', it: 'Questo testo è disponibile solo in francese.', de: 'Dieser Text ist nur auf Französisch verfügbar.', es: 'Este texto solo está disponible en francés.' }[cookieLang];

  function buildModal(id, labelId, html) {
    var ov = document.createElement('div');
    ov.className = 'lgl-overlay';
    ov.id = id;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', labelId);
    ov.hidden = true;
    ov.innerHTML =
      '<div class="lgl-card">' +
        '<button type="button" class="lgl-close" aria-label="' + FERMER + '">&times;</button>' +
        '<div class="lgl-body" lang="fr" tabindex="0">' + (EN_FRANCAIS ? '<p class="lgl-langue" lang="' + cookieLang + '">' + EN_FRANCAIS + '</p>' : '') + html + '</div>' +
      '</div>';
    document.body.appendChild(ov);
    return ov;
  }

  function openModal(ov) {
    if (!ov) return;
    window.clearTimeout(ov._ferme);
    lastFocus = document.activeElement;
    ov.hidden = false;
    document.body.classList.add('lgl-locked');
    void ov.offsetWidth; /* la fenêtre doit être visible pour recevoir le clavier */
    ov.classList.add('open');
    ov.querySelector('.lgl-body').scrollTop = 0;
    var btn = ov.querySelector('.lgl-close');
    if (btn) btn.focus({ preventScroll: true });
  }

  function closeModal(ov) {
    if (!ov) return;
    ov.classList.remove('open');
    document.body.classList.remove('lgl-locked');
    ov._ferme = window.setTimeout(function () { ov.hidden = true; }, 340);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function init() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var modals = {
      mentions: buildModal('lgl-ov-mentions', 'lgl-mentions-title', MENTIONS),
      confidentialite: buildModal('lgl-ov-confidentialite', 'lgl-confid-title', CONFID),
      cgv: buildModal('lgl-ov-cgv', 'lgl-cgv-title', CGV)
    };

    /* Ouverture, fermeture (bouton, fond, touche Échap) */
    document.addEventListener('click', function (e) {
      var manage = e.target.closest('.lgl-manage-cookies');
      if (manage) {
        try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(LEGACY_STORE_KEY); } catch (err) {}
        window.location.reload();
        return;
      }
      var trigger = e.target.closest('[data-legal]');
      if (trigger) {
        e.preventDefault();
        openModal(modals[trigger.getAttribute('data-legal')]);
        return;
      }
      var closer = e.target.closest('.lgl-close');
      if (closer) {
        closeModal(closer.closest('.lgl-overlay'));
        return;
      }
      if (e.target.classList.contains('lgl-overlay')) {
        closeModal(e.target);
      }
    });

    document.addEventListener('keydown', function (e) {
      var open = document.querySelector('.lgl-overlay.open');
      if (!open) return;
      if (e.key === 'Escape') { closeModal(open); return; }
      if (e.key !== 'Tab') return;
      /* la touche Tab tourne dans la fenêtre au lieu de filer dans la page cachée derrière */
      var l = open.querySelectorAll('button, a[href], [tabindex="0"]'), un = l[0], fin = l[l.length - 1], ici = document.activeElement;
      if (!open.contains(ici) || (!e.shiftKey && ici === fin)) { e.preventDefault(); un.focus(); }
      else if (e.shiftKey && ici === un) { e.preventDefault(); fin.focus(); }
    });

    /* Bandeau cookies : choix mémorisé par finalité. Un consentement déjà donné
       charge immédiatement les scripts correspondants, sans réafficher le bandeau. */
    var consent = getConsent();
    if (consent) {
      if (consent.analytics) loadGA();
      if (consent.marketing) loadMetaPixel();
      return;
    }

    /* Page affichée dans un cadre (le dossier de présentation dans l'espace exposant) :
       pas de bandeau, et rien n'est chargé tant qu'aucun choix n'a été fait. */
    var dansUnCadre = false;
    try { dansUnCadre = window.self !== window.top; } catch (err) { dansUnCadre = true; }
    if (dansUnCadre) return;

    var banner = document.createElement('aside');
    banner.className = 'lgl-cookie';
    banner.setAttribute('aria-label', ct.aria);
    banner.innerHTML = COOKIE;
    document.body.appendChild(banner);
    window.setTimeout(function () { banner.classList.add('show'); }, 700);

    function dismiss() {
      banner.classList.remove('show');
      window.setTimeout(function () { banner.remove(); }, 550);
    }

    function respond(analytics, marketing) {
      setConsent({ analytics: analytics, marketing: marketing });
      effacerTraceurs(analytics, marketing);
      if (analytics) loadGA();
      if (marketing) loadMetaPixel();
      dismiss();
    }

    banner.querySelector('.ck-ok').addEventListener('click', function () { respond(true, true); });
    banner.querySelector('.ck-decline').addEventListener('click', function () { respond(false, false); });

    /* "Personnaliser" déplie deux interrupteurs dans le bandeau même (plutôt que
       de renvoyer vers le pavé juridique complet, qui ne permettait de rien
       choisir) : décocher par défaut, chacun réglable indépendamment. */
    var customPanel = banner.querySelector('#ck-custom');
    banner.querySelector('#ck-more-btn').addEventListener('click', function () {
      var willShow = customPanel.hidden;
      customPanel.hidden = !willShow;
      this.setAttribute('aria-expanded', willShow ? 'true' : 'false');
    });
    banner.querySelector('#ck-save-btn').addEventListener('click', function () {
      var analytics = banner.querySelector('#ck-analytics').checked;
      var marketing = banner.querySelector('#ck-marketing').checked;
      respond(analytics, marketing);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
