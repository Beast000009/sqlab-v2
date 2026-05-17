<?php
$dbHost = getenv('DB_HOST') ?: 'ctf-db';
$dbUser = getenv('DB_USER') ?: 'bank';
$dbPass = getenv('DB_PASS') ?: 'bank';
$dbName = getenv('DB_NAME') ?: 'bank';

// Wait briefly for the DB if it's still warming up.
$tries = 0;
while ($tries < 20) {
  $mysqli = @new mysqli($dbHost, $dbUser, $dbPass, $dbName);
  if (!$mysqli->connect_errno) break;
  sleep(1);
  $tries++;
}
if ($mysqli->connect_errno) {
  http_response_code(503);
  die('Database unavailable: ' . $mysqli->connect_error);
}

// Seed on first hit.
$check = $mysqli->query("SHOW TABLES LIKE 'users'");
if ($check->num_rows === 0) {
  $mysqli->query("CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    password VARCHAR(64) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    balance DECIMAL(10,2) NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $mysqli->query("INSERT INTO users (username, password, role, balance) VALUES
    ('admin',  'sup3r-s3cr3t-h4sh-not-guessable', 'admin', 9999999.99),
    ('alice',  'alice123', 'user',  1250.40),
    ('bob',    'bob456',   'user',   980.00),
    ('carol',  'carol789', 'user',  4350.75)");
}
