<?php
// Connexion MySQL + création automatique de la base et des tables
// pour que l'app fonctionne dès le premier appel après le démarrage de XAMPP.

function ensure_column(PDO $pdo, string $table, string $column, string $definition): void
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    $stmt->execute([$table, $column]);
    if ((int) $stmt->fetchColumn() === 0) {
        $pdo->exec("ALTER TABLE `{$table}` ADD COLUMN `{$column}` {$definition}");
    }
}

function db(array $config): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = $config['db_host'];
    $port = (int) $config['db_port'];
    $name = $config['db_name'];
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $server = new PDO(
        "mysql:host={$host};port={$port};charset=utf8mb4",
        $config['db_user'],
        $config['db_pass'],
        $options
    );
    $server->exec(
        "CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
    );

    $pdo = new PDO(
        "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
        $config['db_user'],
        $config['db_pass'],
        $options
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(80) NOT NULL,
            email VARCHAR(190) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('surfeur','surfrider') NOT NULL DEFAULT 'surfeur',
            city VARCHAR(120) DEFAULT NULL,
            home_spot VARCHAR(120) DEFAULT NULL,
            home_city VARCHAR(120) DEFAULT NULL,
            home_lat DECIMAL(9,6) DEFAULT NULL,
            home_lon DECIMAL(9,6) DEFAULT NULL,
            bio TEXT DEFAULT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS auth_tokens (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            token_hash CHAR(64) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            expires_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_token (token_hash),
            KEY idx_user (user_id),
            CONSTRAINT fk_token_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS surf_sessions (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            waterman VARCHAR(80) NOT NULL,
            city VARCHAR(120) NOT NULL,
            spot VARCHAR(120) NOT NULL,
            latitude DECIMAL(9,6) DEFAULT NULL,
            longitude DECIMAL(9,6) DEFAULT NULL,
            session_date DATE NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME DEFAULT NULL,
            duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            swimmers SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            water_users SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            boats_fishing SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            boats_leisure SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            boats_sailing SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            products JSON DEFAULT NULL,
            products_other VARCHAR(160) DEFAULT NULL,
            pollution_visible TINYINT(1) NOT NULL DEFAULT 0,
            pollution_types JSON DEFAULT NULL,
            pollution_notes TEXT DEFAULT NULL,
            notes TEXT DEFAULT NULL,
            trash_collected SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_user (user_id),
            KEY idx_date (session_date),
            KEY idx_spot (spot),
            CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    // Colonnes ajoutées après la première version : ajout automatique sur une base existante.
    foreach ([
        'home_spot' => 'VARCHAR(120) DEFAULT NULL',
        'home_city' => 'VARCHAR(120) DEFAULT NULL',
        'home_lat' => 'DECIMAL(9,6) DEFAULT NULL',
        'home_lon' => 'DECIMAL(9,6) DEFAULT NULL',
        'bio' => 'TEXT DEFAULT NULL',
    ] as $column => $definition) {
        ensure_column($pdo, 'users', $column, $definition);
    }
    ensure_column($pdo, 'surf_sessions', 'trash_collected', 'SMALLINT UNSIGNED NOT NULL DEFAULT 0');
    ensure_column($pdo, 'surf_sessions', 'rating', 'TINYINT UNSIGNED DEFAULT NULL');

    // --- Ocean Quest tables ---
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS ocean_wallets (
            user_id INT UNSIGNED NOT NULL,
            coins INT NOT NULL DEFAULT 0,
            level INT NOT NULL DEFAULT 1,
            spins INT NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id),
            CONSTRAINT fk_ow_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS ocean_transactions (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            amount INT NOT NULL,
            reason VARCHAR(120) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_user (user_id),
            CONSTRAINT fk_ot_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS wheel_spins (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            reward_key VARCHAR(40) NOT NULL,
            reward_label VARCHAR(120) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_user (user_id),
            CONSTRAINT fk_ws_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS ocean_cards (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            rarity ENUM('COMMON','RARE','EPIC','LEGENDARY') NOT NULL,
            category VARCHAR(80) NOT NULL,
            description TEXT NOT NULL,
            fact TEXT NOT NULL,
            importance TEXT NOT NULL,
            image_url VARCHAR(255) DEFAULT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS user_cards (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            card_id INT UNSIGNED NOT NULL,
            quantity INT NOT NULL DEFAULT 1,
            obtained_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_user_card (user_id, card_id),
            CONSTRAINT fk_uc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            CONSTRAINT fk_uc_card FOREIGN KEY (card_id) REFERENCES ocean_cards (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS eco_challenges (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            title VARCHAR(160) NOT NULL,
            description TEXT NOT NULL,
            difficulty ENUM('easy','medium','hard') NOT NULL DEFAULT 'easy',
            minutes INT NOT NULL DEFAULT 5,
            objective TEXT NOT NULL,
            criteria TEXT NOT NULL,
            reward_coins INT NOT NULL DEFAULT 15,
            active TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS user_challenges (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            challenge_id INT UNSIGNED NOT NULL,
            status ENUM('active','completed') NOT NULL DEFAULT 'active',
            started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            completed_at DATETIME DEFAULT NULL,
            PRIMARY KEY (id),
            KEY idx_user (user_id),
            CONSTRAINT fk_ucc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            CONSTRAINT fk_ucc_ch FOREIGN KEY (challenge_id) REFERENCES eco_challenges (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS quiz_results (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL,
            score INT NOT NULL,
            total INT NOT NULL,
            reward_coins INT NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_user (user_id),
            CONSTRAINT fk_qr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS community_jackpot (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(160) NOT NULL,
            target INT NOT NULL,
            progress INT NOT NULL DEFAULT 0,
            reward_card_id INT UNSIGNED DEFAULT NULL,
            status ENUM('active','completed') NOT NULL DEFAULT 'active',
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    // Seed ocean cards if empty
    $count = (int) $pdo->query('SELECT COUNT(*) FROM ocean_cards')->fetchColumn();
    if ($count === 0) {
        $cards = [
            ['Dolphin', 'COMMON', 'Marine Animals', 'Le dauphin est un mammifère marin intelligent.', 'Les dauphins utilisent l\'écholocation pour chasser.', 'Les dauphins sont des indicateurs de la santé des océans.', null],
            ['Sea Turtle', 'RARE', 'Marine Animals', 'La tortue marine migre sur des milliers de km.', 'Certaines tortues vivent plus de 50 ans.', 'La protection des plages de ponte est essentielle.', null],
            ['Coral Reef', 'RARE', 'Coral Reefs', 'Les récifs coralliens abritent 25% de la vie marine.', 'Le blanchissement est causé par le réchauffement.', 'Les récifs protègent les côtes de l\'érosion.', null],
            ['Plastic Bottle', 'COMMON', 'Ocean Pollution', 'Des millions de bouteilles plastiques finissent dans l\'océan.', 'Un plastique met jusqu\'à 450 ans à se décomposer.', 'Réduire le plastique à usage unique est urgent.', null],
            ['Surfboard', 'COMMON', 'Surfing Knowledge', 'La planche de surf a évolué depuis les planches en bois.', 'Les premières planches pesaient plus de 50 kg.', 'Le surf connecte l\'humain à l\'océan.', null],
            ['Manta Ray', 'EPIC', 'Marine Animals', 'La raie manta peut mesurer jusqu\'à 7 mètres.', 'Elle se nourrit de plancton par filtration.', 'Les raies manta sont vulnérables à la pêche.', null],
            ['Whale', 'LEGENDARY', 'Marine Animals', 'La baleine bleue est le plus grand animal de la Terre.', 'Son cœur pèse autant qu\'une voiture.', 'Les baleines régulent le climat via le cycle du carbone.', null],
            ['Ocean Conservation', 'EPIC', 'Ocean Conservation', 'Protéger l\'océan est vital pour l\'humanité.', 'L\'océan produit plus de 50% de notre oxygène.', 'Chaque geste compte pour la santé marine.', null],
        ];
        $stmt = $pdo->prepare('INSERT INTO ocean_cards (name, rarity, category, description, fact, importance, image_url) VALUES (?,?,?,?,?,?,?)');
        foreach ($cards as $c) $stmt->execute($c);
    }

    $ccount = (int) $pdo->query('SELECT COUNT(*) FROM eco_challenges')->fetchColumn();
    if ($ccount === 0) {
        $chs = [
            ['Nettoyer la plage', 'Ramasse 5 déchets lors de ta prochaine session.', 'easy', 10, 'Observer et agir', 'Ramasser au moins 5 déchets', 15],
            ['Zéro plastique', 'Évite tout plastique à usage unique pendant une journée de surf.', 'medium', 15, 'Réduire la pollution', 'Aucun plastique à usage unique utilisé', 20],
            ['Découvrir les coraux', 'Lis la fiche corail et complète le quiz.', 'medium', 10, 'Éducation marine', 'Quiz corail complété', 20],
            ['Ambassadeur océan', 'Partage une observation de pollution avec photo.', 'hard', 20, 'Plaidoyer', 'Rapport avec photo publié', 30],
        ];
        $stmt = $pdo->prepare('INSERT INTO eco_challenges (title, description, difficulty, minutes, objective, criteria, reward_coins) VALUES (?,?,?,?,?,?,?)');
        foreach ($chs as $c) $stmt->execute($c);
    }

    $jcount = (int) $pdo->query('SELECT COUNT(*) FROM community_jackpot')->fetchColumn();
    if ($jcount === 0) {
        $pdo->exec("INSERT INTO community_jackpot (name, target, progress, status) VALUES ('Ensemble pour 1000 sessions surf', 1000, 0, 'active')");
    }

    return $pdo;
}
