<?php
// API zahlouk — PHP 8 + MySQL (XAMPP)
// Routes (JSON) :
//   POST   index.php?route=register
//   POST   index.php?route=login
//   POST   index.php?route=logout
//   GET    index.php?route=me
//   GET    index.php?route=sessions[&scope=all]
//   POST   index.php?route=sessions
//   DELETE index.php?route=sessions&id=12
//   GET    index.php?route=stats        (compte Surfrider uniquement)
//   GET    index.php?route=export       (CSV, compte Surfrider uniquement)

declare(strict_types=1);

$config = require __DIR__ . '/config.php';
require __DIR__ . '/db.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array(strtolower($origin), array_map('strtolower', $config['allowed_origins']), true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

header('Content-Type: application/json; charset=utf-8');

function body(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode((string) $raw, true);
    return is_array($data) ? $data : $_POST;
}

function out(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $code = 400): void
{
    out(['error' => $message], $code);
}

function public_user(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'role' => $row['role'],
        'city' => $row['city'],
        'homeSpot' => $row['home_spot'] ?? null,
        'homeCity' => $row['home_city'] ?? null,
        'homeLat' => isset($row['home_lat']) && $row['home_lat'] !== null ? (float) $row['home_lat'] : null,
        'homeLon' => isset($row['home_lon']) && $row['home_lon'] !== null ? (float) $row['home_lon'] : null,
        'bio' => $row['bio'] ?? null,
        'createdAt' => $row['created_at'],
    ];
}

function bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $key => $value) {
            if (strtolower($key) === 'authorization') {
                $header = $value;
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) {
        return trim($m[1]);
    }
    return null;
}

function issue_token(PDO $db, int $userId, int $days): string
{
    $token = bin2hex(random_bytes(32));
    $stmt = $db->prepare(
        'INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))'
    );
    $stmt->execute([$userId, hash('sha256', $token), $days]);
    return $token;
}

function current_user(PDO $db, bool $required = true): ?array
{
    global $config;
    $token = bearer_token();
    if ($token) {
        $stmt = $db->prepare(
            'SELECT u.* FROM auth_tokens t
             JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = ? AND t.expires_at > NOW()'
        );
        $stmt->execute([hash('sha256', $token)]);
        $user = $stmt->fetch();
        if ($user) {
            return $user;
        }
    }
    if ($required) {
        fail('Connexion requise pour cette action.', 401);
    }
    return null;
}

function clamp_int($value, int $min = 0, int $max = 20000): int
{
    $n = (int) $value;
    return max($min, min($max, $n));
}

/** "07:30" -> minutes depuis minuit */
function minutes_from_time(?string $time): ?int
{
    if (!$time || !preg_match('/^(\d{1,2}):(\d{2})/', $time, $m)) {
        return null;
    }
    return ((int) $m[1]) * 60 + (int) $m[2];
}

function session_row(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'userId' => (int) $row['user_id'],
        'waterman' => $row['waterman'],
        'city' => $row['city'],
        'spot' => $row['spot'],
        'lat' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
        'lon' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
        'date' => $row['session_date'],
        'startTime' => substr((string) $row['start_time'], 0, 5),
        'endTime' => $row['end_time'] ? substr((string) $row['end_time'], 0, 5) : null,
        'durationMinutes' => (int) $row['duration_minutes'],
        'swimmers' => (int) $row['swimmers'],
        'waterUsers' => (int) $row['water_users'],
        'boatsFishing' => (int) $row['boats_fishing'],
        'boatsLeisure' => (int) $row['boats_leisure'],
        'boatsSailing' => (int) $row['boats_sailing'],
        'trashCollected' => (int) ($row['trash_collected'] ?? 0),
        'rating' => isset($row['rating']) && $row['rating'] !== null ? (int) $row['rating'] : null,
        'products' => json_decode((string) ($row['products'] ?? '[]'), true) ?: [],
        'productsOther' => $row['products_other'],
        'pollutionVisible' => (bool) $row['pollution_visible'],
        'pollutionTypes' => json_decode((string) ($row['pollution_types'] ?? '[]'), true) ?: [],
        'pollutionNotes' => $row['pollution_notes'],
        'notes' => $row['notes'],
        'createdAt' => $row['created_at'],
    ];
}

