<script setup>

import { ref, computed, onMounted } from 'vue';
import api from './services/api'

// ── etat ──────────────────────────────────────────
const produits = ref([]);
const panier = ref([]);
const chargement = ref(true);
const message = ref('');
const messageType = ref('');
const numeroCommande = ref('');
const enCours = ref(false);

// ── charger les produits depuis l'api ────────────────
const chargerProduits = async () => {
  chargement.value = true;
  try {
    const res = await api.get('/produit');
    produits.value = res.data;
  } catch (error) {
    afficherMessage("impossible de charger les produits", 'error');
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerProduits()
})

// ── gestion des messages ─────────────────────────────
const afficherMessage = (texte, type) => {
  message.value = texte;
  messageType.value = type;
  setTimeout(() => {
    message.value = '';
  }, 4000);
}

// ── gestion du panier ─────────────────────────────────
const ajouterAuPanier = (produit) => {
  const existant = panier.value.find(item => item.id === produit.id);
  const quantiteActuelle = existant ? existant.quantite : 0;

  if (quantiteActuelle >= produit.stock) {
    afficherMessage(`stock insuffisant pour "${produit.nom}"`, 'error');
    return;
  }

  if (existant) {
    existant.quantite++;
  } else {
    panier.value.push({ ...produit, quantite: 1 });
  }
}

const incrementer = (item) => {
  const produit = produits.value.find(p => p.id === item.id);
  if (produit && item.quantite >= produit.stock) {
    afficherMessage(`stock insuffisant pour "${item.nom}"`, 'error');
    return;
  }
  item.quantite++;
}

const decrementer = (item) => {
  if (item.quantite <= 1) {
    retirerDuPanier(item.id);
  } else {
    item.quantite--;
  }
}

const retirerDuPanier = (id) => {
  panier.value = panier.value.filter(item => item.id !== id);
}

// ── calculs en temps reel ─────────────────────────────
const totalArticles = computed(() =>
  panier.value.reduce((total, item) => total + item.quantite, 0)
);

const prixTotal = computed(() =>
  panier.value.reduce((total, item) => total + (item.prix || 0) * item.quantite, 0)
);

// ── validation de la commande ─────────────────────────
const validerCommande = async () => {
  if (panier.value.length === 0) return;

  enCours.value = true;
  numeroCommande.value = '';

  const donnees = {
    panier: panier.value.map(item => ({ id: item.id, quantite: item.quantite }))
  };

  try {
    const res = await api.post('/commande', donnees);
    numeroCommande.value = res.data.numeroCommande;
    afficherMessage(`commande validee ! n° ${res.data.numeroCommande}`, 'success');
    panier.value = [];
    await chargerProduits();
  } catch (error) {
    const msg = error.response?.data?.msg || "erreur lors de la commande";
    afficherMessage(msg, 'error');
  } finally {
    enCours.value = false;
  }
}

</script>

