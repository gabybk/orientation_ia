// Catalogue local : aucun appel réseau n'est nécessaire pour la démonstration.
let listeOutilsCache = (window.OUTILS_IA_LOCAL || []).map(ia => ({...ia}));

// Sécurisation des données issues de Supabase avant insertion dans un template HTML.
function escapeHTML(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, char => entities[char]);
}
function safeExternalUrl(value) {
  try {
    const url = new URL(String(value || ''), window.location.origin);
    // N'accepter que les liens HTTPS sans identifiants intégrés.
    if (url.protocol !== 'https:' || url.username || url.password) return '#';
    return escapeHTML(url.href);
  } catch (_) {
    return '#';
  }
}

function noteSecurisee(value, valeurParDefaut = 7) {
  const nombre = Number(value);
  if (!Number.isFinite(nombre)) return valeurParDefaut;
  return Math.min(10, Math.max(0, nombre));
}


document.addEventListener('DOMContentLoaded', () => {
  // 1. Tester la connexion et charger la vitrine d'accueil
  initialiserApplication();

  // 2. Écouteur pour le formulaire d'orientation
  const btnRecommander = document.getElementById('btn-recommander');
  if (btnRecommander) {
    btnRecommander.addEventListener('click', calculerRecommandations);
  }
  const formulaire = document.getElementById('form-orientation');
  if (formulaire) {
    formulaire.addEventListener('submit', event => {
      event.preventDefault();
      calculerRecommandations();
    });
  }
});

async function initialiserApplication() {
  listeOutilsCache = (window.OUTILS_IA_LOCAL || []).map(ia => ({...ia}));
  chargerVitrineCategories(listeOutilsCache);
  const indicateur = document.getElementById('mode-demo');
  if (indicateur) indicateur.textContent = 'Mode démonstration hors ligne : catalogue local chargé';
}

// --- FONCTION : CHARGER LA VITRINE SUR L'ACCUEIL ---
// --- FONCTION : CHARGER LA VITRINE SUR L'ACCUEIL ---
function chargerVitrineCategories(outils) {
  const conteneurVitrine = document.getElementById('vitrine-categories');
  if (!conteneurVitrine) return;

  conteneurVitrine.innerHTML = "";

  // MODIFICATION : Remplacement de "perplexity" (Serveur) par "deepseek r1" ou "qwen" (Local)
  // Cela permet d'avoir plus d'outils locaux visibles dès la page d'accueil !
  const iaSelectionneesPourAccueil = ["chatgpt", "claude", "notebook lm", "stable diffusion", "deepseek r1", "cursor"];
  
  let outilsSelectionnes = outils.filter(ia => {
    let nomIA = String(ia.nom || ia.IA || "").toLowerCase().trim();
    return iaSelectionneesPourAccueil.some(target => nomIA.includes(target));
  });

  // Si jamais les noms exacts ne sont pas trouvés, on prend les 6 premiers par sécurité
  if (outilsSelectionnes.length === 0) {
    outilsSelectionnes = outils.slice(0, 6);
  }

  outilsSelectionnes.forEach(ia => {
    let nomIA = escapeHTML(ia.nom || ia.IA || 'Outil IA');
    let utiliteIA = escapeHTML(ia.utilite || ia.Utilité || 'Non spécifiée');
    let coutIA = escapeHTML(ia.cout_installation || ia.coût_installation || 'Non spécifié');
    let lienIA = safeExternalUrl(ia.lien_officiel || ia.Sources || '#');
    let benchmark = escapeHTML(ia.performance_benchmark || ia["Performance Benchmark (MMLU Pro / GPQA)"] || 'Standard');
    let contexte = escapeHTML(ia.taille_fenetre_contexte || ia["Taille de la Fenêtre de Contexte"] || 'Standard');
    let langueIA = escapeHTML(ia.langue || ia.Langues || ia["Langues Supportées"] || 'Multilingue');
    
    let valeurInstallation = ia.type_installation || ia["type d'installation (local ou serveur)"] || "";
    let typeInstal = String(valeurInstallation).toLowerCase();
    let badgeClass = typeInstal.includes('local') ? 'badge-local' : 'badge-cloud';
    let badgeText = typeInstal.includes('local') ? '💻 Local' : '☁️ Cloud';

    // Le bouton s'adapte dynamiquement selon le type de déploiement de l'IA
    let texteActionBouton = typeInstal.includes('serveur') || typeInstal.includes('saas') || typeInstal.includes('cloud') 
      ? 'Tester l\'outil en ligne 🌐' 
      : 'Télécharger / Installer l\'outil 💾';

    let cardHTML = `
      <div class="card-ia" style="border-top: 4px solid var(--primary);">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
             <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--secondary); font-weight: bold;">Aperçu Catalogue</span>
             <span class="badge ${badgeClass}" style="margin-bottom:0;">${badgeText}</span>
          </div>
          <h3>${nomIA}</h3>
          <p style="margin-top: 8px;"><strong>Usage :</strong> ${utiliteIA}</p>
          <p><strong>Langues :</strong> ${langueIA}</p>
          <p><strong>Mémoire immédiate :</strong> ${contexte}</p>
          <p><strong>Raisonnement :</strong> ${benchmark}</p>
          <p><strong>Tarif :</strong> ${coutIA}</p>
        </div>
        <a href="${lienIA}" target="_blank" rel="noopener noreferrer nofollow" class="btn-card" style="margin-top:15px; display:inline-block; text-align:center;">${texteActionBouton}</a>
      </div>
    `;
    conteneurVitrine.innerHTML += cardHTML;
  });
}

