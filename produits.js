const express = require('express');
const router = express.Router();
const db = require('../db');

// route qui recupere tous les pd de la bd

router.get('/',async(req,res) => {
    try {
        let [produit]=await db.query("SELECT *FROM produit");
        res.json (produit);
    }catch (error){
        res.status(500).json({
            msg : error.message
        });

        }
    
}

);

// route qui recupere un seul produit par son id

router.get('/:id',async(req,res) => {
    try {
        let [produit]=await db.query("SELECT * FROM produit WHERE id = ?",[req.params.id]);
        if(produit.length === 0){
            return res.status(404).json({msg : "produit introuvable"});
        }
        res.json(produit[0]);
    }catch(error){
        res.status(500).json({msg : error.message});
    }
});

// route qui ajoute un produit

router.post('/',async(req,res) => {
    const {nom,prix,stock,image} = req.body;

    if(!nom || prix === undefined || stock === undefined){
        return res.status(400).json({msg : "nom, prix et stock sont obligatoires"});
    }

    try {
        let [result] = await db.query(
            "INSERT INTO produit (nom,prix,stock,image) VALUES (?,?,?,?)",
            [nom,prix,stock,image || null]
        );
        res.status(201).json({
            id : result.insertId,
            msg : "produit ajoute avec succes"
        });
    }catch(error){
        res.status(500).json({msg : error.message});
    }
});

// route qui modifie un produit

router.put('/:id',async(req,res) => {
    const {nom,stock,image} = req.body;
    const {id} = req.params;

    if(!nom || stock === undefined){
        return res.status(400).json({msg : "nom et stock sont obligatoires"});
    }

    try {
        let [result] = await db.query(
            "UPDATE produit SET nom = ?, stock = ?, image = ? WHERE id = ?",
            [nom,stock,image || null,id]
        );
        if(result.affectedRows === 0){
            return res.status(404).json({msg : "produit introuvable"});
        }
        res.json({msg : "produit modifie avec succes"});
    }catch(error){
        res.status(500).json({msg : error.message});
    }
});

// route qui supprime un produit

router.delete('/:id',async(req,res) => {
    try {
        let [result] = await db.query("DELETE FROM produit WHERE id = ?",[req.params.id]);
        if(result.affectedRows === 0){
            return res.status(404).json({msg : "produit introuvable"});
        }
        res.json({msg : "produit supprime avec succes"});
    }catch(error){
        res.status(500).json({msg : error.message});
    }
});

module.exports = router;