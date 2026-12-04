-- zahlouk · schéma MySQL
-- Import dans phpMyAdmin : Importer > choisir ce fichier > Exécuter
-- (l'API crée aussi tout automatiquement au premier appel)

CREATE DATABASE IF NOT EXISTS `zahlouk`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `zahlouk`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('surfeur','surfrider') NOT NULL DEFAULT 'surfeur',
  `city` VARCHAR(120) DEFAULT NULL,
  `home_spot` VARCHAR(120) DEFAULT NULL,
  `home_city` VARCHAR(120) DEFAULT NULL,
  `home_lat` DECIMAL(9,6) DEFAULT NULL,
  `home_lon` DECIMAL(9,6) DEFAULT NULL,
  `bio` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_token` (`token_hash`),
  KEY `idx_user` (`user_id`),
  CONSTRAINT `fk_token_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `surf_sessions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `waterman` VARCHAR(80) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `spot` VARCHAR(120) NOT NULL,
  `latitude` DECIMAL(9,6) DEFAULT NULL,
  `longitude` DECIMAL(9,6) DEFAULT NULL,
  `session_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME DEFAULT NULL,
  `duration_minutes` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `swimmers` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `water_users` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `boats_fishing` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `boats_leisure` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `boats_sailing` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `products` JSON DEFAULT NULL,
  `products_other` VARCHAR(160) DEFAULT NULL,
  `pollution_visible` TINYINT(1) NOT NULL DEFAULT 0,
  `pollution_types` JSON DEFAULT NULL,
  `pollution_notes` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `trash_collected` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `rating` TINYINT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_date` (`session_date`),
  KEY `idx_spot` (`spot`),
  CONSTRAINT `fk_session_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