// --- FONCTION : CALCUL DU QUESTIONNAIRE MULTICRITÈRE ---
async function calculerRecommandations() {
  const elInstallation = document.getElementById('critere-installation');
  const elUtlite = document.getElementById('critere-utilite');
  const elFormat = document.getElementById('critere-format');
  const elProfil = document.getElementById('critere-profil');
  const elPerformance = document.getElementById('critere-performance');
  const elContexte = document.getElementById('critere-contexte');
  const elLangue = document.getElementById('critere-langue');
  const elGratuit = document.getElementById('critere-gratuit');

  const typeInstallationSelectionne = elInstallation ? elInstallation.value : "Tous";
  const utiliteSelectionnee = elUtlite ? elUtlite.value : "Tous";
  const formatSelectionne = elFormat ? elFormat.value : "Tous";
  const profilSelectionne = elProfil ? elProfil.value : "Tous";
  const performanceSelectionnee = elPerformance ? elPerformance.value : "Standard";
  const contexteSelectionne = elContexte ? elContexte.value : "Standard";
  const langueSelectionnee = elLangue ? elLangue.value : "Tous";
  const veutGratuit = elGratuit ? elGratuit.checked : false;

  const listeOutils = listeOutilsCache.map(ia => ({...ia}));

  let tableRecommandations = listeOutils.map(ia => {
    let scoreAdéquation = 0;
    let maxCriteresActifs = 0;
    let criteresEchoues = [];

    // --- CRITÈRE 1 : GRATUITÉ ---
    if (veutGratuit) {
      maxCriteresActifs++;
      if (ia.version_gratuite === true) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push("Pas de version gratuite");
      }
    }

    // --- CRITÈRE 2 : INSTALLATION ---
    if (typeInstallationSelectionne !== "Tous") {
      maxCriteresActifs++;
      let typeInstalBase = String(ia.type_installation || ia["type d'installation"] || "").toLowerCase();
      if (typeInstallationSelectionne === 'Local' && typeInstalBase.includes('local')) {
        scoreAdéquation += 10;
      } else if (typeInstallationSelectionne === 'serveur' && (typeInstalBase.includes('serveur') || typeInstalBase.includes('saas'))) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push(`Type d'installation requis non respecté (${typeInstallationSelectionne})`);
      }
    }

    // --- CRITÈRE 3 : FORMAT ---
    if (formatSelectionne !== "Tous") {
      maxCriteresActifs++;
      let formatBase = String(ia.format || "").toLowerCase();
      if (formatSelectionne === 'Open Source' && formatBase.includes('open')) {
        scoreAdéquation += 10;
      } else if (formatSelectionne === 'Propriétaire' && (formatBase.includes('propri') || formatBase.includes('saas'))) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push(`Format requis non respecté (${formatSelectionne})`);
      }
    }

    // --- CRITÈRE 4 : UTILITÉ ---
    if (utiliteSelectionnee !== "Tous") {
      maxCriteresActifs++;
      let utiliteBase = String(ia.utilite || ia.Utilité || "").toLowerCase();
      let nomBase = String(ia.nom || ia.IA || "").toLowerCase();
      
      let estValide = false;
      if (utiliteSelectionnee === 'Généraliste' && (utiliteBase.includes('généraliste') || utiliteBase.includes('assistant'))) estValide = true;
      if (utiliteSelectionnee === 'Programmation' && (utiliteBase.includes('code') || utiliteBase.includes('programmation') || nomBase.includes('cursor') || nomBase.includes('copilot'))) estValide = true;
      if (utiliteSelectionnee === 'Image' && (utiliteBase.includes('image') || utiliteBase.includes('graphique'))) estValide = true;
      if (utiliteSelectionnee === 'Recherche' && (utiliteBase.includes('recherche') || utiliteBase.includes('éducation'))) estValide = true;

      if (estValide) {
        scoreAdéquation += 15;
      } else {
        criteresEchoues.push(`Pas optimisé pour l'usage : ${utiliteSelectionnee}`);
      }
    }

    // --- CRITÈRE 5 : PROFIL / SÉCURITÉ ---
    if (profilSelectionne !== "Tous") {
      maxCriteresActifs++;
      let secuBase = String(ia.securite_confidentialite || ia["sécurité /confidentialité"] || "").toLowerCase();
      if (profilSelectionne === 'Professionnel' && (secuBase.includes('totale') || secuBase.includes('infrastructure locale') || secuBase.includes('confidentielles'))) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push("Niveau de sécurité insuffisant pour entreprise");
      }
    }

    // --- CRITÈRE 6 : PUISSANCE (BENCHMARK) ---
    maxCriteresActifs++;
    let benchText = String(ia.performance_benchmark || ia["Performance Benchmark (MMLU Pro / GPQA)"] || "");
    let scoreMMLU = parseInt(benchText.replace(/[^0-9]/g, '')) || 0;
    
    if (performanceSelectionnee === 'Expert') {
      if (scoreMMLU >= 85) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push(`Puissance de réflexion trop limitée pour calcul complexe (${benchText})`);
      }
    } else {
      if (scoreMMLU < 85) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push("Modèle lourd (généralement plus lent ou plus coûteux qu'un modèle standard)");
      }
    }

    // --- CRITÈRE 7 : CAPACITÉ DE MÉMOIRE (CONTEXTE) ---
    maxCriteresActifs++;
    let contexteText = String(ia.taille_fenetre_contexte || ia["Taille de la Fenêtre de Contexte"] || "").toLowerCase();
    let aGrosseMemoire = contexteText.includes('200k') || contexteText.includes('10m') || contexteText.includes('2m');
    
    if (contexteSelectionne === 'Gros') {
      if (aGrosseMemoire) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push(`Capacité de mémoire textuelle trop restreinte (${contexteText})`);
      }
    } else {
      if (!aGrosseMemoire) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push("Mémoire surdimensionnée pour des requêtes courtes");
      }
    }

    // --- CRITÈRE 8 : LANGUE ---
    if (langueSelectionnee !== "Tous") {
      maxCriteresActifs++;
      let langueBase = String(ia.langue || ia.Langues || ia["Langues Supportées"] || "").toLowerCase();
      if (langueSelectionnee === 'Francais' && (langueBase.includes('français') || langueBase.includes('multilingue'))) {
        scoreAdéquation += 10;
      } else {
        criteresEchoues.push("Support du Français absent ou limité (Anglais requis)");
      }
    }

    // Les notes du catalogue sont converties en nombres bornés.
    const noteInterface = noteSecurisee(ia.score_qualite_interface);
    const noteRapidite = noteSecurisee(ia.score_rapidite);

    ia.scoreCalculé = noteInterface + noteRapidite;
    ia.scoreAdéquation = scoreAdéquation;
    ia.criteresEchoues = criteresEchoues;
    ia.tauxMatch = maxCriteresActifs > 0 ? Math.round((1 - (criteresEchoues.length / maxCriteresActifs)) * 100) : 100;

    return ia;
  });

  tableRecommandations.sort((a, b) => b.tauxMatch - a.tauxMatch || b.scoreCalculé - a.scoreCalculé);

  afficherResultats(tableRecommandations);
}

