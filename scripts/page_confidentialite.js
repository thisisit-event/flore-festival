// Met à jour /confidentialite/index.html à partir du texte CONFID de legal.js (source unique).
// Relancer après toute modification de la politique dans legal.js : node scripts/page_confidentialite.js
// La mise en page (en-tête, sommaire, pied de page) reste celle de la page : seuls le titre, l'introduction, le sommaire et les points sont réécrits.
const fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(racine, 'legal.js'), 'utf8');
const m = js.match(/var CONFID =([\s\S]*?);\n\s*\/\* -{5,} Conditions/);
if (!m) throw new Error('CONFID introuvable dans legal.js');
const corps = Function('return (' + m[1] + ')')()
  .replace(/<p><button type="button" class="lgl-manage-cookies">[\s\S]*?<\/button><\/p>/, '')
  .replace('<div class="lgl-kicker">Vie privée</div>', '');
// Espaces insécables avant « : ; ? ! », dans les guillemets et entre un nombre et son mot, mots à trait d'union jamais coupés en fin de ligne, hors des balises
const typo = s => s.split(/(<[^>]+>)/).map((b, i) => i % 2 ? b : b.replace(/ (?=[?!:;»](?:\s|$))/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:ans|€|%)(?![a-zé]))/g, '$1\u00a0').replace(/(?:UE-)?États-Unis|e-mails?|sous-traitants?|vous-même/g, '<span class="tenu">$&</span>')).join('');
const d = corps.match(/^\s*<h2 id="lgl-confid-title">([\s\S]*?)<\/h2>([\s\S]*?)(<h3>[\s\S]*)(<p class="lgl-updated">[\s\S]*?<\/p>)\s*$/);
if (!d) throw new Error('Texte de legal.js : titre, points ou date introuvables');
const points = [...d[3].matchAll(/<h3>(\d+)\. ([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3>|$)/g)];
if (points.map(p => `<h3>${p[1]}. ${p[2]}</h3>${p[3]}`).join('') !== d[3]) throw new Error('Un morceau du texte serait perdu');
const fichier = path.join(racine, 'confidentialite', 'index.html');
let page = fs.readFileSync(fichier, 'utf8');
function pose(motif, neuf) { if (!motif.test(page)) throw new Error('Mise en page non reconnue : ' + motif); page = page.replace(motif, (_, a, b) => a + typo(neuf) + b); }
pose(/(<h1>)[\s\S]*?(<\/h1>)/, d[1]);
pose(/(<\/h1>\s*)<p class="chapo">[\s\S]*?(<\/div>)/, d[2].replace(/<p>/g, '<p class="chapo">'));
pose(/(<nav aria-label="Sommaire"><ol>)[\s\S]*?(<\/ol><\/nav>)/, points.map(p => `<li><a href="#point-${p[1]}">${p[2]}</a></li>`).join(''));
pose(/(<div class="cf-texte">)[\s\S]*?(\n      <\/div>\n    <\/div>\n  <\/section>)/, points.map(p => `\n        <h2 id="point-${p[1]}">${p[1]}. ${p[2]}</h2>${p[3]}`).join('') + '\n        ' + d[4]);
pose(/(<!DOCTYPE html>\n)<!-- [\s\S]*? -->(\n)/, '<!-- Texte écrit par scripts/page_confidentialite.js depuis legal.js : le modifier dans legal.js, pas ici -->');
fs.writeFileSync(fichier, page);
console.log('Mis à jour : confidentialite/index.html, ' + points.length + ' points');
