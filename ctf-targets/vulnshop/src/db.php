<?php
// Disable mysqli_sql_exception so the vulnerable endpoints can leak raw error
// messages the way real-world misconfigured apps do.
mysqli_report(MYSQLI_REPORT_OFF);

$dbHost = getenv('DB_HOST') ?: 'ctf-db';
$dbUser = getenv('DB_USER') ?: 'shop';
$dbPass = getenv('DB_PASS') ?: 'shop';
$dbName = getenv('DB_NAME') ?: 'shop';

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

$mysqli->set_charset('utf8mb4');

$check = $mysqli->query("SHOW TABLES LIKE 'products'");
if ($check->num_rows === 0) {
  $mysqli->query("CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100), category VARCHAR(50), price DECIMAL(10,2)
  )");
  $mysqli->query("CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64), password VARCHAR(64), email VARCHAR(120), display_name VARCHAR(120)
  )");
  $mysqli->query("CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY, body TEXT, posted_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )");
  $mysqli->query("CREATE TABLE audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY, actor VARCHAR(120), action VARCHAR(120),
    ts DATETIME DEFAULT CURRENT_TIMESTAMP
  )");
  $mysqli->query("CREATE TABLE secrets (
    id INT AUTO_INCREMENT PRIMARY KEY, label VARCHAR(60), value VARCHAR(200)
  )");
  $mysqli->query("INSERT INTO products (name, category, price) VALUES
    ('Wireless Headphones','Electronics',89.99),
    ('Running Shoes','Sports',129.99),
    ('Coffee Maker','Kitchen',49.99),
    ('Yoga Mat','Sports',34.99),
    ('Smart Watch','Electronics',299.99),
    ('Blender','Kitchen',79.99)");
  $mysqli->query("INSERT INTO users (username, password, email, display_name) VALUES
    ('admin','adm1n-h4sh-not-guessable','admin@vulnshop.io','Admin User'),
    ('alice','alice123','alice@example.com','Alice'),
    ('bob','bob456','bob@example.com','Bob')");
  $secrets = [
    ['flag_union', 'FLAG{un10n_extr4ction_w1ns}'],
    ['flag_blind', 'FLAG{bl1nd_b00l3an_3xfil}'],
    ['flag_time',  'FLAG{t1m3_b4s3d_w0rks}'],
    ['flag_error', 'FLAG{3rr0r_b4s3d_l34k}'],
    ['flag_stack', 'FLAG{st4ck3d_qu3r1es_pwn}'],
    ['flag_second','FLAG{s3c0nd_0rd3r_inj}'],
    ['flag_comment','FLAG{c0mm3nt_byp4ss}'],
  ];
  foreach ($secrets as [$label, $value]) {
    $s = $mysqli->prepare("INSERT INTO secrets (label, value) VALUES (?, ?)");
    $s->bind_param('ss', $label, $value);
    $s->execute();
  }
}
