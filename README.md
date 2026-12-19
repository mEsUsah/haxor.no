[<img src="web\resources\svg\haxor_no-white.svg" width="250" style="display:inline-block"/>](web\resources\svg\haxor_no-white.svg)

This is my personal tech blog, where I write to learn, test out web technology, and show off personal projects.

- Built with Craft CMS 5

## DDev Installation
My preferred method of developing this project is using [DDev](https://ddev.com/). DDev is Docker-based and makes it a blast to develop on both Unix-based systems (Linux/Mac) and Windows (using WSL).

Install DDev on your system, and run the following commands to get started:

```bash
# Clone the repository
git clone git@github.com:mEsUsah/haxor.no.git
cd haxor.no

# Install backend dependencies.
ddev start
ddev composer install

# Install frontend dependencies (Node 22, runs inside ddev)
ddev npm install

# Start the Vite dev server (needed in dev for CSS/JS)
ddev npm run dev

# Build Database
ddev craft install
```

## Database
The site runs on PostgreSQL: version 18 in production, and locally in DDEV (`.ddev/config.yaml`),
on host `db`, port `5432`, with database, user and password `db`. `config/db.php` reads the
connection from `DB_DSN`, as in `.env.example`:

```bash
DB_DSN="pgsql:host=db;port=5432;dbname=db"
DB_SCHEMA="public"
```

To work on a copy of the real content, import a plain-text dump made with `pg_dump`:
```bash
ddev import-db --file=dump.sql
```

## Styleguide
Colours, dark mode, typography and layout tokens are documented in [docs/styleguide.md](docs/styleguide.md).

## Testing
To run all test i dev, run these commands:
```bash
ddev php ./vendor/bin/phpunit
ddev npm test
```

## Production

### Deploy
Run these commands on the server, from `/var/www/www.haxor.no`, as the site user `haxorwww`:

```bash
git pull origin master
php8.4 /usr/bin/composer install --no-dev --optimize-autoloader
php8.4 craft up

# Build CSS/JS (Node 22). web/dist is not committed.
npm ci --omit=dev --no-audit --no-fund
npm run prod
```

### Queue worker
Craft's default "run queue automatically" behavior triggers an internal HTTP request back to
the site after each web response to process queued jobs — this is unreliable in production
behind proxies/firewalls that restrict loopback requests, so it's disabled there
(`runQueueAutomatically => false` in `config/general.php`). A persistent worker is required instead, or queued jobs (e.g. this plugin's AI search sync jobs) will just sit unprocessed.

**Systemd service:** create `/etc/systemd/system/www-haxor-queue.service`:
```ini
[Unit]
Description=Craft CMS queue listener for www.haxor.no
After=network.target postgresql.service

[Service]
User=haxorwww
WorkingDirectory=/var/www/www.haxor.no
ExecStart=/usr/bin/php8.4 craft queue/listen --verbose
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```
Then:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now www-haxor-queue
sudo systemctl status www-haxor-queue
```

## Credits
- Design and code by me, Stanley Skarshaug <br>
- Site logo © Skarshaug Solutions, designed by Erik Bersås <br>
- Icons by Iconpharm

## Development highlights
- Launched December 2020
- Launched free zero-login Norwegian micro:bit lessons for kids, December 2021
- Open-sourced the project, April 2022

## TODO:
- Track error pages
- GDPR Compliance