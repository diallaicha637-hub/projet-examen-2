const express = require('express');
const cors =require('cors');

const app= express();
const produitRoute =require('./routes/produits');
const commandeRoute =require('./routes/commande');


//middleware

app.use(cors());
app.use(express.json());
//appel route produit
app.use('/api/produit',produitRoute);
//appel route commande
app.use('/api/commande',commandeRoute);

//lancer le serveur 
app.listen(3000,()=>{
    console.log("serveur ecommerce lance sur le port 3000");
})