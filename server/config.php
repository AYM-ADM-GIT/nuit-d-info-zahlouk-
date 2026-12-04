<?php
// Configuration XAMPP / MySQL (valeurs par défaut de XAMPP : root sans mot de passe).
// Si tu changes le mot de passe root dans phpMyAdmin, mets-le ici.
return [
    'db_host' => '127.0.0.1',
    'db_port' => 3306,
    'db_name' => 'zahlouk',
    'db_user' => 'root',
    'db_pass' => '',
    'token_days' => 30,
    'allowed_origins' => [
        'http://127.0.0.1:5173',
        'http://localhost:5173',
        'http://127.0.0.1',
        'http://localhost',
    ],
];
