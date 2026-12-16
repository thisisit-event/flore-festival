// Génère /confidentialite/index.html à partir du texte CONFID de legal.js (source unique).
// Relancer après toute modification de la politique dans legal.js : node scripts/page_confidentialite.js
const fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(racine, 'legal.js'), 'utf8');
const m = js.match(/var CONFID =([\s\S]*?);\n\s*\/\* -{5,} Conditions/);
if (!m) throw new Error('CONFID introuvable dans legal.js');
let corps = Function('return (' + m[1] + ')')();
corps = corps.replace(/<p><button type="button" class="lgl-manage-cookies">[\s\S]*?<\/button><\/p>/, '')
             .replace('<div class="lgl-kicker">Vie privée</div>', '')
             .replace(/<h2 id="lgl-confid-title">/, '<h1>').replace('</h2>', '</h1>');
const html = `<!DOCTYPE html>
<!-- COPIE GÉNÉRÉE par scripts/page_confidentialite.js depuis legal.js : ne pas modifier ici -->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Confidentialité et cookies · FLORE Festival</title>
<meta name="description" content="Politique de confidentialité et cookies de FLORE Festival, organisé par MG Entertainment.">
<link rel="canonical" href="https://flore-festival.fr/confidentialite/">
<link rel="icon" href="/favicon.ico" sizes="any">
<style>
body{margin:0;background:#FBF8F1;color:#15395B;font:17px/1.6 Telegraf,system-ui,-apple-system,sans-serif}
main{max-width:760px;margin:0 auto;padding:48px 22px 80px}
a{color:#15395B}
h1{font-size:2rem;line-height:1.15;margin:24px 0 18px}
h2,h3{font-size:1.15rem;margin:32px 0 8px}
li{margin:0 0 10px}
.retour{display:inline-block;font-weight:700;text-decoration:none}
.lgl-updated{margin-top:36px;font-size:.92rem;opacity:.8}
</style>
</head>
<body>
<main>
<a class="retour" href="/">FLORE Festival</a>
${corps}
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(racine, 'confidentialite', 'index.html'), html);
console.log('Généré : confidentialite/index.html');