$route = $_GET['route'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

try {
    $db = db($config);
} catch (Throwable $e) {
    error_log('zahlouk db: ' . $e->getMessage());
    fail('Service momentanément indisponible. Réessaie dans un instant.', 503);
}

try {
    switch ($method . ' ' . $route) {
        case 'POST register': {
            $in = body();
            $name = trim((string) ($in['name'] ?? ''));
            $email = strtolower(trim((string) ($in['email'] ?? '')));
            $password = (string) ($in['password'] ?? '');
            $city = trim((string) ($in['city'] ?? ''));

            if (mb_strlen($name) < 2) {
                fail('Indique un nom de waterman (2 caractères minimum).');
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                fail('Adresse e-mail invalide.');
            }
            if (strlen($password) < 6) {
                fail('Mot de passe : 6 caractères minimum.');
            }

            $exists = $db->prepare('SELECT id FROM users WHERE email = ?');
            $exists->execute([$email]);
            if ($exists->fetch()) {
                fail('Un compte existe déjà avec cet e-mail.', 409);
            }

            // Le tout premier compte créé est le compte Surfrider (accès aux statistiques).
            $role = ((int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn()) === 0 ? 'surfrider' : 'surfeur';

            $stmt = $db->prepare(
                'INSERT INTO users (name, email, password_hash, role, city) VALUES (?, ?, ?, ?, ?)'
            );
            $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $role, $city ?: null]);
            $id = (int) $db->lastInsertId();

            $fresh = $db->prepare('SELECT * FROM users WHERE id = ?');
            $fresh->execute([$id]);
            $user = $fresh->fetch();

            out([
                'token' => issue_token($db, $id, (int) $config['token_days']),
                'user' => public_user($user),
            ], 201);
        }

        case 'POST login': {
            $in = body();
            $email = strtolower(trim((string) ($in['email'] ?? '')));
            $password = (string) ($in['password'] ?? '');

            $stmt = $db->prepare('SELECT * FROM users WHERE email = ?');
            $stmt->execute([$email]);
            $user = $stmt->fetch();

            if (!$user || !password_verify($password, $user['password_hash'])) {
                fail('E-mail ou mot de passe incorrect.', 401);
            }

            out([
                'token' => issue_token($db, (int) $user['id'], (int) $config['token_days']),
                'user' => public_user($user),
            ]);
        }

        case 'POST logout': {
            $token = bearer_token();
            if ($token) {
                $stmt = $db->prepare('DELETE FROM auth_tokens WHERE token_hash = ?');
                $stmt->execute([hash('sha256', $token)]);
            }
            out(['ok' => true]);
        }

        case 'GET me': {
            $user = current_user($db);
            out(['user' => public_user($user)]);
        }

        case 'POST profile': {
            $user = current_user($db);
            $in = body();

            $name = trim((string) ($in['name'] ?? $user['name']));
            $email = strtolower(trim((string) ($in['email'] ?? $user['email'])));
            $city = trim((string) ($in['city'] ?? ''));
            $homeSpot = trim((string) ($in['homeSpot'] ?? ''));
            $homeCity = trim((string) ($in['homeCity'] ?? ''));
            $bio = trim((string) ($in['bio'] ?? ''));
            $homeLat = isset($in['homeLat']) && $in['homeLat'] !== '' ? (float) $in['homeLat'] : null;
            $homeLon = isset($in['homeLon']) && $in['homeLon'] !== '' ? (float) $in['homeLon'] : null;

            if (mb_strlen($name) < 2) {
                fail('Indique un nom de waterman (2 caractères minimum).');
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                fail('Adresse e-mail invalide.');
            }
            if (mb_strlen($bio) > 500) {
                fail('La bio est limitée à 500 caractères.');
            }

            $taken = $db->prepare('SELECT id FROM users WHERE email = ? AND id <> ?');
            $taken->execute([$email, $user['id']]);
            if ($taken->fetch()) {
                fail('Cet e-mail est déjà utilisé par un autre compte.', 409);
            }

            $sql = 'UPDATE users SET name = ?, email = ?, city = ?, home_spot = ?, home_city = ?, home_lat = ?, home_lon = ?, bio = ?';
            $params = [
                $name,
                $email,
                $city !== '' ? $city : null,
                $homeSpot !== '' ? $homeSpot : null,
                $homeCity !== '' ? $homeCity : null,
                $homeLat,
                $homeLon,
                $bio !== '' ? $bio : null,
            ];

            $newPassword = (string) ($in['newPassword'] ?? '');
            if ($newPassword !== '') {
                if (strlen($newPassword) < 6) {
                    fail('Nouveau mot de passe : 6 caractères minimum.');
                }
                if (!password_verify((string) ($in['currentPassword'] ?? ''), $user['password_hash'])) {
                    fail('Mot de passe actuel incorrect.', 403);
                }
                $sql .= ', password_hash = ?';
                $params[] = password_hash($newPassword, PASSWORD_DEFAULT);
            }

            $sql .= ' WHERE id = ?';
            $params[] = $user['id'];
            $db->prepare($sql)->execute($params);

            $fresh = $db->prepare('SELECT * FROM users WHERE id = ?');
            $fresh->execute([$user['id']]);
            out(['user' => public_user($fresh->fetch())]);
        }

        case 'GET sessions': {
            $user = current_user($db);
            $all = $user['role'] === 'surfrider' && ($_GET['scope'] ?? 'mine') === 'all';

            $sql = 'SELECT s.*, u.name AS user_name, u.email AS user_email FROM surf_sessions s
                    JOIN users u ON u.id = s.user_id';
            $params = [];
            if (!$all) {
                $sql .= ' WHERE s.user_id = ?';
                $params[] = $user['id'];
            }
            $sql .= ' ORDER BY s.session_date DESC, s.start_time DESC LIMIT 300';

            $stmt = $db->prepare($sql);
            $stmt->execute($params);
            $rows = array_map('session_row', $stmt->fetchAll());
            out(['sessions' => $rows]);
        }

        case 'POST sessions': {
            $user = current_user($db);
            $in = body();

            $spot = trim((string) ($in['spot'] ?? ''));
            $city = trim((string) ($in['city'] ?? ''));
            $date = (string) ($in['date'] ?? '');
            $start = (string) ($in['startTime'] ?? '');
            $end = (string) ($in['endTime'] ?? '') ?: null;

            if ($spot === '' || $city === '') {
                fail('Spot et ville sont obligatoires.');
            }
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                fail('Date de session invalide.');
            }
            $startMin = minutes_from_time($start);
            if ($startMin === null) {
                fail('Heure de début invalide.');
            }
            $endMin = minutes_from_time($end);
            if ($endMin !== null && $endMin < $startMin) {
                $endMin += 24 * 60; // session qui passe minuit
            }
            $duration = (int) ($in['durationMinutes'] ?? 0);
            if ($endMin !== null) {
                $duration = $endMin - $startMin;
            }
            $duration = clamp_int($duration, 0, 1440);

            $products = array_values(array_filter((array) ($in['products'] ?? []), 'is_string'));
            $pollutionTypes = array_values(array_filter((array) ($in['pollutionTypes'] ?? []), 'is_string'));

            $stmt = $db->prepare(
                'INSERT INTO surf_sessions
                 (user_id, waterman, city, spot, latitude, longitude, session_date, start_time, end_time,
                  duration_minutes, swimmers, water_users, boats_fishing, boats_leisure, boats_sailing,
                  products, products_other, pollution_visible, pollution_types, pollution_notes, notes,
                  trash_collected, rating)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
            );
            $stmt->execute([
                $user['id'],
                trim((string) ($in['waterman'] ?? $user['name'])) ?: $user['name'],
                $city,
                $spot,
                isset($in['lat']) && $in['lat'] !== '' ? (float) $in['lat'] : null,
                isset($in['lon']) && $in['lon'] !== '' ? (float) $in['lon'] : null,
                $date,
                $start . (strlen($start) === 5 ? ':00' : ''),
                $end ? $end . (strlen($end) === 5 ? ':00' : '') : null,
                $duration,
                clamp_int($in['swimmers'] ?? 0, 0, 9999),
                clamp_int($in['waterUsers'] ?? 0, 0, 9999),
                clamp_int($in['boatsFishing'] ?? 0, 0, 999),
                clamp_int($in['boatsLeisure'] ?? 0, 0, 999),
                clamp_int($in['boatsSailing'] ?? 0, 0, 999),
                json_encode($products, JSON_UNESCAPED_UNICODE),
                trim((string) ($in['productsOther'] ?? '')) ?: null,
                !empty($in['pollutionVisible']) ? 1 : 0,
                json_encode($pollutionTypes, JSON_UNESCAPED_UNICODE),
                trim((string) ($in['pollutionNotes'] ?? '')) ?: null,
                trim((string) ($in['notes'] ?? '')) ?: null,
                clamp_int($in['trashCollected'] ?? 0, 0, 9999),
                isset($in['rating']) && $in['rating'] !== '' ? clamp_int($in['rating'], 1, 5) : null,
            ]);

            $newId = (int) $db->lastInsertId();
            // Ocean Quest: reward for completing a valid surf session
            try {
                $w = $db->prepare('SELECT user_id FROM ocean_wallets WHERE user_id = ?');
                $w->execute([$user['id']]);
                if (!$w->fetch()) {
                    $db->prepare('INSERT INTO ocean_wallets (user_id, coins, level, spins) VALUES (?,?,1,1)')->execute([$user['id'], 0]);
                    $db->prepare('UPDATE ocean_wallets SET coins = coins + 20 WHERE user_id = ?')->execute([$user['id']]);
                } else {
                    $db->prepare('UPDATE ocean_wallets SET coins = coins + 20, spins = spins + 1 WHERE user_id = ?')->execute([$user['id']]);
                }
                if (!$w->fetch()) {
                    // already inserted above; add transaction
                }
                $db->prepare('INSERT INTO ocean_transactions (user_id, amount, reason) VALUES (?,?,?)')->execute([$user['id'], 20, 'Session de surf complétée']);
                $db->exec('UPDATE community_jackpot SET progress = progress + 1 WHERE status = "active"');
            } catch (Throwable $e) {
                // do not break session creation
            }
            $fresh = $db->prepare('SELECT * FROM surf_sessions WHERE id = ?');
            $fresh->execute([$newId]);
            out(['session' => session_row($fresh->fetch())], 201);
        }

        case 'DELETE sessions': {
            $user = current_user($db);
            $id = (int) ($_GET['id'] ?? 0);
            if ($id <= 0) {
                fail('Session inconnue.');
            }
            $stmt = $db->prepare('DELETE FROM surf_sessions WHERE id = ? AND user_id = ?');
            $stmt->execute([$id, $user['id']]);
            if ($stmt->rowCount() === 0) {
                fail('Session introuvable.', 404);
            }
            out(['ok' => true]);
        }

        case 'GET stats': {
            $user = current_user($db);
            if ($user['role'] !== 'surfrider') {
                fail('Espace réservé aux comptes Surfrider.', 403);
            }

            $totals = $db->query(
                'SELECT COUNT(*) AS sessions,
                        COUNT(DISTINCT user_id) AS surfers,
                        COALESCE(AVG(NULLIF(duration_minutes,0)),0) AS avg_duration,
                        COALESCE(SUM(duration_minutes),0) AS total_minutes,
                        COALESCE(SUM(pollution_visible),0) AS polluted
                 FROM surf_sessions'
            )->fetch();

            $spots = $db->query(
                'SELECT spot, city, COUNT(*) AS total, COALESCE(AVG(NULLIF(duration_minutes,0)),0) AS avg_duration
                 FROM surf_sessions GROUP BY spot, city ORDER BY total DESC LIMIT 6'
            )->fetchAll();

            $products = [];
            $pollution = [];
            foreach ($db->query('SELECT products, pollution_types FROM surf_sessions')->fetchAll() as $row) {
                foreach (json_decode((string) $row['products'], true) ?: [] as $p) {
                    $products[$p] = ($products[$p] ?? 0) + 1;
                }
                foreach (json_decode((string) $row['pollution_types'], true) ?: [] as $p) {
                    $pollution[$p] = ($pollution[$p] ?? 0) + 1;
                }
            }
            arsort($products);
            arsort($pollution);

            out([
                'totals' => [
                    'sessions' => (int) $totals['sessions'],
                    'surfers' => (int) $totals['surfers'],
                    'avgDuration' => round((float) $totals['avg_duration']),
                    'totalHours' => round(((int) $totals['total_minutes']) / 60, 1),
                    'polluted' => (int) $totals['polluted'],
                ],
                'spots' => array_map(fn ($s) => [
                    'spot' => $s['spot'],
                    'city' => $s['city'],
                    'total' => (int) $s['total'],
                    'avgDuration' => round((float) $s['avg_duration']),
                ], $spots),
                'products' => array_map(fn ($k, $v) => ['key' => $k, 'total' => $v], array_keys($products), $products),
                'pollution' => array_map(fn ($k, $v) => ['key' => $k, 'total' => $v], array_keys($pollution), $pollution),
            ]);
        }

        case 'GET export': {
            $user = current_user($db);
            if ($user['role'] !== 'surfrider') {
                fail('Export réservé aux comptes Surfrider.', 403);
            }
            $rows = $db->query(
                'SELECT s.*, u.email AS user_email FROM surf_sessions s
                 JOIN users u ON u.id = s.user_id
                 ORDER BY s.session_date DESC'
            )->fetchAll();

            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="zahlouk-sessions.csv"');
            $fh = fopen('php://output', 'w');
            fprintf($fh, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($fh, [
                'id', 'email', 'waterman', 'ville', 'spot', 'date', 'debut', 'fin', 'duree_min',
                'baigneurs', 'pratiquants', 'bateaux_peche', 'bateaux_loisir', 'bateaux_voiles',
                'produits', 'pollution_visible', 'types_pollution', 'notes_pollution', 'notes',
                'dechets_ramasses',
            ]);
            foreach ($rows as $r) {
                fputcsv($fh, [
                    $r['id'], $r['user_email'], $r['waterman'], $r['city'], $r['spot'], $r['session_date'],
                    substr((string) $r['start_time'], 0, 5),
                    $r['end_time'] ? substr((string) $r['end_time'], 0, 5) : '',
                    $r['duration_minutes'], $r['swimmers'], $r['water_users'], $r['boats_fishing'],
                    $r['boats_leisure'], $r['boats_sailing'],
                    implode('|', json_decode((string) $r['products'], true) ?: []),
                    $r['pollution_visible'], implode('|', json_decode((string) $r['pollution_types'], true) ?: []),
                    $r['pollution_notes'], $r['notes'], $r['trash_collected'] ?? 0,
                ]);
            }
            fclose($fh);
            exit;
        }

        case 'GET spots': {
            $rows = $db->query(
                'SELECT spot, city,
                        MAX(latitude) AS lat, MAX(longitude) AS lon,
                        COUNT(*) AS reports,
                        COUNT(DISTINCT user_id) AS surfers,
                        ROUND(AVG(rating), 1) AS avg_rating,
                        COALESCE(SUM(pollution_visible), 0) AS polluted,
                        COALESCE(ROUND(AVG(NULLIF(duration_minutes, 0))), 0) AS avg_duration,
                        MAX(session_date) AS last_date
                 FROM surf_sessions
                 GROUP BY spot, city
                 ORDER BY reports DESC, last_date DESC
                 LIMIT 200'
            )->fetchAll();

            out(['spots' => array_map(fn ($s) => [
                'name' => $s['spot'],
                'city' => $s['city'],
                'lat' => $s['lat'] !== null ? (float) $s['lat'] : null,
                'lon' => $s['lon'] !== null ? (float) $s['lon'] : null,
                'reports' => (int) $s['reports'],
                'surfers' => (int) $s['surfers'],
                'avgRating' => $s['avg_rating'] !== null ? (float) $s['avg_rating'] : null,
                'polluted' => (int) $s['polluted'],
                'avgDuration' => (int) $s['avg_duration'],
                'lastDate' => $s['last_date'],
            ], $rows)]);
        }

        case 'GET spot': {
            $name = trim((string) ($_GET['name'] ?? ''));
            if ($name === '') {
                fail('Spot manquant.');
            }

            $stmt = $db->prepare(
                'SELECT s.id, s.waterman, s.city, s.spot, s.session_date, s.start_time, s.end_time,
                        s.duration_minutes, s.rating, s.swimmers, s.water_users, s.trash_collected,
                        s.pollution_visible, s.pollution_types, s.pollution_notes, s.notes
                 FROM surf_sessions s
                 WHERE s.spot = ?
                 ORDER BY s.session_date DESC, s.start_time DESC
                 LIMIT 40'
            );
            $stmt->execute([$name]);
            $rows = $stmt->fetchAll();

            $reports = array_map(fn ($r) => [
                'id' => (int) $r['id'],
                'waterman' => $r['waterman'],
                'city' => $r['city'],
                'date' => $r['session_date'],
                'startTime' => substr((string) $r['start_time'], 0, 5),
                'endTime' => $r['end_time'] ? substr((string) $r['end_time'], 0, 5) : null,
                'durationMinutes' => (int) $r['duration_minutes'],
                'rating' => $r['rating'] !== null ? (int) $r['rating'] : null,
                'swimmers' => (int) $r['swimmers'],
                'waterUsers' => (int) $r['water_users'],
                'trashCollected' => (int) ($r['trash_collected'] ?? 0),
                'pollutionVisible' => (bool) $r['pollution_visible'],
                'pollutionTypes' => json_decode((string) ($r['pollution_types'] ?? '[]'), true) ?: [],
                'pollutionNotes' => $r['pollution_notes'],
                'notes' => $r['notes'],
            ], $rows);

            out(['spot' => $name, 'reports' => $reports]);
        }

        // ---- Ocean Quest routes ----
        case 'GET ocean/status': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            // ensure wallet
            $w = $db->prepare('SELECT * FROM ocean_wallets WHERE user_id = ?');
            $w->execute([$uid]);
            $wallet = $w->fetch();
            if (!$wallet) {
                $db->prepare('INSERT INTO ocean_wallets (user_id, coins, level, spins) VALUES (?,?,1,0)')->execute([$uid, 0]);
                $w->execute([$uid]);
                $wallet = $w->fetch();
            }
            $cardsCount = (int) $db->prepare('SELECT COUNT(*) FROM user_cards WHERE user_id = ?')->execute([$uid]) ? 0 : 0;
            $stmt = $db->prepare('SELECT COUNT(*) FROM user_cards WHERE user_id = ?');
            $stmt->execute([$uid]);
            $cardsCount = (int) $stmt->fetchColumn();
            $chStmt = $db->prepare("SELECT COUNT(*) FROM user_challenges WHERE user_id = ? AND status = 'completed'");
            $chStmt->execute([$uid]);
            $completedChallenges = (int) $chStmt->fetchColumn();
            $sessionsCount = (int) $db->prepare('SELECT COUNT(*) FROM surf_sessions WHERE user_id = ?')->execute([$uid]) ? 0 : 0;
            $sc = $db->prepare('SELECT COUNT(*) FROM surf_sessions WHERE user_id = ?');
            $sc->execute([$uid]);
            $sessionsCount = (int) $sc->fetchColumn();
            $level = (int) $wallet['level'];
            // auto level up by sessions
            $newLevel = max(1, (int) floor($sessionsCount / 5) + 1);
            if ($newLevel > $level) {
                $db->prepare('UPDATE ocean_wallets SET level = ? WHERE user_id = ?')->execute([$newLevel, $uid]);
                $level = $newLevel;
            }
            $jp = $db->query('SELECT * FROM community_jackpot WHERE status = "active" ORDER BY id DESC LIMIT 1')->fetch();
            out([
                'coins' => (int) $wallet['coins'],
                'level' => $level,
                'spins' => (int) $wallet['spins'],
                'cards' => $cardsCount,
                'completedChallenges' => $completedChallenges,
                'sessions' => $sessionsCount,
                'jackpot' => $jp ? [
                    'id' => (int) $jp['id'],
                    'name' => $jp['name'],
                    'target' => (int) $jp['target'],
                    'progress' => (int) $jp['progress'],
                    'percent' => $jp['target'] > 0 ? round(((int) $jp['progress'] / (int) $jp['target']) * 100, 1) : 0,
                ] : null,
            ]);
        }

        case 'GET ocean/transactions': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $stmt = $db->prepare('SELECT amount, reason, created_at FROM ocean_transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50');
            $stmt->execute([$uid]);
            out(['transactions' => $stmt->fetchAll()]);
        }

        case 'GET ocean/cards': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $cards = $db->query('SELECT * FROM ocean_cards ORDER BY id')->fetchAll();
            $uc = $db->prepare('SELECT card_id, quantity FROM user_cards WHERE user_id = ?');
            $uc->execute([$uid]);
            $owned = [];
            foreach ($uc->fetchAll() as $r) $owned[(int) $r['card_id']] = (int) $r['quantity'];
            $out = [];
            foreach ($cards as $c) {
                $out[] = [
                    'id' => (int) $c['id'],
                    'name' => $c['name'],
                    'rarity' => $c['rarity'],
                    'category' => $c['category'],
                    'description' => $c['description'],
                    'fact' => $c['fact'],
                    'importance' => $c['importance'],
                    'image' => $c['image_url'],
                    'owned' => $owned[(int) $c['id']] ?? 0,
                ];
            }
            out(['cards' => $out]);
        }

        case 'POST ocean/spin': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            // ensure wallet
            $w = $db->prepare('SELECT * FROM ocean_wallets WHERE user_id = ?');
            $w->execute([$uid]);
            $wallet = $w->fetch();
            if (!$wallet) {
                $db->prepare('INSERT INTO ocean_wallets (user_id, coins, level, spins) VALUES (?,?,1,0)')->execute([$uid, 0]);
                $w->execute([$uid]);
                $wallet = $w->fetch();
            }
            if ((int) $wallet['spins'] <= 0) {
                fail('Aucun spin disponible.', 403);
            }
            // server-side random selection
            $roll = random_int(1, 100);
            if ($roll <= 28) $reward = ['key' => 'coins_10', 'label' => '10 Ocean Coins', 'coins' => 10];
            elseif ($roll <= 48) $reward = ['key' => 'coins_20', 'label' => '20 Ocean Coins', 'coins' => 20];
            elseif ($roll <= 62) $reward = ['key' => 'coins_30', 'label' => '30 Ocean Coins', 'coins' => 30];
            elseif ($roll <= 72) $reward = ['key' => 'coins_50', 'label' => '50 Ocean Coins', 'coins' => 50];
            elseif ($roll <= 78) $reward = ['key' => 'coins_100', 'label' => '100 Ocean Coins', 'coins' => 100];
            elseif ($roll <= 88) $reward = ['key' => 'card_common', 'label' => 'Carte océan commune', 'coins' => 0, 'rarity' => 'COMMON'];
            elseif ($roll <= 94) $reward = ['key' => 'card_rare', 'label' => 'Carte océan rare', 'coins' => 0, 'rarity' => 'RARE'];
            else $reward = ['key' => 'eco_challenge', 'label' => 'Défi éco spécial', 'coins' => 0, 'challenge' => true];

            // decrement spin
            $db->prepare('UPDATE ocean_wallets SET spins = spins - 1 WHERE user_id = ?')->execute([$uid]);

            // apply reward
            if (!empty($reward['coins'])) {
                $db->prepare('UPDATE ocean_wallets SET coins = coins + ? WHERE user_id = ?')->execute([$reward['coins'], $uid]);
                $db->prepare('INSERT INTO ocean_transactions (user_id, amount, reason) VALUES (?,?,?)')->execute([$uid, $reward['coins'], 'Roulette: ' . $reward['label']]);
            }
            if (isset($reward['rarity'])) {
                // pick a random card of that rarity or higher
                $rarity = $reward['rarity'];
                $pool = $db->prepare('SELECT id, name, rarity FROM ocean_cards WHERE rarity = ? ORDER BY RAND() LIMIT 1');
                $pool->execute([$rarity]);
                $card = $pool->fetch();
                if (!$card && $rarity === 'RARE') {
                    $pool = $db->query('SELECT id, name, rarity FROM ocean_cards WHERE rarity IN ("RARE","EPIC","LEGENDARY") ORDER BY RAND() LIMIT 1');
                    $card = $pool->fetch();
                }
                if ($card) {
                    $db->prepare('INSERT INTO user_cards (user_id, card_id, quantity) VALUES (?,?,1) ON DUPLICATE KEY UPDATE quantity = quantity + 1')->execute([$uid, (int) $card['id']]);
                    $reward['card'] = ['id' => (int) $card['id'], 'name' => $card['name'], 'rarity' => $card['rarity']];
                }
            }
            if (!empty($reward['challenge'])) {
                // assign a random active challenge to user if not already active
                $ch = $db->query('SELECT id, title FROM eco_challenges WHERE active = 1 ORDER BY RAND() LIMIT 1')->fetch();
                if ($ch) {
                    $db->prepare('INSERT INTO user_challenges (user_id, challenge_id, status) VALUES (?,?, "active")')->execute([$uid, (int) $ch['id']]);
                    $reward['challenge'] = ['id' => (int) $ch['id'], 'title' => $ch['title']];
                }
            }
            $db->prepare('INSERT INTO wheel_spins (user_id, reward_key, reward_label) VALUES (?,?,?)')->execute([$uid, $reward['key'], $reward['label']]);
            // refresh wallet
            $w->execute([$uid]);
            $wallet = $w->fetch();
            out(['reward' => $reward, 'coins' => (int) $wallet['coins'], 'spins' => (int) $wallet['spins']]);
        }

        case 'GET ocean/challenges': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $chs = $db->query('SELECT * FROM eco_challenges WHERE active = 1 ORDER BY id')->fetchAll();
            $uc = $db->prepare('SELECT challenge_id, status FROM user_challenges WHERE user_id = ?');
            $uc->execute([$uid]);
            $progress = [];
            foreach ($uc->fetchAll() as $r) $progress[(int) $r['challenge_id']] = $r['status'];
            $out = [];
            foreach ($chs as $c) {
                $out[] = [
                    'id' => (int) $c['id'],
                    'title' => $c['title'],
                    'description' => $c['description'],
                    'difficulty' => $c['difficulty'],
                    'minutes' => (int) $c['minutes'],
                    'objective' => $c['objective'],
                    'criteria' => $c['criteria'],
                    'reward' => (int) $c['reward_coins'],
                    'status' => $progress[(int) $c['id']] ?? 'available',
                ];
            }
            out(['challenges' => $out]);
        }

        case 'POST ocean/challenges/start': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $in = body();
            $cid = (int) ($in['challengeId'] ?? 0);
            if ($cid <= 0) fail('Défi inconnu.');
            // prevent duplicate active
            $dup = $db->prepare("SELECT id FROM user_challenges WHERE user_id = ? AND challenge_id = ? AND status = 'active'");
            $dup->execute([$uid, $cid]);
            if ($dup->fetch()) fail('Défi déjà en cours.');
            $db->prepare('INSERT INTO user_challenges (user_id, challenge_id, status) VALUES (?,?, "active")')->execute([$uid, $cid]);
            out(['ok' => true]);
        }

        case 'POST ocean/challenges/complete': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $in = body();
            $cid = (int) ($in['challengeId'] ?? 0);
            if ($cid <= 0) fail('Défi inconnu.');
            $stmt = $db->prepare("SELECT uc.id, ec.reward_coins FROM user_challenges uc JOIN eco_challenges ec ON ec.id = uc.challenge_id WHERE uc.user_id = ? AND uc.challenge_id = ? AND uc.status = 'active' LIMIT 1");
            $stmt->execute([$uid, $cid]);
            $row = $stmt->fetch();
            if (!$row) fail('Aucun défi actif à valider.', 404);
            $db->prepare("UPDATE user_challenges SET status = 'completed', completed_at = NOW() WHERE id = ?")->execute([(int) $row['id']]);
            $reward = (int) $row['reward_coins'];
            // ensure wallet
            $w = $db->prepare('SELECT user_id FROM ocean_wallets WHERE user_id = ?');
            $w->execute([$uid]);
            if (!$w->fetch()) $db->prepare('INSERT INTO ocean_wallets (user_id, coins, level, spins) VALUES (?,?,1,0)')->execute([$uid, 0]);
            $db->prepare('UPDATE ocean_wallets SET coins = coins + ? WHERE user_id = ?')->execute([$reward, $uid]);
            $db->prepare('INSERT INTO ocean_transactions (user_id, amount, reason) VALUES (?,?,?)')->execute([$uid, $reward, 'Défi éco complété']);
            // jackpot progress
            $db->exec('UPDATE community_jackpot SET progress = progress + 1 WHERE status = "active"');
            $w2 = $db->prepare('SELECT coins FROM ocean_wallets WHERE user_id = ?');
            $w2->execute([$uid]);
            out(['ok' => true, 'reward' => $reward, 'coins' => (int) $w2->fetchColumn()]);
        }

        case 'GET ocean/jackpot': {
            current_user($db);
            $jp = $db->query('SELECT * FROM community_jackpot WHERE status = "active" ORDER BY id DESC LIMIT 1')->fetch();
            if (!$jp) { out(['jackpot' => null]); }
            out(['jackpot' => [
                'id' => (int) $jp['id'],
                'name' => $jp['name'],
                'target' => (int) $jp['target'],
                'progress' => (int) $jp['progress'],
                'percent' => $jp['target'] > 0 ? round(((int) $jp['progress'] / (int) $jp['target']) * 100, 1) : 0,
                'remaining' => max(0, (int) $jp['target'] - (int) $jp['progress']),
            ]]);
        }

        case 'GET ocean/quiz': {
            current_user($db);
            // fallback questions (clearly labeled; AI if key configured)
            $aiKey = getenv('OPENAI_API_KEY') ?: ($config['openai_api_key'] ?? '');
            $ai = false;
            $questions = [
                ['q' => 'Quel pourcentage de la vie marine vit sur les récifs coralliens ?', 'options' => ['10%', '25%', '50%', '75%'], 'answer' => 1, 'fact' => 'Les récifs coralliens abritent environ 25% des espèces marines.'],
                ['q' => 'Combien de temps met un plastique à se décomposer ?', 'options' => ['10 ans', '50 ans', '450 ans', '1000 ans'], 'answer' => 2, 'fact' => 'Un objet en plastique peut mettre jusqu\'à 450 ans à se décomposer.'],
                ['q' => 'Quel animal est le plus grand de la Terre ?', 'options' => ['Requin baleine', 'Baleine bleue', 'Calmar géant', 'Orque'], 'answer' => 1, 'fact' => 'La baleine bleue peut mesurer jusqu\'à 30 mètres.'],
                ['q' => 'L\'océan produit quel pourcentage de notre oxygène ?', 'options' => ['20%', '30%', '50%', '70%'], 'answer' => 2, 'fact' => 'Le phytoplancton produit plus de 50% de l\'oxygène terrestre.'],
                ['q' => 'Quelle est la principale cause du blanchissement des coraux ?', 'options' => ['La pollution plastique', 'Le réchauffement de l\'eau', 'La surpêche', 'Le bruit'], 'answer' => 1, 'fact' => 'Le réchauffement des eaux provoque le blanchissement des coraux.'],
            ];
            if ($aiKey) {
                // attempt AI generation; fallback on failure
                $payload = [
                    'model' => 'gpt-4o-mini',
                    'messages' => [
                        ['role' => 'system', 'content' => 'Tu es un générateur de quiz éducatif sur l\'océan. Réponds uniquement en JSON: {"questions":[{"q":"...","options":["a","b","c","d"],"answer":0,"fact":"..."}]} avec 5 questions.'],
                        ['role' => 'user', 'content' => 'Génère 5 questions à choix multiples sur la pollution marine, la biodiversité et la conservation.'],
                    ],
                    'temperature' => 0.7,
                ];
                $ch = curl_init('https://api.openai.com/v1/chat/completions');
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                curl_setopt($ch, CURLOPT_POST, true);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'Authorization: Bearer ' . $aiKey]);
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
                curl_setopt($ch, CURLOPT_TIMEOUT, 15);
                $res = curl_exec($ch);
                $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                curl_close($ch);
                if ($code === 200 && $res) {
                    $data = json_decode($res, true);
                    $content = $data['choices'][0]['message']['content'] ?? '';
                    // strip code fences
                    $content = preg_replace('/^```json\s*|```\s*$/', '', trim($content));
                    $parsed = json_decode($content, true);
                    if (is_array($parsed['questions']) && count($parsed['questions']) >= 3) {
                        $questions = $parsed['questions'];
                        $ai = true;
                    }
                }
            }
            out(['questions' => $questions, 'ai' => $ai, 'aiKeyConfigured' => (bool) $aiKey]);
        }

        case 'POST ocean/quiz/submit': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            $in = body();
            $score = (int) ($in['score'] ?? 0);
            $total = (int) ($in['total'] ?? 0);
            $reward = 0;
            if ($total > 0 && $score >= (int) ceil($total * 0.6)) {
                $reward = 10;
            }
            $db->prepare('INSERT INTO quiz_results (user_id, score, total, reward_coins) VALUES (?,?,?,?)')->execute([$uid, $score, $total, $reward]);
            if ($reward > 0) {
                $w = $db->prepare('SELECT user_id FROM ocean_wallets WHERE user_id = ?');
                $w->execute([$uid]);
                if (!$w->fetch()) $db->prepare('INSERT INTO ocean_wallets (user_id, coins, level, spins) VALUES (?,?,1,0)')->execute([$uid, 0]);
                $db->prepare('UPDATE ocean_wallets SET coins = coins + ? WHERE user_id = ?')->execute([$reward, $uid]);
                $db->prepare('INSERT INTO ocean_transactions (user_id, amount, reason) VALUES (?,?,?)')->execute([$uid, $reward, 'Quiz océan réussi']);
            }
            $w2 = $db->prepare('SELECT coins FROM ocean_wallets WHERE user_id = ?');
            $w2->execute([$uid]);
            out(['ok' => true, 'reward' => $reward, 'coins' => (int) $w2->fetchColumn()]);
        }

        case 'POST ocean/ai/recommend': {
            $user = current_user($db);
            $uid = (int) $user['id'];
            // gather user data
            $sc = $db->prepare('SELECT spot, COUNT(*) c FROM surf_sessions WHERE user_id = ? GROUP BY spot ORDER BY c DESC LIMIT 3');
            $sc->execute([$uid]);
            $topSpots = $sc->fetchAll();
            $sessCount = (int) $db->prepare('SELECT COUNT(*) FROM surf_sessions WHERE user_id = ?')->execute([$uid]) ? 0 : 0;
            $sc2 = $db->prepare('SELECT COUNT(*) FROM surf_sessions WHERE user_id = ?');
            $sc2->execute([$uid]);
            $sessCount = (int) $sc2->fetchColumn();
            $cardsCount = (int) $db->prepare('SELECT COUNT(*) FROM user_cards WHERE user_id = ?')->execute([$uid]) ? 0 : 0;
            $cc = $db->prepare('SELECT COUNT(*) FROM user_cards WHERE user_id = ?');
            $cc->execute([$uid]);
            $cardsCount = (int) $cc->fetchColumn();

            $aiKey = getenv('OPENAI_API_KEY') ?: ($config['openai_api_key'] ?? '');
            $ai = false;
            $recommendation = null;
            if ($aiKey) {
                $summary = "Utilisateur: {$user['name']}. Sessions: {$sessCount}. Spots fréquents: " . implode(', ', array_map(fn($r)=>$r['spot'], $topSpots)) . ". Cartes collectées: {$cardsCount}.";
                $payload = [
                    'model' => 'gpt-4o-mini',
                    'messages' => [
                        ['role' => 'system', 'content' => 'Tu es Ocean Quest AI, assistant éducatif océan. Réponds en JSON: {"title":"...","description":"...","difficulty":"easy|medium|hard","minutes":5,"objective":"...","criteria":"...","reward":15,"reason":"..."}.'],
                        ['role' => 'user', 'content' => $summary],
                    ],
                    'temperature' => 0.7,
                ];
                $ch = curl_init('https://api.openai.com/v1/chat/completions');
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                curl_setopt($ch, CURLOPT_POST, true);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'Authorization: Bearer ' . $aiKey]);
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
                curl_setopt($ch, CURLOPT_TIMEOUT, 15);
                $res = curl_exec($ch);
                $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                curl_close($ch);
                if ($code === 200 && $res) {
                    $data = json_decode($res, true);
                    $content = $data['choices'][0]['message']['content'] ?? '';
                    $content = preg_replace('/^```json\s*|```\s*$/', '', trim($content));
                    $parsed = json_decode($content, true);
                    if (is_array($parsed) && isset($parsed['title'])) {
                        $recommendation = $parsed;
                        $ai = true;
                    }
                }
            }
            if (!$recommendation) {
                // fallback algorithm (clearly labeled)
                $spotName = $topSpots[0]['spot'] ?? 'ton spot favori';
                $recommendation = [
                    'title' => "Défi océan pour {$spotName}",
                    'description' => "Tu surfs souvent à {$spotName}. Observe la pollution locale et documente-la.",
                    'difficulty' => $sessCount > 10 ? 'hard' : ($sessCount > 4 ? 'medium' : 'easy'),
                    'minutes' => 10,
                    'objective' => 'Sensibilisation à la pollution locale',
                    'criteria' => 'Publier un rapport avec observation de pollution',
                    'reward' => 15,
                    'reason' => 'Basé sur ta fréquence de surf et ton spot favori (algorithme de repli, pas d\'IA).',
                ];
            }
            out(['recommendation' => $recommendation, 'ai' => $ai, 'aiKeyConfigured' => (bool) $aiKey]);
        }

        case 'GET health': {
            out(['ok' => true]);
        }

        default:
            fail('Route inconnue : ' . $method . ' ' . $route, 404);
    }
} catch (PDOException $e) {
    error_log('zahlouk sql: ' . $e->getMessage());
    fail('Service momentanément indisponible. Réessaie dans un instant.', 500);
} catch (Throwable $e) {
    error_log('zahlouk: ' . $e->getMessage());
    fail('Service momentanément indisponible. Réessaie dans un instant.', 500);
}
