// Shop / Händler: Oberfläche und Texte (de, en, fr). Preise kommen vom Server (Blatt "Shop"), der Server rechnet und prüft jede Buchung.
(function () {
  const T = {
    de: {tabShop: 'Shop', shT: 'Händler', shHinw: 'Verkaufe Ressourcen für Münzen und kaufe dafür andere.', muenzen: 'Münzen', sh_w: 'Würfel', sh_s: 'Schutzkarte', sh_x: 'Doppel-Chance', sh_d: 'Glücksrad-Dreh', sh_r: 'Rabattmarke', shHab: 'Bestand {0}', shVk: 'Verkaufen', shKf: 'Kaufen', shZu: 'Der Shop ist derzeit geschlossen. Bitte gedulde dich noch etwas.', E_SHOPZU: 'Der Shop ist derzeit geschlossen. Bitte gedulde dich noch etwas.', shMenge: 'Anzahl', shErh: 'Du bekommst {0} Münzen', shKost: 'Kostet {0} Münzen', shRab: 'Rabattmarken einsetzen (-{0} % je Artikel)', shMit: '{0} von {1} mit Rabattmarke', shArtV: 'Verkauf', shArt: 'Ressource', shBest: 'Bestand', shCoins: 'Du hast {0} Münzen', shUng: 'Bitte eine Anzahl von 1 bis {0} eingeben', shArtK: 'Kauf', shOk: 'Bestätigen', shFertig: 'Erledigt. Du hast jetzt {0} Münzen.', E_SHOPGELD: 'Nicht genug Münzen', E_SHOPBESTAND: 'So viele hast du nicht', E_SHOPPREIS: 'Die Preise haben sich geändert. Bitte noch einmal prüfen.', RCARD: 'Rabattmarke erhalten!', COIN: '+{0} Münzen!', lRM: 'Rabattmarke', lM: 'Münzfeld', radM: '{0} Münzen', radR: '{0} Rabattmarke', aKartM: 'Münzen', aKartR: 'Rabattmarken', shAdm: 'Münzen {0}, Marken {1}'},
    en: {tabShop: 'Shop', shT: 'Trader', shHinw: 'Sell resources for coins and use them to buy others.', muenzen: 'coins', sh_w: 'Die', sh_s: 'Protection card', sh_x: 'Double chance', sh_d: 'Wheel spin', sh_r: 'Discount token', shHab: 'You have {0}', shVk: 'Sell', shKf: 'Buy', shZu: 'The shop is currently closed. Please be patient a little longer.', E_SHOPZU: 'The shop is currently closed. Please be patient a little longer.', shMenge: 'Quantity', shErh: 'You receive {0} coins', shKost: 'Costs {0} coins', shRab: 'Use discount tokens (-{0}% per item)', shMit: '{0} of {1} with a discount token', shArtV: 'Sale', shArt: 'Resource', shBest: 'Stock', shCoins: 'You have {0} coins', shUng: 'Please enter a quantity from 1 to {0}', shArtK: 'Purchase', shOk: 'Confirm', shFertig: 'Done. You now have {0} coins.', E_SHOPGELD: 'Not enough coins', E_SHOPBESTAND: 'You do not have that many', E_SHOPPREIS: 'Prices have changed. Please check again.', RCARD: 'Discount token received!', COIN: '+{0} coins!', lRM: 'Discount token', lM: 'Coin field', radM: '{0} coins', radR: '{0} discount token', aKartM: 'Coins', aKartR: 'Discount tokens', shAdm: 'coins {0}, tokens {1}'},
    fr: {tabShop: 'Boutique', shT: 'Marchand', shHinw: 'Vends des ressources contre des pièces pour en acheter d’autres.', muenzen: 'pièces', sh_w: 'Dé', sh_s: 'Carte de protection', sh_x: 'Double chance', sh_d: 'Tour de roue', sh_r: 'Bon de réduction', shHab: 'Tu en as {0}', shVk: 'Vendre', shKf: 'Acheter', shZu: 'La boutique est fermée pour le moment. Patiente encore un peu.', E_SHOPZU: 'La boutique est fermée pour le moment. Patiente encore un peu.', shMenge: 'Quantité', shErh: 'Tu reçois {0} pièces', shKost: 'Coûte {0} pièces', shRab: 'Utiliser des bons (-{0} % par article)', shMit: '{0} sur {1} avec un bon', shArtV: 'Vente', shArt: 'Ressource', shBest: 'Stock', shCoins: 'Tu as {0} pièces', shUng: 'Saisis une quantité de 1 à {0}', shArtK: 'Achat', shOk: 'Confirmer', shFertig: 'Terminé. Tu as maintenant {0} pièces.', E_SHOPGELD: 'Pas assez de pièces', E_SHOPBESTAND: 'Tu n’en as pas autant', E_SHOPPREIS: 'Les prix ont changé. Vérifie à nouveau.', RCARD: 'Bon de réduction reçu !', COIN: '+{0} pièces !', lRM: 'Bon de réduction', lM: 'Case pièces', radM: '{0} pièces', radR: '{0} bon de réduction', aKartM: 'Pièces', aKartR: 'Bons de réduction', shAdm: 'pièces {0}, bons {1}'}
  };
  const H = {
    de: ['Shop und Münzen', '[[M]] Münzen gibt es auf dem Münzfeld, am Glücksrad, für gute Minispiele und richtige Quizantworten sowie für abgeschlossene Spielrunden und Tagessiege.\nIm Shop verkaufst du Würfel, Karten, Drehs und Rabattmarken und kaufst andere. Kaufen kostet etwas mehr, als du beim Verkaufen bekommst. Artikel mit Verkaufswert 0 werden nicht angeboten.\n[[RM]] Eine Rabattmarke (Feld, Glücksrad oder vom Admin) senkt beim Kauf den Preis von genau einem Artikel, jedoch nie unter den Verkaufswert.'],
    en: ['Shop and coins', '[[M]] You get coins on the coin field, on the wheel, for good mini games and correct quiz answers, and for completed laps and daily wins.\nIn the shop you sell dice, cards, spins and discount tokens and buy others. Buying costs a bit more than selling pays. Items with a sales value of 0 are unavailable.\n[[RM]] A discount token (field, wheel or admin) lowers the price of exactly one item you buy, but never below the sales value.'],
    fr: ['Boutique et pièces', '[[M]] Tu gagnes des pièces sur la case pièces, à la roue, avec de bons mini-jeux, de bonnes réponses au quiz, ainsi qu’en terminant un tour ou en remportant la journée.\nDans la boutique, tu vends des dés, des cartes, des tours et des bons pour en acheter d’autres. L’achat coûte un peu plus que ce que rapporte la vente. Les articles dont la valeur de vente est 0 sont indisponibles.\n[[RM]] Un bon de réduction (case, roue ou admin) baisse le prix d’un seul article acheté, jamais sous la valeur de vente.']
  };
  Object.keys(T).forEach(l => { Object.assign(TX[l], T[l]); HILFE[l].splice(HILFE[l].length - 1, 0, H[l]); });
})();
const SHOP_ITEMS = {w: ['ZW', s => s.wuerfel], s: ['S', s => s.schutz], x: ['D', s => s.doppel], d: ['R', s => s.drehs], r: ['RM', s => s.rabatt]};
function shopZeige() {
  const box = $('#shop');
  if (!S) return box.replaceChildren();
  if (!S.shop) return box.replaceChildren(el('h2', t('shT')), el('p', t('shZu'), 'shzu'));
  const zu = !!S.eventVorbei || nochNicht(), kopf = el('h2', t('shT')), geld = el('p', '', 'shgeld M' + (Date.now() < MZ_DREH ? ' coinspin' : '')), zahlB = el('b', '', 'zn'), m = el('p', box.dataset.m || '', 'meld');
  geld.innerHTML = SYM.M; geld.append(zahlB, el('b', t('muenzen'))); zahl('shgeld', S.muenzen, zahlB); m.id = 'shm'; m.setAttribute('role', 'status');
  const th = el('div', '', 'shz shth'); th.append(el('span', ''), el('span', t('shArt')), el('span', t('shBest'), 'shb'), el('span', ''));
  const items = Object.entries(SHOP_ITEMS).filter(([id]) => id === 'r' || S.shop.v[id] > 0);   // Rabattmarke bleibt auch ohne Verkaufswert sichtbar (nur Bestand)
  box.replaceChildren(kopf, el('p', t('shHinw'), 'klein'), geld, m, th, ...items.map(([id, [sym, hab]]) => {
    const z = el('div', '', 'shz ' + sym), i = el('span', '', 'shi'), n = el('span', '', 'shn'), k = el('div', '', 'shk'), have = hab(S) || 0, ohne = !(S.shop.v[id] > 0);   // ohne = nicht handelbar: Preis "-", Knöpfe gesperrt
    i.innerHTML = SYM[sym]; n.append(el('b', t('sh_' + id)));
    [['verkauf', 'shVk', S.shop.v[id], have < 1], ['kauf', 'shKf', S.shop.k[id], S.muenzen < S.shop.v[id]]].forEach(([art, key, preis, aus]) => {
      const x = el('button', t(key), art === 'kauf' ? '' : 'vk'), pr = el('small', ''); pr.innerHTML = SYM.M; pr.append(ohne ? '-' : String(preis)); x.append(pr); x.disabled = zu || ohne || aus; x.onclick = () => shopDialog(art, id); k.append(x);
    });
    z.append(i, n, el('b', String(have), 'shb'), k); return z;
  }));
}
function shopDialog(art, id) {
  const kauf = art === 'kauf', P = S.shop, have = SHOP_ITEMS[id][1](S) || 0;
  const o = el('div', '', 'overlay'), k = el('div', '', 'karte bdlg shdlg'), inp = el('input'), sum = el('p', '', 'btext'), lab = el('label', '', 'shrab'), cb = el('input'), m = el('p', '', 'meld'), z = el('div', '', 'bzeile');
  const ab = el('button', t('abbrechen'), 'zweit'), ok = el('button', t('shOk'));
  inp.type = 'number'; inp.min = 1; inp.max = kauf ? P.max : Math.min(P.max, have); inp.value = 1; inp.inputMode = 'numeric';
  cb.type = 'checkbox'; const rs = el('span', '', 'shi RM'), mit = el('p', '', 'klein'); rs.innerHTML = SYM.RM; lab.append(cb, rs, t('shRab', P.rp)); m.id = 'shd';
  const sym = SHOP_ITEMS[id][0], ware = el('h3', '', 'shware'), ic2 = el('span', '', 'shi ' + sym); ic2.innerHTML = SYM[sym]; ware.append(ic2, t('sh_' + id));
  const menge = () => { const v = +inp.value; return Number.isInteger(v) && v >= 1 && v <= +inp.max ? v : 0; };   // 0 = ungültig: nichts wird korrigiert, der Knopf bleibt gesperrt
  const marken = () => cb.checked ? Math.min(menge(), S.rabatt) : 0;
  const preis = () => { const n = menge(); if (!kauf) return n * P.v[id]; return n * P.k[id] - marken() * (P.k[id] - Math.max(P.v[id], Math.ceil(P.k[id] * (100 - P.rp) / 100))); };   // gleiche Rechnung wie in Code_gs.js
  const neu = () => { const n = menge(); sum.textContent = n ? t(kauf ? 'shKost' : 'shErh', preis()) : t('shUng', inp.max); ok.disabled = !n || (kauf && preis() > S.muenzen); mit.textContent = n && cb.checked ? t('shMit', marken(), n) : ''; };
  inp.oninput = cb.onchange = neu; ab.onclick = () => o.remove();
  ok.onclick = () => {
    if (ok.disabled) return;
    ok.disabled = true; ok.classList.add('laden');
    return los(async () => {
      const j = await api({aktion: 'shop', name: S.name, token: S.token, art: art, item: id, menge: menge(), rabatt: cb.checked ? 1 : 0, preis: preis()});
      o.remove(); S = j.spieler; R = j.rang; $('#shop').dataset.m = t('shFertig', S.muenzen); zeige(); delete $('#shop').dataset.m; snd('belohnung');
    }, '#shd').finally(() => { if (ok.isConnected) { ok.classList.remove('laden'); neu(); } });
  };
  z.append(ab, ok); const info = el('p', '', 'shinfo' + (kauf ? ' M' : ''));   // Kauf: Münzstand, Verkauf: Bestand der Ware
  if (kauf) { info.innerHTML = SYM.M; info.append(t('shCoins', S.muenzen)); } else info.textContent = t('shHab', have);
  k.append(el('h2', t(kauf ? 'shArtK' : 'shArtV')), ware, info, el('p', t('shMenge'), 'klein'), inp);
  if (kauf && id !== 'r' && S.rabatt > 0) k.append(lab, mit);
  k.append(sum, m, z); o.append(k); document.body.append(o); neu();
}
