// ce fichier gere la connexion  a la bd avec l'aide du module mysql2
const mysql = require('mysql2/promise');
const dbconnect =mysql.createPool({
    host :'localhost',
    user :'root',
    password : 'root',
    database : 'ecommerce'
});
module.exports = dbconnect;