// Construit les informations complémentaires affichées dans chaque recommandation.
function genererInfosComplementaires(ia) {
  const categories = Array.isArray(ia.categoriesIA) ? ia.categoriesIA : [];
  const fonctionnalites = Array.isArray(ia.fonctionnalitesIA) ? ia.fonctionnalitesIA : [];
  const casUtilisation = Array.isArray(ia.casUtilisationIA) ? ia.casUtilisationIA : [];

  const afficherListe = (titre, elements, limite) => {
    const propres = elements
      .filter(element => typeof element === 'string' && element.trim())
      .slice(0, limite);
    if (propres.length === 0) return '';
    return `<p><strong>${titre} :</strong> ${propres.map(element => escapeHTML(element)).join(' · ')}</p>`;
  };

  return `
    <div class="infos-complementaires" style="margin-top:10px;">
      ${afficherListe('Catégories', categories, 3)}
      ${afficherListe('Fonctionnalités', fonctionnalites, 3)}
      ${afficherListe('Exemples d’utilisation', casUtilisation, 2)}
    </div>
  `;
}

function afficherResultats(listeIA) {
  const sectionResultats = document.getElementById('resultats-section');
  const conteneurListe = document.getElementById('liste-ia');

  if (!sectionResultats || !conteneurListe) return;

  conteneurListe.innerHTML = "";
  sectionResultats.classList.remove('hidden');

  listeIA.forEach((ia, index) => {
    let nomIA = escapeHTML(ia.nom || ia.IA || 'Outil IA');
    let utiliteIA = escapeHTML(ia.utilite || ia.Utilité || 'Non spécifiée');
    let coutIA = escapeHTML(ia.cout_installation || ia.coût_installation || 'Non spécifié');
    let lienIA = safeExternalUrl(ia.lien_officiel || ia.Sources || '#');
    let benchmark = escapeHTML(ia.performance_benchmark || ia["Performance Benchmark (MMLU Pro / GPQA)"] || 'Non évalué');
    let contexte = escapeHTML(ia.taille_fenetre_contexte || ia["Taille de la Fenêtre de Contexte"] || 'Standard');
    let langueIA = escapeHTML(ia.langue || ia.Langues || ia["Langues Supportées"] || 'Multilingue');
    
    let valeurInstallation = ia.type_installation || ia["type d'installation (local ou serveur)"] || "";
    let typeInstal = String(valeurInstallation).toLowerCase();
    let badgeClass = typeInstal.includes('local') ? 'badge-local' : 'badge-cloud';
    let badgeText = typeInstal.includes('local') ? '💻 Local' : '☁️ Cloud / Internet';

    let blocDefautsHTML = "";
    if (ia.criteresEchoues.length > 0) {
      blocDefautsHTML += `<div style="margin: 10px 0; padding: 8px; background: rgba(239, 68, 68, 0.1); border-left: 3px solid #ef4444; border-radius: 4px;">`;
      blocDefautsHTML += `<span style="font-size: 12px; font-weight: bold; color: #fca5a5; display: block; margin-bottom: 4px;">⚠️ Écarts constatés :</span>`;
      ia.criteresEchoues.forEach(defaut => {
        blocDefautsHTML += `<span style="font-size: 12px; color: #f8fafc; display: block;">• ${escapeHTML(defaut)}</span>`;
      });
      blocDefautsHTML += `</div>`;
    } else {
      blocDefautsHTML += `<div style="margin: 10px 0; padding: 8px; background: rgba(16, 185, 129, 0.1); border-left: 3px solid #10b981; border-radius: 4px;"><span style="font-size: 12px; font-weight: bold; color: #a7f3d0;">✅ Correspondance parfaite à vos critères !</span></div>`;
    }

    let colorTag = ia.tauxMatch === 100 ? '#10b981' : (ia.tauxMatch >= 50 ? '#f59e0b' : '#ef4444');

    // MÊME LOGIQUE POUR LES BOUTONS DE LA DEUXIÈME PAGE (RÉSULTATS DE L'ORIENTATION)
    let texteActionBoutonRecommandation = typeInstal.includes('local') ? 'Télécharger / Installer l\'outil 💾' : 'Tester l\'outil en ligne 🌐';

    let cardHTML = `
      <div class="card-ia" style="border-top: 4px solid ${colorTag};">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
             <span class="score-tag" style="margin-bottom:0;">🎯 Match : ${ia.tauxMatch}%</span>
             <span style="font-size: 12px; color: var(--text-muted); font-weight: bold;">Note : ${ia.scoreCalculé}/20</span>
          </div>
          <h3>${nomIA}</h3>
          <span class="badge ${badgeClass}">${badgeText}</span>
          
          <p><strong>Usage :</strong> ${utiliteIA}</p>
          <p><strong>Langues :</strong> ${langueIA}</p>
          <p><strong>Mémoire immédiate :</strong> ${contexte}</p>
          <p><strong>Raisonnement :</strong> ${benchmark}</p>
          <p><strong>Tarif :</strong> ${coutIA}</p>
          ${genererInfosComplementaires(ia)}
          
          ${blocDefautsHTML}
        </div>
        <a href="${lienIA}" target="_blank" rel="noopener noreferrer nofollow" class="btn-card" style="margin-top:15px; display:inline-block;">${texteActionBoutonRecommandation}</a>
      </div>
    `;
    conteneurListe.innerHTML += cardHTML;
  });
}

