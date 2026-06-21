const express = require('express');
const router = express.Router();
const db = require('../db');

// route qui recoit le panier et valide la commande
// body attendu : { panier : [ {id, quantite}, ... ] }

router.post('/',async(req,res) => {
    const {panier} = req.body;

    if(!panier || !Array.isArray(panier) || panier.length === 0){
        return res.status(400).json({msg : "le panier est vide ou invalide"});
    }

    const connexion = await db.getConnection();

    try {
        await connexion.beginTransaction();

        for(const article of panier){
            const {id,quantite} = article;

            // 1. verification du stock
            let [produit] = await connexion.query(
                "SELECT nom, stock FROM produit WHERE id = ? FOR UPDATE",
                [id]
            );

            if(produit.length === 0){
                await connexion.rollback();
                return res.status(400).json({msg : `produit id ${id} introuvable`});
            }

            if(produit[0].stock < quantite){
                await connexion.rollback();
                return res.status(400).json({
                    msg : `stock insuffisant pour "${produit[0].nom}" (disponible : ${produit[0].stock}, demande : ${quantite})`
                });
            }

            // 2. mise a jour du stock
            await connexion.query(
                "UPDATE produit SET stock = stock - ? WHERE id = ?",
                [quantite,id]
            );
        }

        // 3. validation de la transaction
        await connexion.commit();

        const numeroCommande = `CMD-${Date.now()}-${Math.floor(Math.random()*9000+1000)}`;

        res.status(201).json({
            msg : "commande validee avec succes",
            numeroCommande : numeroCommande
        });

    }catch(error){
        await connexion.rollback();
        res.status(500).json({msg : error.message});
    }finally{
        connexion.release();
    }
});

module.exports = router;