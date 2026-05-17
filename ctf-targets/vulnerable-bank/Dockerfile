FROM php:8.2-apache

# Intentionally vulnerable web app for SQL injection training.
# DO NOT EXPOSE TO THE PUBLIC INTERNET.

RUN docker-php-ext-install pdo pdo_mysql mysqli
COPY src/ /var/www/html/
COPY apache.conf /etc/apache2/conf-enabled/sqlab.conf

EXPOSE 80