/* MINI-CHATBOT D'ORIENTATION : questionnaire guidé sans collecte de données. */
let etapeChat = 0;
let choixUtilisateur = { installation: "Tous", utilite: "Tous", gratuit: false };
function toggleChatbot(forceOpen) {
  const win = document.getElementById('chatbot-window');
  const bubble = document.getElementById('chatbot-bubble');
  if (!win || !bubble) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : win.classList.contains('hidden');
  win.classList.toggle('hidden', !open);
  bubble.setAttribute('aria-expanded', String(open));
}
function ajouterMessageChat(texte, expediteur) {
  const zone = document.getElementById('chatbot-messages');
  if (!zone) return;
  const msg = document.createElement('div');
  msg.className = 'message ' + (expediteur === 'user' ? 'user-message' : 'bot-message');
  msg.textContent = String(texte);
  zone.appendChild(msg);
  zone.scrollTop = zone.scrollHeight;
}
function afficherOptionsChat(options) {
  const zone = document.getElementById('chatbot-options');
  if (!zone) return;
  zone.replaceChildren();
  options.forEach(option => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn-chat-option'; btn.textContent = option.texte;
    btn.addEventListener('click', () => traiterChoixChat(option.valeur, option.texte));
    zone.appendChild(btn);
  });
}
function demarrerDiagnostic() {
  etapeChat = 1;
  ajouterMessageChat("Souhaitez-vous installer l'IA sur votre ordinateur ou l'utiliser sur Internet ?", "bot");
  afficherOptionsChat([
    {texte:"💻 Strictement en local",valeur:"Local"},
    {texte:"☁️ Sur Internet / Cloud",valeur:"serveur"},
    {texte:"🤷 Peu importe",valeur:"Tous"}
  ]);
}
function traiterChoixChat(valeur, texte) {
  ajouterMessageChat(texte, "user");
  if (etapeChat === 1) {
    choixUtilisateur.installation = valeur; etapeChat = 2;
    ajouterMessageChat("Quelle sera l'utilisation principale ?", "bot");
    afficherOptionsChat([
      {texte:"✍️ Rédiger / Résumer",valeur:"Généraliste"},
      {texte:"💻 Programmer / Coder",valeur:"Programmation"},
      {texte:"🎨 Créer des images",valeur:"Image"},
      {texte:"📚 Recherche / Études",valeur:"Recherche"},
      {texte:"🌍 Tous les domaines",valeur:"Tous"}
    ]);
  } else if (etapeChat === 2) {
    choixUtilisateur.utilite = valeur; etapeChat = 3;
    ajouterMessageChat("Souhaitez-vous privilégier les outils qui possèdent une version gratuite ?", "bot");
    afficherOptionsChat([{texte:"🎁 Oui, gratuit en priorité",valeur:true},{texte:"💳 Peu importe le tarif",valeur:false}]);
  } else if (etapeChat === 3) {
    choixUtilisateur.gratuit = valeur;
    appliquerChoixChatAuSysteme();
  }
}
async function appliquerChoixChatAuSysteme() {
  const install = document.getElementById('critere-installation');
  const usage = document.getElementById('critere-utilite');
  const free = document.getElementById('critere-gratuit');
  if (install) install.value = choixUtilisateur.installation;
  if (usage) usage.value = choixUtilisateur.utilite;
  if (free) free.checked = choixUtilisateur.gratuit;
  document.getElementById('chatbot-options')?.replaceChildren();
  ajouterMessageChat("Je calcule vos recommandations…", "bot");
  try {
    await calculerRecommandations();
    ajouterMessageChat("Diagnostic terminé ! Vos recommandations sont affichées dans la page.", "bot");
    document.getElementById('resultats-section')?.scrollIntoView({behavior:'smooth'});
    etapeChat = 4;
  } catch (error) {
    console.error("Erreur du diagnostic :", error);
    ajouterMessageChat("Une erreur est survenue. Réessayez depuis le questionnaire principal.", "bot");
  }
}
function reinitialiserChatbot() {
  etapeChat = 0; choixUtilisateur = {installation:"Tous",utilite:"Tous",gratuit:false};
  document.getElementById('chatbot-messages')?.replaceChildren();
  ajouterMessageChat("Bonjour ! Je suis le conseiller d'orientation IA. 😊", "bot");
  ajouterMessageChat("Je vais vous poser trois petites questions pour trouver des outils adaptés à vos besoins.", "bot");
  const zone = document.getElementById('chatbot-options');
  if (zone) {
    zone.replaceChildren();
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn-chat-option'; btn.textContent = "Oui, c'est parti ! 🚀";
    btn.addEventListener('click', demarrerDiagnostic);
    zone.appendChild(btn);
  }
}
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('chatbot-bubble')?.addEventListener('click', () => toggleChatbot());
  document.getElementById('chatbot-close')?.addEventListener('click', () => toggleChatbot(false));
  document.getElementById('chatbot-reset')?.addEventListener('click', reinitialiserChatbot);
  reinitialiserChatbot();
});