<template>
  <header>
    <h1>🛒 Mini E-Commerce</h1>
  </header>

  <p v-if="message" :class="['message', messageType]">{{ message }}</p>

  <main>
    <!-- ── catalogue ── -->
    <section class="catalogue">
      <h2>Nos produits</h2>

      <p v-if="chargement" class="chargement">Chargement des produits...</p>

      <div v-else class="grille-produits">
        <div v-for="p in produits" :key="p.id" class="carte-produit">
          <img :src="p.image" :alt="p.nom" />
          <div class="infos">
            <h3>{{ p.nom }}</h3>
            <p class="prix">{{ p.prix }} FCFA</p>
            <span :class="['stock', p.stock > 0 ? 'stock-ok' : 'stock-zero']">
              {{ p.stock > 0 ? `En stock (${p.stock})` : 'Rupture de stock' }}
            </span>
            <button :disabled="p.stock === 0" @click="ajouterAuPanier(p)">
              {{ p.stock === 0 ? 'Indisponible' : 'Ajouter au panier' }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ── panier ── -->
    <section class="panier">
      <h2>Mon panier ({{ totalArticles }})</h2>

      <p v-if="panier.length === 0" class="panier-vide">Votre panier est vide.</p>

      <div v-else>
        <div v-for="item in panier" :key="item.id" class="ligne-panier">
          <span class="nom">{{ item.nom }}</span>
          <div class="quantite">
            <button @click="decrementer(item)">-</button>
            <span>{{ item.quantite }}</span>
            <button @click="incrementer(item)">+</button>
          </div>
          <button class="supprimer" @click="retirerDuPanier(item.id)">×</button>
        </div>

        <div class="resume">
          <div class="total">
            <span>Total</span>
            <span>{{ prixTotal }} FCFA</span>
          </div>
          <button class="valider" :disabled="enCours" @click="validerCommande">
            {{ enCours ? 'Validation...' : 'Valider la commande' }}
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* ── global ── */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:global(body) {
  background: #0f1117;
  color: #e8eaf6;
  font-family: 'Segoe UI', system-ui, sans-serif;
  min-height: 100vh;
}

/* ── header ── */
header {
  background: #1a1d27;
  border-bottom: 1px solid rgba(108, 99, 255, 0.25);
  padding: 1.2rem 2rem;
  text-align: center;
}

header h1 {
  font-size: 1.6rem;
  font-weight: 700;
  color: #6c63ff;
  letter-spacing: -0.5px;
}

/* ── message notification ── */
.message {
  text-align: center;
  padding: .7rem 1rem;
  margin: 1rem 2rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: .9rem;
}

.message.success {
  background: rgba(67, 233, 123, 0.12);
  border: 1px solid #43e97b;
  color: #43e97b;
}

.message.error {
  background: rgba(255, 101, 132, 0.12);
  border: 1px solid #ff6584;
  color: #ff6584;
}

/* ── layout ── */
main {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
  padding: 1.5rem 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.chargement {
  color: #8890b5;
  text-align: center;
  padding: 2rem;
}

/* ── catalogue ── */
.catalogue {
  flex: 2;
  min-width: 0;
}

.catalogue h2, .panier h2 {
  font-size: .85rem;
  font-weight: 700;
  margin-bottom: 1.2rem;
  color: #8890b5;
  text-transform: uppercase;
  letter-spacing: .08em;
}

.grille-produits {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1.2rem;
}

/* ── carte produit ── */
.carte-produit {
  background: #1a1d27;
  border: 1px solid rgba(108, 99, 255, 0.2);
  border-radius: 12px;
  overflow: hidden;
  transition: transform .2s ease, box-shadow .2s ease;
}

.carte-produit:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
}

.carte-produit img {
  width: 100%;
  height: 150px;
  object-fit: cover;
  display: block;
  background: #21253a;
}

.carte-produit .infos {
  padding: .9rem;
}

.carte-produit h3 {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: .3rem;
  color: #e8eaf6;
}

.prix {
  color: #6c63ff;
  font-weight: 700;
  font-size: 1.05rem;
  margin-bottom: .5rem;
}

.stock {
  font-size: .78rem;
  padding: .2rem .6rem;
  border-radius: 50px;
  display: inline-block;
  margin-bottom: .8rem;
}

.stock-ok {
  background: rgba(67, 233, 123, 0.12);
  color: #43e97b;
}

.stock-zero {
  background: rgba(255, 101, 132, 0.12);
  color: #ff6584;
}

.carte-produit button {
  width: 100%;
  padding: .55rem;
  border: none;
  border-radius: 8px;
  background: #6c63ff;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
  transition: background .2s ease;
  font-size: .9rem;
}

.carte-produit button:hover:not(:disabled) {
  background: #5548e8;
}

.carte-produit button:disabled {
  background: #2a2e44;
  color: #8890b5;
  cursor: not-allowed;
}

/* ── panier ── */
.panier {
  flex: 1;
  min-width: 260px;
  background: #1a1d27;
  border: 1px solid rgba(108, 99, 255, 0.2);
  border-radius: 12px;
  padding: 1.2rem;
  align-self: flex-start;
  position: sticky;
  top: 1rem;
}

.panier h2 {
  padding-bottom: .8rem;
  border-bottom: 1px solid rgba(108, 99, 255, 0.2);
  margin-bottom: 1rem;
}

.panier-vide {
  color: #8890b5;
  font-size: .9rem;
  text-align: center;
  padding: 1.5rem 0;
}

/* ── ligne panier ── */
.ligne-panier {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  padding: .6rem .5rem;
  border-radius: 8px;
  margin-bottom: .4rem;
  background: #21253a;
  font-size: .88rem;
}

.nom {
  flex: 1;
  font-weight: 500;
}

.quantite {
  display: flex;
  align-items: center;
  gap: .4rem;
}

.quantite button {
  width: 26px;
  height: 26px;
  border: 1px solid rgba(108, 99, 255, 0.3);
  border-radius: 6px;
  background: #1a1d27;
  color: #e8eaf6;
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color .2s;
}

.quantite button:hover {
  border-color: #6c63ff;
}

.supprimer {
  background: none;
  border: none;
  color: #ff6584;
  cursor: pointer;
  font-size: 1.2rem;
  padding: 0 .2rem;
  transition: opacity .2s;
}

.supprimer:hover {
  opacity: .7;
}

/* ── total et validation ── */
.resume {
  margin-top: 1rem;
  padding-top: .8rem;
  border-top: 1px solid rgba(108, 99, 255, 0.2);
}

.total {
  display: flex;
  justify-content: space-between;
  font-weight: 700;
  font-size: 1rem;
  color: #6c63ff;
  margin-bottom: 1rem;
}

.valider {
  width: 100%;
  padding: .7rem;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #6c63ff, #a084ff);
  color: #fff;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  transition: opacity .2s;
}

.valider:hover:not(:disabled) {
  opacity: .88;
}

.valider:disabled {
  opacity: .4;
  cursor: not-allowed;
}

/* ── responsive ── */
@media (max-width: 700px) {
  main {
    flex-direction: column;
    padding: 1rem;
  }

  .panier {
    position: static;
  }
}
</style>