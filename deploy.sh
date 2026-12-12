#! /bin/bash
PROD_HOST="c1.haxor.no"
PROD_USER="stanley"
PROJECT_ROOT="/var/www/www.haxor.no"

if [[ `hostname` == $PROD_HOST && `whoami` == $PROD_USER && `pwd` == $PROJECT_ROOT ]]; then
    git pull origin master
    sudo chown -R www-data:www-data .
    sudo -u www-data php8.4 /usr/bin/composer install
    sudo -u www-data php8.4 craft up
    # Build CSS/JS (web/dist is not committed). Local npm cache: www-data has no writable home.
    sudo -u www-data npm ci --cache .npm-cache --no-audit --no-fund
    sudo -u www-data npm run prod
else
    echo "Error: Incorrect host, user, or directory."
fi
