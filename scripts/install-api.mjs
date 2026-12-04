// Copie l'API PHP dans htdocs de XAMPP puis vérifie la connexion MySQL.
// Usage : npm run api:install
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const target = process.argv[2] || 'C:/xampp/htdocs/zahlouk-api'
const source = join(process.cwd(), 'server')
const files = ['config.php', 'db.php', 'index.php', 'schema.sql']

mkdirSync(target, { recursive: true })
for (const file of files) {
  copyFileSync(join(source, file), join(target, file))
  console.log(`→ ${join(target, file)}`)
}
console.log('\nOK. Ouvre http://localhost/phpmyadmin (MySQL démarré) : la base "zahlouk" se crée au premier appel de l\'app.')
